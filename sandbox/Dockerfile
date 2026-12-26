ARG AGENTRITE_IMAGE
FROM ${AGENTRITE_IMAGE}

# `npm test` of this repository runs ShellCheck on its shell scripts.
RUN apt-get update \
    && apt-get install -y --no-install-recommends shellcheck \
    && rm -rf /var/lib/apt/lists/*
