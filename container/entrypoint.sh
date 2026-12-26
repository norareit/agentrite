#!/bin/bash
#
# The one script in the sandbox that holds logic. It runs as root at container start,
# installs a default-deny egress firewall, starts the egress proxy that admits TLS by
# hostname from the allowlist in the compose files, proves both in both directions, and
# then drops to the unprivileged agent user. It exists only because iptables rules cannot
# be baked into an image: they are kernel state in a network namespace that does not
# exist until the container runs.
#
# Its bash is named by the path it has in the image, and not looked up with env, which
# would search the PATH the image sets before the fixed one below is set.
set -euo pipefail

# The entrypoint runs as root, and runs the programs of the system directories alone,
# whatever the image puts on its PATH. The agent's command is given the PATH the
# container was started with, which Docker takes from the image, and which is kept here.
image_path="$PATH"
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

log() { printf '[entrypoint] %s\n' "$*" >&2; }
die() { printf '[entrypoint] FATAL: %s\n' "$*" >&2; exit 1; }

# Inputs, all declared in the compose files.
#   KIT_ALLOWLIST     the hostnames the kit itself needs, in the kit's compose file
#   ALLOWLIST         the hostnames the project needs besides, in the project's; may be
#                     empty or missing. Both lists are newline-separated hostnames, with
#                     '#' comments and blank lines allowed
#   MODEL_SERVER_HOST host gateway alias the local model server listens on
#   MODEL_SERVER_PORT its port
#   MODEL_SERVER_ADMITTED
#                     true or false: whether that port is admitted, which the wrapper
#                     gives from modelServer in the project's agentrite.json
#   FIREWALL_CANARY   a host that must stay unreachable, proving default-deny denies
#   FIREWALL_PROBE    a host that must be reachable, proving the allowlist allows
MODEL_SERVER_HOST="${MODEL_SERVER_HOST:-host.docker.internal}"
MODEL_SERVER_PORT="${MODEL_SERVER_PORT:-11434}"
FIREWALL_CANARY="${FIREWALL_CANARY:-example.com}"
FIREWALL_PROBE="${FIREWALL_PROBE:-registry.npmjs.org}"

# The egress proxy: where it listens, the account it runs as, and where it logs one line
# per decision. The log is readable by the agent, which is how a refused connection can
# be diagnosed from inside, but only root and the proxy can write it.
PROXY_PORT=15443
PROXY_USER=egress-proxy
PROXY_LOG=/run/egress-proxy.log

[ "$(id -u)" -eq 0 ] || die "must start as root to install the firewall"

# Defense in depth against a root or shared account: the Dockerfile already refuses to
# build either, but a rebuilt or hand-rolled image could still have one. Dropping from
# root to root is a no-op that would leave the firewall capabilities in place, and an
# agent sharing the proxy's uid would inherit its exemption from the firewall.
agent_uid="$(id -u agent)"
agent_gid="$(id -g agent)"
proxy_uid="$(id -u "$PROXY_USER")" || die "the $PROXY_USER account is missing from the image"
{ [ "$agent_uid" -ne 0 ] && [ "$agent_gid" -ne 0 ]; } \
  || die "the agent account is uid/gid 0; refusing to drop into it as if it were unprivileged"
{ [ "$proxy_uid" -ne 0 ] && [ "$proxy_uid" -ne "$agent_uid" ]; } \
  || die "the $PROXY_USER account is uid $proxy_uid; it must be neither root nor the agent"

# How a home volume that the agent cannot write is recovered, which is what a refusal of
# one ends in.
home_volume_recovery() {
  cat <<'RECOVERY'
Recover by removing the project's agent-home volume, which discards the harnesses' saved logins, such as Claude Code's,
and starting again.
The volume is named <project>_agent-home, where <project> is the Compose project's name, set as 'name:' in
sandbox/compose.project.yml. Find the exact name with docker volume ls, then:
  docker volume rm <project>_agent-home
RECOVERY
}

