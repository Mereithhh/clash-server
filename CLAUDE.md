# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

Clash 规则管理服务器（proxy-manager），用于管理 Clash 代理节点、分组、规则、模板，并生成订阅链接供 Clash/Stash 客户端使用。

## 项目结构

单仓库，两个独立子项目：

- `server/` — NestJS 后端（TypeScript），端口 3020，使用 MongoDB（通过 Mongoose）
- `admin/` — React 前端（Vite + Ant Design），开发端口 5544，通过 `/api` 代理到后端

## 常用命令

### 后端 (server/)
```bash
cd server
yarn                    # 安装依赖
yarn start:dev          # 开发模式（热重载）
yarn build              # 构建
yarn start:prod         # 生产模式
yarn lint               # ESLint 检查并自动修复
yarn test               # 单元测试 (Jest)
yarn test:e2e           # E2E 测试
yarn format             # Prettier 格式化
```

### 前端 (admin/)
```bash
cd admin
yarn                    # 安装依赖
yarn dev                # 开发模式 (localhost:5544)
yarn build              # 构建（tsc + vite build）
```

### Docker
```bash
docker build -t proxy-manager .    # 多阶段构建，最终暴露 3020 端口
```

## 架构关键点

### 数据模型（MongoDB Collections）
- **Node** — 代理节点（存储 clashRule/socksRule/v2rayRule YAML 字符串，支持 tags 标签筛选）
- **Group** — 代理分组（url-test/fallback/select/load-balance/relay，引用 Node ID 和 tags）
- **Sub** — 订阅配置（定义用哪些节点/分组/模板/机场生成订阅，支持 excludeTags 排除节点）
- **Template** — Clash 配置模板（YAML 字符串，包含基础 DNS/proxy-groups/rules 等）
- **Rule** — 自定义规则（追加到模板规则之前）
- **Plane** — 机场订阅源（HTTP proxy-provider）
- **Config** — 系统配置项（如 urlTestConfig）

### 核心订阅生成流程
`GET /api/sub/:path` → `SubController.getClashRule()` → `generate()`

1. 通过 path 查找 Sub 配置
2. 根据 subType（all/custom）+ proxyTags + excludeTags 筛选节点
3. 解析 Group 引用，将 ID 映射为节点名称
4. 从数据库加载 Template YAML 作为基础模板
5. `generate()` 函数（`server/src/util/generate.ts`）将节点、分组、规则、机场合并到模板中
6. 输出最终 YAML 配置

### 认证机制
- 每次启动生成随机 256 位 token，存储在 `global.token`
- 前端通过登录获取 token，后续请求在 header 中携带 `token` 字段
- `AuthGuard` 校验 header token，订阅下载接口（`GET /api/sub/:path`）不需要认证

### 数据库配置
MongoDB 连接字符串来源：环境变量 `MONGO_URL`，或根目录 `config.json` 中的 `mongo` 字段。

### CI/CD
通过 Git tag（`v*`）触发 GitHub Actions：构建 Docker 镜像推送到 DockerHub（`mereith/proxy-manager`），然后通过 kubectl 部署到 K8s。

## 后端代码组织

每个实体遵循三层结构：
- `schema/` — Mongoose Schema 定义
- `provider/` — 数据库操作层（类似 Service/Repository）
- `controller/` — HTTP 路由控制器

所有 API 路径以 `/api/` 开头，前端静态文件由 `ServeStaticModule` 从 `admin/` 目录提供。
