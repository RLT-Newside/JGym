# JGym homelab sync server. Build from the repository root:
#   docker build -f server/Dockerfile -t jgym-sync .
FROM node:22-alpine

WORKDIR /app
ARG JGYM_VERSION=dev
ENV NODE_ENV=production \
    PORT=8080 \
    DATA_DIR=/data \
    JGYM_VERSION=$JGYM_VERSION

# Node runs the TypeScript sources as they are (type stripping, Node 22.18+): no build step and
# no dependencies. The server shares the data types with the app, so it needs src/types too.
COPY server/package.json ./package.json
COPY src/types/index.ts ./src/types/index.ts
COPY server/src ./server/src
RUN rm -f server/src/*.test.ts && mkdir -p /data && chown node:node /data

USER node
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- "http://127.0.0.1:${PORT}/health" > /dev/null || exit 1
CMD ["node", "server/src/main.ts"]