# The agent's home is a named volume, filled from the image only the first time it is
# mounted. Docker never changes its owner afterwards, so a volume filled by an image
# whose agent had another uid stays owned by that uid, and the agent then cannot write
# its own home: npm fails to create its cache and the harnesses cannot save their state,
# with nothing inside naming the cause. The container's root holds no CAP_CHOWN, so this
# entrypoint cannot repair it either. Fail loudly instead, before any of that happens.
# Comparing only the top of the home is enough for that: a volume filled by one image is
# owned throughout by one uid. What Docker makes in the volume later, for a mount inside
# it, is another matter, and check_log_directory_owners below looks at that.
#
# The home of a variant of a unit, which the third argument says it is, is a directory of the
# host instead, and Docker Desktop for macOS shows the top of such a mount as root's while
# the agent writes it. There root's is taken, and removing the volume would recover nothing.
check_home_owner() {
  local agent_uid="$1" home_path="$2" variant_home="${3:-}"
  local home_owner
  home_owner="$(stat -c %u "$home_path")"
  [ "$home_owner" -ne "$agent_uid" ] || return 0
  local refusal="$home_path is owned by uid $home_owner, but the agent is uid $agent_uid,"
  refusal+=" so the agent cannot write its home."
  [ -n "$variant_home" ] || die "$refusal
$(home_volume_recovery)"
  [ "$home_owner" -ne 0 ] || return 0
  die "$refusal
It is the variant's directory, variants/<branch> in the project's log directory. Start again with --rebuild, so that
the agent gets your uid, or remove that directory."
}
check_home_owner "$agent_uid" /home/agent "${SANDBOX_VARIANT_HOME:-}"

