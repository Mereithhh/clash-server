<div align="center">

# Proxy Manager v2

**面向个人与小团队的 Clash (mihomo) & sing-box 全栈控制平面**

直连节点 API · 一键 VPS 装机 · 分层配置引擎 · 双核真校验 · 用户级配额 · 多用户 RBAC 自助门户

**中文** · [English](./README.en.md)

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

## 为什么选择 Proxy Manager v2？

市面上常见方案要么只做「订阅转换」（不管机器状态和流量），要么只做「单机面板」（不管多客户端规则和团队分发）。**Proxy Manager v2** 把 **订阅编排、节点控制面、实时遥测与多用户门户** 整合进一个轻量自托管控制平面：

- **直连 sing-box & Clash / mihomo API + 一键 VPS 装机**：告别手工写 `sing-box` 配置、生成 Reality 密钥和配 `systemd`。面板支持一键生成初始化脚本或通过 SSH 直装，自动部署心跳上报，并可实时探活、延迟测速、查看/切断活动连接、热重载配置。
- **分层配置引擎 + 路由仿真器（不再维护几千行重复 YAML）**：将基础配置、DNS、分流规则、补丁拆分为可复用的 `Config Layer`，按优先级组合并支持模板继承；内置 **Route Simulator**，推送前秒查任意域名 / IP 命中的规则与出口策略。
- **Clash & sing-box 1.14 双核真校验 + 100% 兼容旧订阅**：同一条 `/api/sub/:path` 链接原生输出 Clash/mihomo YAML，附带 `?format=singbox` 实时由内置 Go 转换器输出 sing-box 1.12+/1.14 JSON；支持单条与全量**一键双核真校验**（真实 `mihomo -t` + `clash2singbox`）。
- **用户级流量配额 + VPS 端 UUID 自动同步**：支持按订阅设置月度流量上限、自动重置日、过期时间、速率与连接数限制，自动下发标准 `Subscription-Userinfo` 响应头；主机侧 Agent 自动拉取有效 UUID 列表，**超额或禁用后自动从节点吊销**。
- **企业级多用户 RBAC + 隔离式用户自助门户**：内置 `admin / operator / user` 三级角色、`scrypt` 密码哈希、`tokenVersion` 即时踢下线、防爆破限流与分级 `pm_...` API Token；普通用户登录仅可见专属自助门户（复制订阅、扫码导入、查看流量水位），零运维信息泄露。
- **清爽通透的日间桌面体验（支持一键亮/暗切换）**：摒弃严肃压抑的传统监控黑屏，以原生桌面工具质感打造高可读性浅色界面，内置平滑吞吐曲线、实时 SSE 推送与侧边栏一键 Dark Mode；全栈采用 `pnpm` + `Node 22` + `NestJS 11` + `React 19` + `Vite 6` + `Go 1.24` + `Biome` + `Vitest`，单镜像开箱即用。

### 能力对比

| 能力维度 | 纯订阅转换（Subconverter 等） | 单机节点面板（3x-ui 等） | **Proxy Manager v2** |
| --- | :---: | :---: | :---: |
| Clash/mihomo + sing-box 1.14 双格式原生输出 | 部分 | ✗ | **✓ 内置 Go 转换器 + 双核真校验** |
| 分层规则复用 + 推送前路由仿真 | ✗ | ✗ | **✓ Layer 继承 + Route Simulator** |
| 多台 VPS 统一管控 + 一键装机 | ✗ | 单机为主 | **✓ 多机编队 + SSH / 一键脚本** |
| 直连节点 API（测速 / 连接 / 切组 / 热重载） | ✗ | ✗ | **✓ 原生直连 sing-box & Clash API** |
| 用户级配额 + `Subscription-Userinfo` + UUID 同步 | ✗ | 仅单机 | **✓ 跨主机聚合 + 自动吊销** |
| 多用户 RBAC + 隔离自助门户 + API Token | ✗ | 弱 | **✓ 完整三角色 RBAC + 自助门户** |

---

## 界面预览

### 1. 主机编队 & 直连 sing-box / Clash 控制面
实时掌握每台 VPS 的 CPU / 内存 / 活跃连接 / 上下行吞吐，一键弹出初始化脚本或 SSH 装机，直接查看并管理远端代理组与实时连接。

<img src="./docs/screenshots/hosts-api.png" alt="Host Fleet and Direct sing-box Clash API" width="100%" />

### 2. 分层配置引擎 & 实时路由仿真器
把广告拦截、AI 分流、内网/Tailscale 直连、国内直连拆成独立图层，在发版前通过 Route Simulator 批量测试域名与 CIDR 命中情况。

<img src="./docs/screenshots/config-layers.png" alt="Layered Config Engine and Route Simulator" width="100%" />

### 3. 订阅分发、用户配额与一键批量双核校验
支持一键 `validate all` 对所有订阅同时执行 Clash + sing-box 真校验（实时显示 `2x ok` 徽章），精细管控流量限额、过期时间、独立 UUID 与客户端 UA 审计。

