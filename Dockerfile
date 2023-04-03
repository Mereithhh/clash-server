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
WORKDIR /app
COPY --from=SERVER_BUILDER /app/node_modules ./node_modules
COPY --from=SERVER_BUILDER /app/dist ./server
COPY --from=ADMIN_BUILDER /app/dist ./admin
CMD ["node", "server/main.js"]
EXPOSE 3020
