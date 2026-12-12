# Proxy Manager v2

Self-hosted control plane for **Clash / mihomo** and **sing-box (1.12+ / 1.14)** proxy fleets: layered subscription generation, direct sing-box & Clash Controller API inspection, one-click VPS provisioning, real-time fleet telemetry, and per-user traffic quota control.

---

## Key Capabilities

| Area | What v2 Provides |
|---|---|
| **Dual-Core Subscriptions** | Serves Clash/mihomo YAML (`/api/sub/:path`) and sing-box 1.12+/1.14 JSON (`/api/sub/:path?format=singbox`) from one source of truth, with built-in `mihomo -t` + `clash2singbox` dual-core validation. |
| **Layered Config Engine** | Composable `base` → `dns` → `rules` (prepend/append) → `patch` layers, template inheritance, target group remapping (`AI=EgressSG`), compiled YAML/JSON preview, and an interactive route simulator. Full backward compatibility with raw YAML templates. |
| **Direct sing-box & Clash API** | Connects directly to remote `sing-box` (`experimental.clash_api`) and `mihomo` REST controllers: live version/mode/connections, proxy group switching, on-demand node latency testing, connection killing, and config hot reload. |
| **One-Click Host Setup** | Generates signed, idempotent Bash setup scripts (or runs over SSH) to configure BBR, pinned `sing-box` VLESS-Reality, X25519 keypair, `clash_api`, `v2ray_api` stats, 60s heartbeat telemetry, and auto-registers the node back into the panel. |
| **Real-Time Telemetry & Quotas** | Live SSE event stream (`/api/telemetry/stream`), 24h fleet throughput chart, per-user monthly traffic quota & rate limit (`Subscription-Userinfo` standard header + HTTP 403 enforcement), per-user UUID isolation, and 90-day subscription access audit logs. |
| **Multi-User RBAC & Portal** | Database-backed user accounts (`scrypt` salted passwords, login brute-force rate limiting, `tokenVersion` instant session revocation), 3 roles (`admin`, `operator`, `user`), isolated **User Self-Service Portal** (own subscriptions, QR codes, traffic waterline, change password), and scoped API tokens (`pm_...`) for CI/automation. |
| **Zero-Downtime v1 Compatibility** | Existing v1 MongoDB collections (`nodes`, `groups`, `subs`, `templates`, `planes`, `rules`, `configs`) and all issued `/api/sub/:pathname` links continue working unchanged. |

---

## Architecture

```text
                       ┌─────────────────────────────────────────────┐
                       │          Proxy Manager v2 (Port 3020)       │
                       │  React Dark-Dashboard  +  NestJS Modular API│
                       ├─────────────────────────────────────────────┤
                       │  • ConfigLayersService (base/dns/rules/patch│
                       │  • SubGenerationService + Quota & UserInfo  │
                       │  • ControllerApiService (sing-box/mihomo)   │
                       │  • HostSetupService (VLESS-Reality + BBR)   │
                       │  • TelemetryService (Poller + Push + SSE)   │
                       │  • Embedded Binaries: mihomo + clash2singbox│
                       └──────────┬───────────────────────┬──────────┘
                                  │                       │
                    ┌─────────────▼─────────────┐  ┌──────▼──────────────────────┐
                    │       MongoDB 7           │  │   Managed Fleet / Clients   │
                    │  nodes · groups · subs    │  │ • VPS sing-box (clash_api + │
                    │  templates · config_layers│  │   v2ray_api + heartbeat)    │
                    │  hosts · sub_access_logs  │  │ • OpenWrt / mihomo routers  │
                    │  traffic_snapshots (TTL)  │  │ • Clash Verge / SFA / Surge │
                    └───────────────────────────┘  └─────────────────────────────┘
```

---

## Quick Start (Docker Compose — 3 Minutes)

```bash
git clone https://github.com/mereithhh/clash-server.git proxy-manager
cd proxy-manager
cp .env.example .env
# Edit .env: set ADMIN_USERNAME, ADMIN_PASSWORD, JWT_SECRET, ENCRYPTION_KEY, PUBLIC_URL
docker compose up -d --build
```

Open `http://localhost:3020` and sign in with the credentials configured in `.env`.

Verify health:

```bash
curl http://localhost:3020/api/health
```

---

## Local Development

### Prerequisites
- Node.js 20+ & Yarn 1.x
- Go 1.24+ (for `tools/clash2singbox`)
- MongoDB 6/7

### Run Backend, Converter & Frontend

```bash
# 1. Build Go clash2singbox converter
cd tools/clash2singbox && go test ./... && go build -o ../../server/bin/clash2singbox .

# 2. Start NestJS backend (port 3020)
cd ../../server && yarn install && MONGO_URL=mongodb://127.0.0.1:27017/proxy-manager yarn start:dev

# 3. Start Vite Dark-Dashboard frontend (port 5544, proxies /api -> 3020)
cd ../admin && yarn install && yarn dev
```

---

## Documentation

- [Private Deployment & v1 Upgrade Guide](docs/DEPLOYMENT.md) — Docker Compose, Kubernetes, Caddy/Nginx reverse proxy, backup/restore, and upgrading from v1.x with zero broken links.
- [Layered Configuration System](docs/LAYERED_CONFIG.md) — Designing reusable `base`/`dns`/`rules`/`patch` layers, template inheritance, target remaps, and route simulation.
- [Host Setup, sing-box/Clash API & Traffic Control](docs/HOST_SETUP_AND_API.md) — Connecting remote controllers, running one-click VPS setup, and configuring per-user traffic quotas & UUID isolation.
- [Contributing](CONTRIBUTING.md) & [Security Policy](SECURITY.md)

---

## License

[MIT](LICENSE)
