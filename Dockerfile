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
RUN mkdir -p /app/bin && \
    MIHOMO_VERSION=$(curl -sL https://api.github.com/repos/MetaCubeX/mihomo/releases/latest | sed -n 's/.*"tag_name": "\([^"]*\)".*/\1/p' | head -1) && \
    curl -Lo /tmp/mihomo.gz "https://github.com/MetaCubeX/mihomo/releases/download/${MIHOMO_VERSION}/mihomo-linux-amd64-${MIHOMO_VERSION}.gz" && \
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
