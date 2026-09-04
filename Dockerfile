FROM golang:1.22-alpine AS SINGBOX_BUILDER
WORKDIR /app
COPY ./tools/clash2singbox/ ./
RUN go build -o /app/clash2singbox .

FROM node:18-alpine AS SERVER_BUILDER
WORKDIR /app
COPY ./server/ ./
RUN yarn
RUN yarn build

FROM node:18-alpine AS ADMIN_BUILDER
WORKDIR /app
COPY ./admin/ ./
RUN yarn
RUN yarn build

FROM node:18-alpine
RUN apk add --no-cache curl
WORKDIR /app
# 固定版本：原来在构建期查 GitHub API 取 latest，runner 上会被限流导致
# MIHOMO_VERSION 为空、下载 404、gunzip 失败，整个 release 构建挂掉
ARG MIHOMO_VERSION=v1.19.11
RUN mkdir -p /app/bin && \
    curl -fLo /tmp/mihomo.gz "https://github.com/MetaCubeX/mihomo/releases/download/${MIHOMO_VERSION}/mihomo-linux-amd64-${MIHOMO_VERSION}.gz" && \
    gunzip /tmp/mihomo.gz && \
    mv /tmp/mihomo /app/bin/mihomo && \
    chmod +x /app/bin/mihomo && \
    apk del curl
COPY --from=SINGBOX_BUILDER /app/clash2singbox /app/bin/clash2singbox
COPY --from=SERVER_BUILDER /app/node_modules ./node_modules
COPY --from=SERVER_BUILDER /app/dist ./server
COPY --from=ADMIN_BUILDER /app/dist ./admin
CMD ["node", "server/main.js"]
EXPOSE 3020
