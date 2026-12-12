<div align="center">

# Proxy Manager v2

**16-Bit 像素风 Clash (mihomo) & sing-box 全栈控制中心**

实时像素节点拓扑 · 自动运维巡检 · 线路/公告/Uptime · 套餐与兑换码 · 双核真校验 · 移动端原生适配

**中文** · [English](./README.en.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-2c6bed.svg?style=flat-square)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-22-16864a.svg?style=flat-square)](https://nodejs.org/)
[![NestJS](https://img.shields.io/badge/NestJS-11-e0234e.svg?style=flat-square)](https://nestjs.com/)
[![React](https://img.shields.io/badge/React-19-2c6bed.svg?style=flat-square)](https://react.dev/)
[![Go](https://img.shields.io/badge/Go-1.24-00add8.svg?style=flat-square)](https://go.dev/)
[![Docker](https://img.shields.io/badge/Docker-Multi--Arch-2496ed.svg?style=flat-square)](./Dockerfile)

<br />

<img src="./docs/screenshots/overview.png" alt="Proxy Manager v2 — 16-Bit Pixel Topology & Fleet HUD (Day)" width="100%" />

</div>

---

## 为什么选择 Proxy Manager v2？

大多数代理工具要么严肃枯燥像 3 点钟的告警墙，要么功能割裂（订阅转换不管节点健康，单机面板不管团队分发）。**Proxy Manager v2** 以 **16-Bit 像素掌机/街机美学** 把个人日常代理控制与可商业化的轻量机场能力合二为一：

- **炫酷实时像素拓扑图 + 自动运维（Auto-Ops）**：接入主机后自动发现节点并编排为 `Clients → Core Hub → Relays → Egress` 交互式像素电路图，数据包沿实时链路流动，点击任意节点即查 CPU / 内存 / 延迟 / 30 格 Uptime 心跳条，异常自动告警。
- **像机场一样的线路目录、公告板与历史 Uptime**：内置线路分级（`IEPL` / `PRO` / `AI` / `HOME`）、流量倍率（`0.5x` / `1.0x` / `1.5x`）、定时 TCP/API 自动探测与 `24h / 7d / 30d` Uptime 统计，支持置顶公告直达用户门户。
- **个人额度管理 & 未来可售卖的套餐 + 兑换码体系**：内置多档套餐（`Starter / Pro / VIP`）与批量 `PM-XXXX-XXXX-XXXX` 兑换码生成；既可直接给亲友/同事一键分配额度，也支持用户在门户自助输入兑换码原子化叠加流量与有效期（防并发重复核销）。
- **直连 sing-box & Clash API + 一键 VPS 装机**：支持一键脚本或 SSH 装机，自动部署心跳上报与 VPS 端按用户 UUID 同步（超额或禁用自动从节点吊销），实时测速、查看/切断活动连接、热重载。
- **分层配置引擎 + 双核真校验 + 100% 兼容旧订阅**：可复用 `Config Layer` + 推送前 `Route Simulator` 路由仿真；同一订阅原生输出 Clash YAML 与 `?format=singbox`（sing-box 1.14），支持全量一键真实 `mihomo -t` + Go `clash2singbox` 双核校验。
- **16-Bit 日间掌机 / 夜间街机双主题 + 移动端全兼容**：拒绝压抑黑屏，提供温润日间纸屏与暗夜街机双皮肤一键切换；手机端配备专属底部像素 Dock 与 0 横向溢出自适应布局。

---

## 界面预览

### 1. 夜间街机模式（Night Arcade）& 实时像素节点拓扑
一键切换 `DAY / NIGHT` 主题，Canvas 拓扑图随 CSS 变量即时重绘。

<img src="./docs/screenshots/overview-night.png" alt="Night Arcade Mode & Live Pixel Topology" width="100%" />

### 2. 公告板、线路目录 & 30 格像素 Uptime 心跳条
自动巡检所有关联主机与独立线路，展示延迟、倍率、`24h/7d/30d` 可用率与公告推送。

<img src="./docs/screenshots/lines-uptime.png" alt="Notice Board, Airport Lines & 30-Slot Pixel Uptime" width="100%" />

### 3. 商业化套餐 & 兑换码金库（Plans & Redeem Codes）
支持按套餐定价/流量/速率/线路权限分级，一键批量铸造兑换码或直接分配给指定用户。

<img src="./docs/screenshots/plans-codes.png" alt="Plans & Redeem Codes Vault" width="100%" />

### 4. 独立用户自助门户（Player Portal）
普通用户登录直达精简像素门户：看公告、输兑换码秒充流量、RPG 血条看剩余配额、一键复制 Clash / sing-box 订阅与扫码、实时查看线路 Uptime。

<img src="./docs/screenshots/user-portal.png" alt="User Self-Service Player Portal" width="100%" />

### 5. 移动端原生体验（iPhone 390px 实测 0px 横向溢出）
底部固定像素 Dock 导航，单手即可查看节点状态、核销兑换码、复制订阅与管理配额。

<p align="center">
  <img src="./docs/screenshots/mobile-admin.png" alt="Mobile Admin HUD & Bottom Dock" width="44%" />
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="./docs/screenshots/mobile-portal.png" alt="Mobile Player Portal" width="44%" />
</p>

---

## 快速开始（3 分钟私有化部署）

### 方式一：Docker Compose（推荐）

```bash
git clone https://github.com/mereithhh/clash-server.git proxy-manager
cd proxy-manager
cp .env.example .env
# 编辑 .env 设置 ADMIN_PASSWORD / JWT_SECRET / ENCRYPTION_KEY / PUBLIC_URL
docker compose up -d --build
```

访问 `http://<your-host>:3020` 即可进入 16-Bit 控制台。反代（Caddy / Nginx）请对 `/api/telemetry/stream` 关闭缓冲以开启实时 SSE 推送，详见 [私有化部署与 v1 零停机升级指南](./docs/DEPLOYMENT.md)。

### 方式二：Kubernetes 部署

```bash
cp deploy/kubernetes/secret.example.yaml deploy/kubernetes/secret.yaml
kubectl apply -f deploy/kubernetes/secret.yaml
kubectl apply -f deploy/kubernetes/deployment.yaml
kubectl apply -f deploy/kubernetes/service-ingress.yaml
```

---

## v1.x 零停机无缝升级

- **100% 兼容 v1 MongoDB 集合**：保留 `nodes`、`groups`、`subs`、`templates`、`planes`、`rules`、`configs`，新增集合纯增量扩展。
- **已发订阅零中断**：所有历史 `/api/sub/:pathname` 与 `?format=singbox` 链接保持原样工作。

---

## 本地开发（Node 22 + pnpm 10 + Go 1.24）

```bash
pnpm install
pnpm build:converter
pnpm dev:server   # NestJS 11 API (:3020)
pnpm dev:admin    # React 19 + Vite 6 (:5544)

pnpm lint && pnpm build && pnpm test
```

---

## 文档目录

| 文档 | 说明 |
| --- | --- |
| [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) | Docker Compose / K8s / Caddy / Nginx 反代与 v1 无缝升级 |
| [docs/HOST_SETUP.md](./docs/HOST_SETUP.md) | 一键 VPS 装机（VLESS-Reality / Hysteria2 / SS）与 UUID 同步 |
| [docs/LAYERED_CONFIG.md](./docs/LAYERED_CONFIG.md) | 分层配置引擎、继承优先级与路由仿真器 |
| [docs/API.md](./docs/API.md) | REST API、RBAC、套餐兑换、拓扑图与 SSE 协议 |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | 贡献规范与开发流程 |

---

## License

基于 [MIT License](./LICENSE) 开源。