# container/sandbox.sh mounts directories of the host inside the home, for the harnesses'
# logs and the session trace, which the image lists, one to a line relative to the home, in
# /usr/local/lib/agentrite/log-directories. The image holds every mount point as the
# agent's, so a home volume filled from it has them. A volume that an earlier image filled
# has them only when a harness made them, and where one is missing Docker makes it, and
# every missing directory above it, as root, before this script runs. The agent then cannot
# write beside the mount, where a harness may keep its login and its settings, as Claude
# Code does in .claude. As above, root here cannot change an owner, so the start is refused,
# at the first such directory. The mount points themselves are not compared: Docker Desktop
# shows the top of every mounted directory as root's while the agent writes it, so their
# owner says nothing.
#
# Prints every directory above each log directory of the list, relative to the home,
# each once and in the order they are met. The list is the image's, which a home volume
# cannot change. An image without it was built by a kit that wrote none.
log_directory_parents() {
  local list="$1" directory parent part seen=$'\n'
  [ -f "$list" ] \
    || die "$list is not in the image, so the directories mounted from the host are not known.
Start the sandbox again with --rebuild, which builds the image anew."
  while IFS= read -r directory; do
    parent=""
    while [[ "$directory" == */* ]]; do
      part="${directory%%/*}"
      directory="${directory#*/}"
      parent="${parent:+$parent/}$part"
      [[ "$seen" != *$'\n'"$parent"$'\n'* ]] || continue
      seen="$seen$parent"$'\n'
      echo "$parent"
    done
  done < "$list"
}

# Each directory is read as the agent, not as root. Root here holds none of the
# capabilities that let root pass a file's permissions, so it enters a directory only as
# any other user would, and a tool that follows the XDG convention makes .local for its
# owner alone: root could then not look at .local/share in a home that is sound. The
# agent is who has to use these directories, and this script can become the agent. A
# directory that even the agent cannot read is refused too, in this script's words and
# with what the read said, rather than the script ending on the bare error of stat.
# The directories to check follow the agent's uid and the home, relative to the home.
check_log_directory_owners() {
  local agent_uid="$1" home_path="$2"
  shift 2
  local name directory owner
  for name in "$@"; do
    directory="$home_path/$name"
    owner="$(setpriv --reuid=agent --regid=agent --init-groups -- stat -c %u "$directory" 2>&1)" \
      || die "$directory could not be examined as the agent, so the agent cannot be shown to write it: $owner
$(home_volume_recovery)"
    [ "$owner" -eq "$agent_uid" ] \
      || die "$directory is owned by uid $owner, but the agent is uid $agent_uid, so the agent cannot write it.
The home volume was made by an earlier release, in which that directory was never made, so Docker made it as root
when it mounted a directory of the host inside the volume.
$(home_volume_recovery)"
  done
}
log_parents="$(log_directory_parents /usr/local/lib/agentrite/log-directories)"
# The directories hold no space, which the kit's test of every harness's module checks, so the list is split by the
# shell into one argument for each.
# shellcheck disable=SC2086
check_log_directory_owners "$agent_uid" /home/agent $log_parents

# Every allowlist entry is a hostname, admitted by the proxy on 443 alone. A CIDR range
# is refused rather than ignored: there is no longer a rule that could admit one, and
# silently dropping an entry would leave the allowlist saying more than it does. A list
# is named rather than passed, so that an error says which list holds the entry.
# Appends the named list's hosts, lowercased, to hosts.
read_allowlist() {
  local name="$1" line
  while IFS= read -r line; do
    line="${line%%#*}"
    line="${line//[[:space:]]/}"
    [ -n "$line" ] || continue
    [[ ! "$line" =~ ^[0-9]+(\.[0-9]+){3}(/[0-9]+)?$ ]] \
      || die "$name entry $line is an address; egress is admitted by hostname only, so list the host"
    [ "${line,,}" != "${FIREWALL_CANARY,,}" ] \
      || die "the firewall canary $FIREWALL_CANARY is allowlisted in $name"
    hosts+=("${line,,}")
  done <<< "${!name:-}"
}
# Sets hosts to those of every named list together. A host in more than one list, or
# listed twice, is admitted once.
parse_allowlist() {
  local name
  hosts=()
  for name in "$@"; do
    read_allowlist "$name"
  done
  [ "${#hosts[@]}" -gt 0 ] || die "$* have no hostnames"
  mapfile -t hosts < <(printf '%s\n' "${hosts[@]}" | awk '!seen[$0]++')
}
# The kit's hosts come from its own compose file and the project's from the project's,
# so a project never lists a host the kit needs.
parse_allowlist KIT_ALLOWLIST ALLOWLIST

log "installing default-deny egress firewall"
iptables -F
iptables -X 2>/dev/null || true
iptables -P INPUT DROP
iptables -P FORWARD DROP
iptables -P OUTPUT DROP

iptables -A INPUT  -i lo -j ACCEPT
iptables -A OUTPUT -o lo -j ACCEPT
iptables -A INPUT  -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT
iptables -A OUTPUT -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT

# DNS to whatever resolvers the container was handed, which allows an explicit external
# nameserver. Docker's embedded resolver on 127.0.0.11 is reached over loopback, but
# it forwards each query to its upstream from inside this network namespace, so the
# forwarded query crosses this OUTPUT chain too. That upstream is not listed in
# resolv.conf (Docker Desktop's is 192.168.65.7), so it is admitted by owner instead:
# the forwarding socket belongs to the Docker daemon, uid 0. Nothing else here holds
# uid 0 after the drop: the agent and the proxy are checked above to be neither root,
# and no-new-privileges keeps setuid binaries from making them so.
iptables -A OUTPUT -p udp --dport 53 -m owner --uid-owner 0 -j ACCEPT
iptables -A OUTPUT -p tcp --dport 53 -m owner --uid-owner 0 -j ACCEPT
# The keyword of a line is read to get to the address, and nothing reads it.
# shellcheck disable=SC2034
while read -r keyword ns rest; do
  [ -n "${ns:-}" ] || continue
  iptables -A OUTPUT -p udp -d "$ns" --dport 53 -j ACCEPT
  iptables -A OUTPUT -p tcp -d "$ns" --dport 53 -j ACCEPT
done < <(grep '^nameserver' /etc/resolv.conf || true)

# No allowlist entry covers IPv6, so deny it entirely apart from loopback. If the
# lockdown cannot be installed it is only safe to continue when the container has no
# IPv6 connectivity to leak through; otherwise the promised default-deny boundary has
# a hole and the container must not start.
lock_down_ipv6() {
  command -v ip6tables >/dev/null 2>&1 || return 1
  ip6tables -P INPUT DROP &&
  ip6tables -P FORWARD DROP &&
  ip6tables -P OUTPUT DROP &&
  ip6tables -A INPUT  -i lo -j ACCEPT &&
  ip6tables -A OUTPUT -o lo -j ACCEPT
}
if lock_down_ipv6; then
  log "IPv6 egress denied"
elif [ -n "$(ip -6 addr show scope global 2>/dev/null)" ] \
  || [ -n "$(ip -6 route show default 2>/dev/null)" ]; then
  die "the container has IPv6 connectivity but the IPv6 firewall could not be installed"
else
  log "IPv6 is not available in this container; its firewall was skipped"
fi

# TLS by hostname. Every outbound connection to port 443 is redirected to the proxy,
# which reads the hostname from the ClientHello and connects to that host only if it is
# allowlisted. The proxy's own onward connections are exempt from the redirect, and are
# the only 443 traffic the filter admits. No rule admits an address because an
# allowlisted host resolves there: a shared edge serves other names on other ports, and
# plain HTTP by Host header, so any such rule would be a way around the proxy. The nat
# rules are appended, not flushed first: Docker's embedded resolver at 127.0.0.11 is
# reached through nat rules of its own in this namespace.
iptables -t nat -A OUTPUT -p tcp --dport 443 -m owner --uid-owner "$proxy_uid" -j RETURN
iptables -t nat -A OUTPUT -p tcp --dport 443 -d 127.0.0.0/8 -j RETURN
iptables -t nat -A OUTPUT -p tcp --dport 443 -j REDIRECT --to-ports "$PROXY_PORT"
# A redirected packet is rerouted to loopback, but the filter still sees the interface
# it was first routed to, so the loopback rule above does not admit it. This does.
iptables -A OUTPUT -p tcp -d 127.0.0.1 --dport "$PROXY_PORT" -j ACCEPT
iptables -A OUTPUT -p tcp --dport 443 -m owner --uid-owner "$proxy_uid" -j ACCEPT

# Whether the admitted server answers, which the sandbox's firewall cannot say: a host
# whose own firewall denies incoming traffic drops the request, and a harness's request
# then hangs with no error. The check warns and does not refuse the start, because the
# server is the developer's to start and may not be running yet, and work that does not
# use the model needs none. As for the canary below, a connect() that hangs until it is
# killed, status 124, is what a firewall that drops gives, while a server that is not
# running, or a firewall that rejects, answers before that.
#
# The timeout is short and fixed, since a failed check adds at most that to a start.
probe_model_server() {
  # The inner bash expands its own arguments, which are given after its name.
  # shellcheck disable=SC2016
  timeout 3 bash -c 'exec 3<>"/dev/tcp/$1/$2"' probe "$1" "$2" 2>/dev/null
}
# The IPv4 subnet of the container's own network, which is what the host's firewall has
# to admit, or nothing when it cannot be read.
sandbox_subnet() {
  local interface
  interface="$(ip -4 route show default 2>/dev/null \
    | awk '{ for (field = 1; field < NF; field++) if ($field == "dev") print $(field + 1) }' \
    | head -1 || true)"
  [ -n "$interface" ] || return 0
  ip -4 route show dev "$interface" proto kernel scope link 2>/dev/null | awk '{print $1}' | head -1 || true
}
check_model_server() {
  local address="$1" port="$2" status=0 subnet network see
  probe_model_server "$address" "$port" || status=$?
  [ "$status" -ne 0 ] || return 0
  subnet="$(sandbox_subnet)"
  network="the sandbox's network ${subnet:-(its subnet could not be read)}"
  see='See "The container cannot reach the model of the local model server" in SANDBOX.md. The start carries on.'
  if [ "$status" -eq 124 ]; then
    log "WARNING: the connection to $address:$port timed out. The likely cause is a firewall of the host that drops" \
      "incoming traffic: the host's firewall must admit $network to port $port. $see"
  else
    log "WARNING: the connection to $address:$port was refused or failed. The likely cause is that the server is not" \
      "running on the host or not listening on port $port, or a firewall of the host that rejects rather than drops," \
      "which must then admit $network to the port. $see"
  fi
}

# The host gateway address, on the local model server's port only. Its IPv4 address
# alone: iptables takes no IPv6 address, and the firewall denies every IPv6 address but
# loopback's, so the model server is reached at nothing else. A host may have both, as
# host.docker.internal has on Docker Desktop, whose IPv6 one `getent hosts` gives first.
# getent reads /etc/hosts, where the host-gateway mapping puts the name, which dig would
# not; the grep is resolve_one's, and keeps the address an IPv4 one.
allow_model_server() {
  local host="$1" port="$2" gw_ip
  gw_ip="$(getent ahostsv4 "$host" | awk '{print $1}' | grep -E '^[0-9]+(\.[0-9]+){3}$' | head -1 || true)"
  if [ -n "$gw_ip" ]; then
    iptables -A OUTPUT -p tcp -d "$gw_ip" --dport "$port" -j ACCEPT
    log "allowed local model server at $gw_ip:$port"
    check_model_server "$gw_ip" "$port"
  else
    log "WARNING: $host did not resolve; the local model server will be unreachable"
  fi
}
# The port is admitted only for a project that asks for it. With false no rule names the
# host gateway's address or the port, so every address of the host falls to default-deny.
admit_model_server() {
  local admitted="$1" host="$2" port="$3"
  case "$admitted" in
    true) allow_model_server "$host" "$port" ;;
    false) log 'local model server not admitted; "modelServer": true in agentrite.json admits it' ;;
    *) die "MODEL_SERVER_ADMITTED is \"$admitted\". It must hold true or false" ;;
  esac
}
admit_model_server "${MODEL_SERVER_ADMITTED:-}" "$MODEL_SERVER_HOST" "$MODEL_SERVER_PORT"

