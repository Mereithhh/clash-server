# CLAUDE.md

Architecture and development guide for **Proxy Manager v2**.

## Repository Structure

```text
proxy-manager/
├── server/                 # NestJS 9 + Mongoose 7 backend (port 3020)
│   └── src/
│       ├── common/         # crypto, config, clash-generator, layer-composer, route-matcher
│       ├── modules/
│       │   ├── auth/           # HMAC-SHA256 stateless auth & AuthGuard
│       │   ├── config-layers/  # Reusable base/dns/rules/patch layers & template compiler
│       │   ├── hosts/          # Direct sing-box/Clash API client + one-click VPS setup
│       │   └── telemetry/      # Fleet poller, push reporter, SSE stream, access logs
│       ├── controller/     # Legacy-compatible entity controllers (node, group, sub, plane, rule, config)
│       ├── provider/       # Mongoose providers
│       ├── schema/         # Core MongoDB schemas (v1-compatible collection names)
│       └── service/        # SubGenerationService, ValidateService (mihomo), SingboxConvertService
├── admin/                  # React 18 + Vite 5 Dark-Dashboard frontend (port 5544 dev)
├── tools/clash2singbox/    # Go CLI converting Clash YAML -> sing-box 1.12+/1.14 JSON
├── deploy/kubernetes/      # Parameterized Kubernetes manifests
├── docs/                   # Deployment, Layered Config, Host Setup & API guides
├── Dockerfile              # Multi-stage multi-arch build (Go + Node 20 + mihomo)
└── docker-compose.yml      # One-command private deployment with MongoDB 7
```

## Build & Test Commands

```bash
# Go converter
cd tools/clash2singbox && go test -v ./... && go build -o ../../server/bin/clash2singbox .

# Backend
cd server && yarn build && yarn test

# Frontend
cd admin && yarn build
```

## Compatibility Guarantees

- Keep all v1 MongoDB collection names (`nodes`, `groups`, `subs`, `templates`, `planes`, `rules`, `configs`) and `/api/sub/:path` + `?format=singbox` endpoints 100% backward compatible.
- Never log `MONGO_URL` credentials or secrets to stdout.