<img src="./docs/screenshots/subscriptions.png" alt="Subscriptions and Dual-Core Validation" width="100%" />

### 4. 多用户 RBAC、分级 API Token 与脱敏备份导出
管理员可分配 `admin / operator / user` 角色、一键重置密码或即时踢下线（`kick`）、签发带角色与过期时间的 `pm_...` API Token，并支持一键导出脱敏系统快照。

<img src="./docs/screenshots/users-access.png" alt="RBAC Users and Scoped API Tokens" width="100%" />

### 5. 隔离式用户自助门户（`user` 角色专属视角）
给同事、家人或客户分配普通账号后，登录后自动进入精简自助门户：直观查看流量水位、一键复制 Clash / sing-box 订阅链接或扫码导入，完全隔离后台节点与主机信息。

<img src="./docs/screenshots/user-portal.png" alt="Isolated User Self-Service Portal" width="100%" />

---

## 系统架构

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

## 快速开始（3 分钟私有化部署）

### 方式一：Docker Compose（推荐）

```bash
git clone https://github.com/mereithhh/clash-server.git proxy-manager
cd proxy-manager
cp .env.example .env
```

编辑 `.env`，设置管理员密码与安全密钥（可用 `openssl rand -hex 32` 生成）：

```bash
ADMIN_USERNAME=admin
ADMIN_PASSWORD=replace-with-a-strong-password
JWT_SECRET=replace-with-64-hex-chars
ENCRYPTION_KEY=replace-with-64-hex-chars
PUBLIC_URL=https://proxy.example.com
```

启动服务（自动拉起 MongoDB 7 与多阶段构建的 Proxy Manager 镜像）：

```bash
docker compose up -d --build
```

打开 `http://<your-host>:3020` 登录控制台。反代（Caddy / Nginx）请关闭 `/api/telemetry/stream` 的缓冲以确保 SSE 实时推送，完整配置见 [私有化部署与升级指南](./docs/DEPLOYMENT.md)。

### 方式二：Kubernetes 部署

项目内置参数化 K8s 清单，详见 [`deploy/kubernetes/`](./deploy/kubernetes/) 与 [部署指南](./docs/DEPLOYMENT.md#2-kubernetes-deployment)：

```bash
cp deploy/kubernetes/secret.example.yaml deploy/kubernetes/secret.yaml
# 填入真实 MONGO_URL、ADMIN_PASSWORD、JWT_SECRET、ENCRYPTION_KEY
kubectl apply -f deploy/kubernetes/secret.yaml
kubectl apply -f deploy/kubernetes/deployment.yaml
kubectl apply -f deploy/kubernetes/service-ingress.yaml
```

---

## v1.x 零停机无缝升级

如果你已在生产环境运行旧版 `clash-server` (v1)：

- **100% 数据库集合兼容**：完整保留 `nodes`、`groups`、`subs`、`templates`、`planes`、`rules`、`configs` 集合结构，无需迁移脚本。
- **已发订阅链接零中断**：所有历史 `/api/sub/:pathname` 与 `?format=singbox` 链接默认启用、不限流量，旧模板默认保持 `raw` 模式原样渲染。
- **平滑鉴权兼容**：继续支持旧环境变量 `PASSWD` 与逗号分隔的 `ADMIN_USERNAME`（如 `ADMIN_USERNAME=admin,legacyuser`）。

详细步骤见 [v1 升级检查清单](./docs/DEPLOYMENT.md#3-upgrading-from-v1x-zero-downtime--100-link-compatibility)。

---

## 本地开发

环境要求：`Node.js >= 22`、`pnpm >= 10`、`Go >= 1.24`、本地或远程 MongoDB。

```bash
# 1. 安装全仓工作区依赖
pnpm install

# 2. 编译 Go 转换器（Clash YAML -> sing-box 1.14 JSON）
pnpm build:converter

# 3. 并行启动后端（:3020）与前端开发服（:5544）
pnpm dev:server
pnpm dev:admin

# 4. 代码检查、全量构建与单测（Biome + NestJS 11 + Vite 6 + Vitest + Go test）
pnpm lint
pnpm build
pnpm test
```

---

## 文档目录

| 文档 | 说明 |
| --- | --- |
| [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) | Docker Compose / Kubernetes / Caddy / Nginx 反代与 v1 零停机升级指南 |
| [docs/HOST_SETUP.md](./docs/HOST_SETUP.md) | 一键 VPS 装机（VLESS-Reality / Hysteria2 / SS）、直连 API 与 UUID 同步说明 |
| [docs/LAYERED_CONFIG.md](./docs/LAYERED_CONFIG.md) | 分层配置引擎、继承优先级与路由仿真器使用手册 |
| [docs/API.md](./docs/API.md) | REST API、RBAC 权限矩阵、API Token 与 SSE 实时遥测事件协议 |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | 贡献规范与开发流程 |

---

## License

基于 [MIT License](./LICENSE) 开源。