# Start the proxy as its own account, with no capabilities, in a session of its own so
# that a signal sent to the agent's terminal does not reach it. It outlives this script:
# the exec at the end replaces the shell, not its children. If it dies, the redirect
# still points at its port and the filter still admits no other 443, so egress stops.
: > "$PROXY_LOG"
chmod 644 "$PROXY_LOG"
setsid setpriv --reuid="$PROXY_USER" --regid="$PROXY_USER" --clear-groups -- \
  node /usr/local/lib/egress-proxy/egress-proxy.mjs "$PROXY_PORT" "${hosts[@]}" \
  >> "$PROXY_LOG" 2>&1 < /dev/null &
proxy_pid=$!
# Checked through /proc rather than kill -0: what is asked is whether the process exists,
# and that must not depend on which capabilities root holds towards another uid.
for attempt in $(seq 50); do
  grep -q '\[egress-proxy\] listening' "$PROXY_LOG" && break
  [ -d "/proc/$proxy_pid" ] || die "the egress proxy exited at start-up: $(cat "$PROXY_LOG")"
  sleep 0.1
done
grep -q '\[egress-proxy\] listening' "$PROXY_LOG" || die "the egress proxy did not start listening"
log "egress proxy listening on 127.0.0.1:$PROXY_PORT as $PROXY_USER"

