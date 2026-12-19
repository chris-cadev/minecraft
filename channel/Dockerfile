# youtubeuploader fijado: se descarga y se verifica por SHA-256 durante el build.
# Imagen de un solo uso: no corre servidor, no expone puertos.
ARG VERSION=1.26.0

FROM debian:bookworm-slim AS fetch
ARG VERSION
SHELL ["/bin/sh", "-euxc"]
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /tmp
RUN set -eux; \
    asset="youtubeuploader_${VERSION}_Linux_amd64.tar.gz"; \
    curl -fsSLO "https://github.com/porjo/youtubeuploader/releases/download/v${VERSION}/${asset}"; \
    curl -fsSLo checksums.txt "https://github.com/porjo/youtubeuploader/releases/download/v${VERSION}/youtubeuploader_${VERSION}_checksums.txt"; \
    grep " ${asset}\$" checksums.txt | sha256sum -c -; \
    tar -xzf "${asset}" youtubeuploader; \
    chmod 0755 youtubeuploader

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY --from=fetch /tmp/youtubeuploader /usr/local/bin/youtubeuploader
ENV HOME=/tmp TZ=America/Tijuana
USER 65532:65532
WORKDIR /work
ENTRYPOINT ["/usr/local/bin/youtubeuploader"]
