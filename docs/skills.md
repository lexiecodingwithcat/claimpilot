# 技能矩阵（决定谁写代码）

> 初始等级是根据目前情况的估计，已在 Sprint 0（2026-11-24）通过摸底校准。
> 规则：L0 = AI 教、我写；L1 = 我写、AI 审；L2 = AI 写、我审（但我必须能讲清楚）。
> 升级条件：我独立写过一次 + 通过一次苏格拉底式追问。每次升级在下面记录日期。

| 技能 | 当前等级 | 说明 / 升级记录 |
|---|---|---|
| JavaScript / Node.js | L2 | 工作中一直在用 |
| Express 路由与中间件 | L2 | |
| MongoDB / Mongoose 基础 CRUD | L2 | 2026-11-25 决定改用 PostgreSQL（ADR-0002 待写），本项目不再使用 |
| SQL / PostgreSQL 基础（建表、JOIN、事务） | L2（自评） | 2026-11-25 自评比 NoSQL 更熟；Sprint 2 写第一个查询时验证 |
| React 基础（组件、状态、表单） | L2 | |
| Git 基本操作 | L2 | |
| TypeScript（类型、泛型、strict 模式） | L0 | 2026-11-24 摸底：理解 `strictNullChecks`、any 的风险；类型收窄、可辨识联合只答对一半；泛型不会。Sprint 1 起在写 domain 时教 |
| Zod 校验 | L0 | |
| pnpm monorepo / 工程配置 | L0 | 第一次由 AI 带着配，之后 AI 负责 |
| 自动化测试（Vitest、Supertest、内存数据库） | L0 | 前几个测试我写，之后重复的测试交给 AI。2026-11-24 摸底：在 Jest 里改过别人写的测试，没独立设计过；单元 / 集成的概念清楚 |
| 金额精度与 Decimal | L0 | 核心逻辑，必须我写 |
| 状态机与并发控制（乐观锁、条件更新） | L0 | 核心逻辑，必须我写 |
| 数据库事务与幂等 | L0 | 核心逻辑，必须我写。2026-11-25 S0 复盘：概念已通过小测（幂等键粒度、版本号 vs 幂等的分工），还没写过代码 |
| 流水账与红冲（记账思维） | L0 | 核心逻辑，必须我写 |
| REST API 设计（错误格式、分页、幂等键） | L1 | |
| 认证与授权（JWT、RBAC、Cognito） | L0 | |
| AWS 基础（IAM、区域、计费、Budgets） | L0 | 2026-11-24 摸底：在控制台点过 Lambda、DynamoDB、Step Functions；root 和 IAM 的区别基本清楚；最小权限（Action / Resource 收窄）待学 |
| AWS CDK | L0 | |
| S3（预签名 URL、加密、生命周期） | L0 | |
| SQS、死信队列、重试、幂等消费 | L0 | |
| AWS Lambda 与 API Gateway | L0 | 控制台用过 Lambda，没用代码部署过 |
| Textract | L0 | |
| Bedrock 与模型调用、工具调用 | L0 | |
| LangGraph（图、状态、interrupt、checkpointer） | L0 | |
| 提示词设计与结构化输出 | L0 | |
| AI 评估（评估集、指标、回归对比） | L0 | |
| 可观测性（结构化日志、指标、追踪、告警） | L0 | |
| CI/CD（GitHub Actions、OIDC） | GitHub Actions：L1 · OIDC：L0 | 2026-11-29 亲手写了 PR 检查 workflow（触发条件、最小权限、超时、版本取自 `.nvmrc` 和 `packageManager`、依赖缓存、`--frozen-lockfile`），通过追问。OIDC 部署在 Sprint 5 |
| 系统设计表达（画架构、讲取舍） | L0 | 每个 Sprint 的复盘里练 |
