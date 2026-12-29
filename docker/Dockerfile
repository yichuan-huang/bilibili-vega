FROM eclipse-temurin:21-jre-jammy@sha256:c49679030e6d840bd2ec87f6f0fe4bef44f788db4b80128c2b09f71563aa1a7f AS java
FROM node:22-bookworm@sha256:9e8b1147e80ab337b0f2f41bfac690fea276ca07260da6131096cee403152d63 AS node
FROM ubuntu:22.04@sha256:f8094bc50f643efc04935a4bc01e4050c7e117cfaefc6653c8215aa876f7762f
ENV DEBIAN_FRONTEND=noninteractive NONINTERACTIVE=true SKIP_VVD_INSTALL=true \
    VEGA_SDK_VERSION=2.0.15159 JAVA_HOME=/opt/java/openjdk \
    PATH=/opt/java/openjdk/bin:/root/vega/bin:/usr/local/bin:$PATH
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl git jq python3 g++ make file unzip zip xz-utils \
    libatomic1 libtinfo5 libxml2 libstdc++6 libgcc-s1 && rm -rf /var/lib/apt/lists/*
COPY --from=node /usr/local/ /usr/local/
COPY --from=java /opt/java/openjdk /opt/java/openjdk
RUN node -v && java -version && mkdir -p /root/vega/telemetry && \
    echo '{"optIn":false}' >/root/vega/telemetry/config.json && \
    curl -fsSL --retry 3 https://sdk-installer.vega.labcollab.net/get_vvm.sh -o /tmp/vvm.sh && \
    echo '817e9d4d6fcee9a48abd9cb292eb5844299b41f8759134b8e64dea69a929186c  /tmp/vvm.sh' | sha256sum -c - && \
    bash /tmp/vvm.sh && vega -v
WORKDIR /opt/player
RUN curl -fsSL --retry 3 https://amzndevresources.com/vega/media-player/shaka-rel-v4.16.13-r1.2-devices_scope.tar.gz -o player.tgz && \
    echo '1c06ca1c8502680f2e41609f7feb7483b5a16a78ec670e71a17eb3813e17d120  player.tgz' | sha256sum -c - && \
    tar -xzf player.tgz && cd shaka-rel/scripts && \
    git config --global user.name 'Vega build' && git config --global user.email 'build@localhost' && \
    bash setup.sh && test -s shaka-player/dist/shaka-player.compiled.js
ENV SHAKA_REL_DIR=/opt/player/shaka-rel
COPY tools/vega-shaka.cjs /opt/player/vega-shaka.cjs
RUN cd "$SHAKA_REL_DIR/scripts/shaka-player" && \
    node /opt/player/vega-shaka.cjs && \
    python3 build/build.py --force --name compiled +@complete -@ui -@polyfillForUI && \
    test -s dist/shaka-player.compiled.js
WORKDIR /project
