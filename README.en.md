<div align="center">

# Proxy Manager v2

**A Full-Stack Control Plane for Clash (mihomo) & sing-box Fleets**

Direct Node API · 1-Click VPS Setup · Layered Config Engine · Dual-Core Validation · Per-User Quotas · Multi-User RBAC Portal

[中文](./README.md) · **English**

[![License: MIT](https://img.shields.io/badge/License-MIT-6aa7f4.svg?style=flat-square)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-22-73bf69.svg?style=flat-square)](https://nodejs.org/)
[![NestJS](https://img.shields.io/badge/NestJS-11-e0234e.svg?style=flat-square)](https://nestjs.com/)
[![React](https://img.shields.io/badge/React-19-61dafb.svg?style=flat-square)](https://react.dev/)
[![Go](https://img.shields.io/badge/Go-1.24-00add8.svg?style=flat-square)](https://go.dev/)
[![Docker](https://img.shields.io/badge/Docker-Multi--Arch-2496ed.svg?style=flat-square)](./Dockerfile)

<br />

<img src="./docs/screenshots/overview.png" alt="Proxy Manager v2 Overview Dashboard" width="100%" />

</div>

---

## Why Proxy Manager v2?

Most self-hosted proxy tools either only handle **subscription conversion** (blind to server health and traffic) or only manage **a single VPS panel** (clumsy for multi-client routing rules and team distribution). **Proxy Manager v2** unifies **layered config orchestration, direct host fleet control, real-time telemetry, and a multi-user portal** in one lightweight self-hosted stack:

- **Direct sing-box & Clash / mihomo API + 1-Click VPS Provisioning**: Stop hand-editing `sing-box` configs, Reality keypairs, and systemd units. Provision new VPS hosts via a 1-click shell script or built-in SSH bootstrap, then probe health, test latency, inspect/close live connections, switch proxy groups, and hot-reload configs straight from the console.
- **Layered Config Engine + Route Simulator**: Decompose base settings, DNS patches, and routing rules into reusable `Config Layers` with explicit priority and template inheritance. Dry-run any list of domains or IPs in the **Route Simulator** before rolling changes out to clients.
- **True Dual-Core Validation & 100% Legacy Compatibility**: Every `/api/sub/:path` endpoint serves Clash/mihomo YAML natively and sing-box 1.12+/1.14 JSON via `?format=singbox` using a built-in Go converter. Validate single subscriptions or your entire fleet with one click (`validate all`) against real `mihomo -t` and `clash2singbox`.
- **Per-User Traffic Quotas + Automatic VPS UUID Sync**: Enforce monthly byte quotas, reset days, expiration dates, bandwidth caps, and connection limits with standard `Subscription-Userinfo` headers. Host agents periodically reconcile active user UUIDs—**automatically revoking over-quota or disabled users at the VPS inbound layer**.
- **Enterprise-Grade RBAC + Isolated User Self-Service Portal**: Three built-in roles (`admin`, `operator`, `user`), `scrypt` password hashing, instant session revocation via `tokenVersion`, brute-force login rate limiting, and scoped `pm_...` API tokens. Standard `user` accounts land in a dedicated self-service portal (copy links, QR codes, quota waterlines) with zero exposure to fleet internals.
- **Approachable Daylight Indie UI (with Light / Dark Toggle)**: Designed like a crisp native desktop utility rather than a gloomy enterprise paging wall—complete with smooth SVG throughput curves, live SSE updates, and a one-click Dark theme toggle. Powered by `pnpm` workspaces, `Node 22`, `NestJS 11`, `React 19`, `Vite 6`, `Go 1.24`, `Biome`, and `Vitest` in a single multi-arch Docker image.

### Comparison

| Capability | Subscription Converters | Single-Host Panels (e.g. 3x-ui) | **Proxy Manager v2** |
| --- | :---: | :---: | :---: |
| Native Clash/mihomo + sing-box 1.14 dual output | Partial | ✗ | **✓ Built-in Go converter + dual-core verify** |
| Reusable config layers + pre-deploy route simulator | ✗ | ✗ | **✓ Layer inheritance + Route Simulator** |
| Multi-VPS fleet management + 1-click provisioning | ✗ | Single-host focus | **✓ Fleet console + SSH / 1-click script** |
| Direct node API (delay test / connections / reload) | ✗ | ✗ | **✓ Direct sing-box & Clash controller API** |
| Per-user quotas + `Subscription-Userinfo` + UUID sync | ✗ | Local only | **✓ Fleet-wide accounting + auto revocation** |
| Multi-user RBAC + isolated self-service portal + API tokens | ✗ | Minimal | **✓ 3-tier RBAC + scoped `pm_` tokens** |

---

## Visual Tour

### 1. Host Fleet & Direct sing-box / Clash API
Monitor CPU, memory, active connections, and live throughput across every VPS. Generate 1-click setup scripts or bootstrap over SSH, inspect proxy groups, test delays, and close individual connections in real time.

<img src="./docs/screenshots/hosts-api.png" alt="Host Fleet and Direct sing-box Clash API" width="100%" />

### 2. Layered Config Engine & Route Simulator
Compose ad-blocking, AI routing, private LAN / Tailscale bypass, and GeoIP layers cleanly, then dry-run target domains and CIDRs in the Route Simulator before publishing.

<img src="./docs/screenshots/config-layers.png" alt="Layered Config Engine and Route Simulator" width="100%" />

### 3. Subscriptions, Quotas & Batch Dual-Core Validation
Run `validate all` to verify every subscription against real `mihomo` and `clash2singbox` binaries (`2x ok` inline badges), manage monthly quotas, bandwidth limits, dedicated UUIDs, and track client User-Agents.

<img src="./docs/screenshots/subscriptions.png" alt="Subscriptions and Dual-Core Validation" width="100%" />

### 4. Multi-User RBAC, Scoped API Tokens & Redacted Backup Export
Manage `admin`, `operator`, and `user` accounts, reset passwords, kick active sessions immediately, issue role-scoped expiring `pm_...` API tokens for CI/automation, and export redacted system snapshots.

<img src="./docs/screenshots/users-access.png" alt="RBAC Users and Scoped API Tokens" width="100%" />

### 5. Isolated User Self-Service Portal (`user` role)
End users sign in to a clean, isolated portal showing only their assigned subscriptions, traffic usage waterlines, 1-click Clash / sing-box link copy, and QR codes—never seeing admin infrastructure.

<img src="./docs/screenshots/user-portal.png" alt="Isolated User Self-Service Portal" width="100%" />

---

## Architecture

```text
                    ┌───────────────────────────────────────────┐
                    │     Proxy Manager Web UI (React 19)       │
                    │  Light / Dark Theme · Console & Portal    │
                    └────────────────────┬──────────────────────┘
                                         │ HTTPS / REST / SSE
                    ┌────────────────────▼──────────────────────┐
                    │   Proxy Manager Server (NestJS 11 / N22)  │
                    │  ┌──────────┬──────────────┬───────────┐  │
                    │  │ RBAC &   │ Layer Engine │ Telemetry │  │
                    │  │ API Auth │ & Route Sim  │ & Quotas  │  │
                    │  └────┬─────┴──────┬───────┴─────┬─────┘  │
                    │       │  mihomo -t │ clash2sb(Go)│        │
                    └───────┼────────────┼─────────────┼────────┘
                            │            │             │
              ┌─────────────▼──┐    ┌────▼─────┐  ┌────▼──────────────────┐
              │   MongoDB 7    │    │ Clients  │  │  Managed VPS Fleet    │
              │ v1-compatible  │    │ Clash /  │  │ sing-box / mihomo API │
              │  collections   │    │ sing-box │  │ Heartbeat + UUID Sync │
              └────────────────┘    └──────────┘  └───────────────────────┘
```

---

## Quick Start (3-Minute Private Deployment)

### Option 1: Docker Compose (Recommended)

```bash
git clone https://github.com/mereithhh/clash-server.git proxy-manager
cd proxy-manager
cp .env.example .env
```

Edit `.env` with a strong admin password and random cryptographic keys (`openssl rand -hex 32`):

```bash
ADMIN_USERNAME=admin
ADMIN_PASSWORD=replace-with-a-strong-password
JWT_SECRET=replace-with-64-hex-chars
ENCRYPTION_KEY=replace-with-64-hex-chars
PUBLIC_URL=https://proxy.example.com
```

Start MongoDB 7 and Proxy Manager v2:

```bash
docker compose up -d --build
```

Open `http://<your-host>:3020` to sign in. When placing Caddy or Nginx in front, disable response buffering on `/api/telemetry/stream` so SSE events flush immediately (see [Deployment Guide](./docs/DEPLOYMENT.md)).

### Option 2: Kubernetes

Parameterized manifests are ready under [`deploy/kubernetes/`](./deploy/kubernetes/):

```bash
cp deploy/kubernetes/secret.example.yaml deploy/kubernetes/secret.yaml
# Fill in MONGO_URL, ADMIN_PASSWORD, JWT_SECRET, ENCRYPTION_KEY
kubectl apply -f deploy/kubernetes/secret.yaml
kubectl apply -f deploy/kubernetes/deployment.yaml
kubectl apply -f deploy/kubernetes/service-ingress.yaml
```

---

## Zero-Downtime Upgrade from v1.x

Upgrading an existing `clash-server` v1 deployment requires **no database migration**:

- **100% collection compatibility**: Keeps `nodes`, `groups`, `subs`, `templates`, `planes`, `rules`, and `configs` intact.
- **Zero broken links**: Every existing `/api/sub/:pathname` and `?format=singbox` URL continues working unchanged (defaulting to enabled, unlimited traffic, and `raw` template mode).
- **Backward-compatible env vars**: Legacy `PASSWD` and comma-separated `ADMIN_USERNAME` values remain supported.

See the full checklist in [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md#3-upgrading-from-v1x-zero-downtime--100-link-compatibility).

---

## Local Development

Prerequisites: `Node.js >= 22`, `pnpm >= 10`, `Go >= 1.24`, and MongoDB.

```bash
# 1. Install workspace dependencies
pnpm install

# 2. Build the Go Clash -> sing-box 1.14 converter
pnpm build:converter

# 3. Start backend (:3020) and frontend dev server (:5544)
pnpm dev:server
pnpm dev:admin

# 4. Lint, build, and run all tests (Biome + NestJS 11 + Vite 6 + Vitest + Go)
pnpm lint
pnpm build
pnpm test
```

---

## Documentation

| Document | Scope |
| --- | --- |
| [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) | Docker Compose, Kubernetes, Caddy/Nginx SSE proxy config & v1 upgrade guide |
| [docs/HOST_SETUP.md](./docs/HOST_SETUP.md) | 1-click VPS provisioning (VLESS-Reality / Hysteria2 / SS), direct API & UUID sync |
| [docs/LAYERED_CONFIG.md](./docs/LAYERED_CONFIG.md) | Config layers, inheritance priority & Route Simulator guide |
| [docs/API.md](./docs/API.md) | REST API reference, RBAC matrix, API tokens & SSE event stream |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Contribution guidelines & local dev workflow |

---

## License

Released under the [MIT License](./LICENSE).