# Prove the firewall before a human stops watching. Any failure here aborts the start.
# IPv4 only (IPv6 is dropped, and letting curl stall on it first would slow every
# start), a few retries so one dropped packet is not a false alarm.
reachable() {
  local host="$1" attempt
  # The loop counts its tries, and nothing reads the count.
  # shellcheck disable=SC2034
  for attempt in 1 2 3; do
    curl -4 -sS --connect-timeout 8 --max-time 25 -o /dev/null "https://$host" && return 0
    sleep 2
  done
  return 1
}
resolve_one() {
  dig +short A "$1" | grep -E '^[0-9]+(\.[0-9]+){3}$' | head -1
}
# A canary that fails to resolve, or whose connection fails for some other reason,
# proves nothing about the firewall: it could be wide open and still fail that way. The
# one thing a default-deny DROP policy actually produces is a TCP connect() that hangs
# until it times out; a REJECT, a refusal, or a reachable server all return before that.
# So resolve first, on its own, since a canary that does not resolve is a setup error
# rather than proof; then test the resolved address itself for that specific
# hang-until-killed signature, at the TCP level. Port 80, because 443 is redirected to
# the proxy and so connects locally whatever the destination.
blocked() {
  local host="$1" ip status
  ip="$(resolve_one "$host")"
  [ -n "$ip" ] || die "firewall canary $host does not resolve; nothing to prove blocked"
  timeout 6 bash -c "exec 3<>/dev/tcp/$ip/80" 2>/dev/null && status=0 || status=$?
  [ "$status" -eq 124 ]
}
# The hostname boundary: the canary's name, presented at the probe's own address, must
# be refused by the proxy. A failed request alone is not proof, since it could fail for
# reasons of its own, so the proxy's log must also record the refusal by name. The two
# connections differ only in the hostname, which is the whole of what this unit adds.
refused_at_probe_address() {
  local host="$1" probe_ip="$2"
  ! curl -4 -sS --connect-timeout 8 --max-time 25 -o /dev/null \
    --resolve "$host:443:$probe_ip" "https://$host" 2>/dev/null \
    && grep -qF "[egress-proxy] refused ${host,,}: not allowlisted" "$PROXY_LOG"
}

