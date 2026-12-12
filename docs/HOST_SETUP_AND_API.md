# Host Setup, sing-box / Clash API & User Traffic Control

## 1. Connecting Remote sing-box or Clash (mihomo) APIs

Proxy Manager connects directly to any host exposing a Clash-compatible REST API:
- **mihomo / OpenClash**: configured via `external-controller: 0.0.0.0:9090` and `secret: <token>`.
- **sing-box**: configured via `experimental.clash_api.external_controller` and `experimental.clash_api.secret`.

> **Security recommendation**: Never expose port `9090` on the public internet. Bind it to a private mesh / Tailscale / WireGuard interface (e.g. `100.64.0.1:9090`) and always configure a strong Bearer secret. Proxy Manager encrypts `controllerSecret` at rest using AES-256-GCM (`ENCRYPTION_KEY`).

Once registered under **02 / hosts & api**, Proxy Manager supports:
- Automatic periodic health & throughput polling (`TELEMETRY_POLL_INTERVAL_MS`)
- On-demand **Probe** (`GET /version`, `/configs`, `/proxies`, `/connections`, `/rules`)
- Live **Proxy Group Switching** (`PUT /proxies/:group`) and **Delay Testing** (`GET /proxies/:name/delay`)
- Live **Connections Inspector** with per-connection termination (`DELETE /connections/:id`)
- Remote **Config Reload** (`PUT /configs?force=true`)

---

## 2. One-Click VPS Setup (`sing-box` VLESS-Reality)

1. Register a host under **02 / hosts & api** (address, listen port, Reality decoy/SNI domain, tags).
2. Click **setup** on the host card to generate a time-limited signed one-liner:
   ```bash
   curl -fsSL "https://proxy.example.com/api/hosts/setup-script/<signed-token>" | sudo bash
   ```
   Or click **run via ssh** if the Proxy Manager host has SSH key access to the target machine.

What the idempotent script configures:
1. Kernel TCP BBR + `fq` qdisc tuning (`/etc/sysctl.d/99-proxy-manager-bbr.conf`).
2. Pinned official `sing-box` binary (`amd64` / `arm64`).
3. Fresh X25519 Reality keypair + shortId persisted in `/etc/sing-box/reality.env` (`chmod 600`).
4. `/etc/sing-box/config.json` with:
   - VLESS-Reality-Vision inbound populated with active per-user UUIDs
   - Optional `ip_is_private` rejection on public inbounds
   - `experimental.clash_api` (random bearer secret)
   - `experimental.v2ray_api.stats` enabled for per-user byte counters
5. `sing-box.service` + `proxy-manager-heartbeat.timer` (60s telemetry push to `POST /api/telemetry/report`).
6. Callback (`POST /api/hosts/setup-callback/:token`) that saves Reality publicKey/shortId/controllerSecret and auto-creates the Clash VLESS-Reality node in Proxy Manager.

---

## 3. User-Level Traffic Control & Quotas

Every subscription under **03 / subscriptions** supports:

- **Enable / Suspend Toggle**: Instantly returns HTTP `403` on subscription fetch without deleting the user.
- **Monthly Traffic Limit (GB)** + **Reset Day (1–28)**: Automatically resets usage each billing cycle.
- **Expiration Date**: Automatically rejects expired subscriptions.
- **Rate Limit (Mbps)**: Injects rate limits into rate-aware protocols (e.g. Hysteria2).
- **Standard `Subscription-Userinfo` Header**: Every `GET /api/sub/:path` response includes:
  ```text
  Subscription-Userinfo: upload=<bytes>; download=<bytes>; total=<bytes>; expire=<unix_ts>
  ```
  Supported natively by Clash Verge, Mihomo Party, FlClash, Shadowrocket, and sing-box clients.
- **Dedicated Per-User UUID (`userUuid`)**: When set, Proxy Manager injects that user's isolated UUID into their generated VLESS/VMess nodes so hosts can account traffic per user via `POST /api/telemetry/report` (`userTrafficDeltas`) and revoke individual users without rotating shared credentials.
- **Link Rotation (`revoke & rotate link`)**: Generates a fresh 64-char random pathname to invalidate leaked URLs immediately.

---

## 4. Multi-User RBAC, Self-Service Portal & API Tokens

Proxy Manager v2 includes a full database-backed user & RBAC system (`users` + `api_tokens` collections):

| Role | Access Scope |
|---|---|
| **`admin`** | Full access: manage users/roles/bindings, run host one-click/SSH setup, edit hosts, rotate subscription links, manage nodes/templates/quotas, mint `admin`/`operator`/`readonly` API tokens. |
| **`operator`** | Ops & config console: view fleet telemetry, probe hosts & inspect Controller API, manage nodes/groups/layered templates/subscriptions & quotas, mint `operator`/`readonly` API tokens. Denied from user management, host creation/deletion, SSH setup, and link rotation. |
| **`user`** | **Isolated Self-Service Portal**: sees *only* subscriptions bound to their account (Clash/sing-box links, QR codes, traffic waterline, reset day, expiry) and can change their own password. Strictly blocked (HTTP `403`) from all admin/ops/telemetry/node/host APIs. |
| **`readonly` API Token** | Scoped `pm_...` Bearer token restricted strictly to `GET` endpoints — ideal for read-only health checks (`proxy-check.py`) and monitoring scripts without storing admin passwords. |

Security controls built in:
- Passwords hashed with Node.js `scrypt` + per-user random 16-byte salt (`timingSafeEqual`).
- Login brute-force protection: max 10 failed attempts per `(IP, username)` in 15 minutes → HTTP `429`.
- Instant session revocation: disabling a user, changing/resetting password, or clicking **kick** increments `tokenVersion`, immediately invalidating all issued session tokens.
- Last-admin guard: prevents deleting, demoting, or disabling the final active `admin` account.
