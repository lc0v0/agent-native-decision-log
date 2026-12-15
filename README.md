# Agent Native Decision Log

一个可以快速复刻的 **Agent-Native** 小项目：人和 AI Agent 通过同一套 Action、同一份 SQL 数据与同一份页面上下文，协作记录、更新和回顾决策。

项目基于 [BuilderIO/agent-native](https://github.com/BuilderIO/agent-native) 的官方 `chat` 模板改造，保留其 Agent 对话、认证与实时同步能力，并加入了领域数据、共享 Action、决策面板和专用 Agent 提示词。

## 为什么它是 Agent-Native

- **Shared actions**：`list-decisions`、`create-decision`、`update-decision`、`delete-decision` 同时供前端、Agent、CLI、HTTP 和 MCP 使用。
- **Shared data**：页面与 Agent 都通过 Drizzle 读写同一张 `decisions` 表，本地默认使用 PGlite，设置 `DATABASE_URL` 后可切换到 PostgreSQL。
- **Shared context**：Agent 可通过 `view-screen` 查看当前路由和页面状态，不需要“点击 UI”。
- **Agent chat**：右侧 Agent 面板可以直接创建、决定、重开、归档或汇总记录。
- **零额外基础设施**：模型密钥在应用内配置，本地数据库自动初始化，不需要先安装 PostgreSQL。

## 功能

- 创建决策记录：标题、背景与约束、当前倾向。
- 按状态筛选：待决定、已决定、已归档。
- 在页面中记录最终选择、重新打开或归档。
- 让 Agent 创建和修改同一批记录，例如：
  - “把选数据库的决定标记为已决定：本地用 PGlite，生产用 PostgreSQL。”
  - “汇总当前所有待决定事项，并指出缺少哪些信息。”
  - “新建一个决策：是否把部署平台迁到 Railway。”
- 本地 PGlite 持久化，生产环境可切换 PostgreSQL。
- 基于 Agent Native 的认证、实时刷新、Action 注册和可观测性页面。

## 技术栈

- TypeScript、React 19、React Router 8、Vite 8
- Agent Native Core / AgentKit / Toolkit
- Drizzle ORM、PGlite（本地）/ PostgreSQL（生产）
- Zod

## 快速开始

要求：Node.js `>=22.22.0`、pnpm 10、可用的模型 API Key。

```powershell
Copy-Item .env.example .env
corepack enable
pnpm install
pnpm dev
```

本地只在自己电脑上体验时，可在 `.env` 中取消注释：

```dotenv
AUTH_DISABLED=true
```

不要在公网部署中关闭认证。首次打开应用后，在 Agent 设置面板中连接你的模型提供商并填写 API Key；密钥由 Agent Native 的凭据存储管理，不需要写进仓库。

## 常用命令

```powershell
pnpm dev          # 启动本地开发环境
pnpm typecheck    # TypeScript 检查
pnpm test         # 单元测试
pnpm build        # 生产构建
pnpm action list-decisions
```

CLI 也可以直接调用同一批共享 Action：

```powershell
$env:AGENT_USER_EMAIL = "dev@local.test"
pnpm action create-decision --title "选择本地数据库" --context "希望零配置启动" --chosenOption "PGlite"
```

本地 `AUTH_DISABLED=true` 演示账号是 `dev@local.test`，CLI 通过 `AGENT_USER_EMAIL` 模拟该已登录用户；实际部署时应由认证会话提供用户身份。首次使用 CLI 前请至少启动一次 `pnpm dev`，让 Agent Native 完成框架表初始化。

## 项目结构

```text
actions/                     人与 Agent 共用的 Action
app/components/home/         决策日志页面
server/db/                   Drizzle schema 与数据库客户端
server/lib/                  决策存储与当前用户辅助函数
server/plugins/db.ts         命名、可追加的数据库迁移
server/plugins/agent-chat.ts Agent 工具与系统提示词
shared/decision.ts           前后端共享的 Zod 与 TypeScript 类型
```

## 数据流

```text
页面按钮 / 表单
      |
      +----> useActionQuery / useActionMutation ----+
                                                    v
Agent 工具 / CLI / HTTP / MCP ----------------> shared actions
                                                    |
                                                    v
                                      Drizzle -> PGlite / PostgreSQL
                                                    |
                                                    v
                                               decisions 表
```

页面和 Agent 不各自实现业务逻辑，而是调用同一 Action。Action 成功后，Agent Native 的变更事件会刷新相关查询，因此两边看到的是同一份最新数据。

## 扩展方式

1. 在 `server/db/schema.ts` 增加字段时，同时向 `server/plugins/db.ts` 追加新版本迁移，不修改已执行过的迁移。
2. 在 `actions/` 中新增一个默认导出的 `defineAction`，一个文件只负责一个 Action。
3. 页面使用 `useActionQuery` / `useActionMutation`，Agent 会自动获得相同工具。
4. 需要更多页面上下文时，继续使用 application state 和 navigation，而不是让 Agent 读取屏幕像素。

## 来源与许可

脚手架来自 [BuilderIO/agent-native](https://github.com/BuilderIO/agent-native)，使用 MIT License。来源说明见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)，许可证全文见 [LICENSE](./LICENSE)。