log "verifying the canary ($FIREWALL_CANARY) is blocked"
blocked "$FIREWALL_CANARY" \
  || die "$FIREWALL_CANARY is reachable on port 80; egress is not confined"

log "verifying every allowlisted host is reachable"
for host in "${hosts[@]}"; do
  reachable "$host" || die "allowlisted host $host is not reachable; see $PROXY_LOG"
done

log "verifying the probe ($FIREWALL_PROBE) is reachable"
reachable "$FIREWALL_PROBE" || die "$FIREWALL_PROBE is not reachable; the firewall is broken"

probe_ip="$(resolve_one "$FIREWALL_PROBE")"
[ -n "$probe_ip" ] || die "the probe $FIREWALL_PROBE does not resolve"
log "verifying $FIREWALL_CANARY is refused at $FIREWALL_PROBE's address ($probe_ip)"
refused_at_probe_address "$FIREWALL_CANARY" "$probe_ip" \
  || die "$FIREWALL_CANARY was not refused at an allowlisted address; egress is not bounded by hostname"

# The command runs through known-terminal.sh, which replaces a TERM the image holds no
# description of: the wrapper passes the TERM of the developer's terminal, and only the
# image knows which terminals it describes. env, which runs as the agent, gives the
# command the image's PATH, so that setpriv is looked up with the fixed one.
log "firewall verified; dropping to the agent user"
export HOME=/home/agent USER=agent LOGNAME=agent
exec setpriv --reuid=agent --regid=agent --init-groups -- env "PATH=$image_path" /usr/local/bin/known-terminal.sh "$@"
