# Sprint 0 Review（2026-11-25）

## 1. 验收

| 标准 | 结果 |
|---|---|
| `pnpm test` 能跑 | ✅ `pnpm check` 全绿（main） |
| AWS Budgets 告警 | ✅ $30/月；IAM 用户已开 MFA |
| 技能矩阵已校准 | ✅ |
| 产品简介 / ADR-0001 / 领域规则 | ✅（我出素材和决定，Claude 执笔） |

额外产出：系统地图、风险登记表、学习日志。PR #1–#5 全部合并。

## 2. 凭记忆讲流程（流程 E）

- 讲到：format → lint → typecheck 才能合并。
- **缺口**：漏了 test；没讲出每项检查拦什么、为什么按这个顺序（快的在前）；分支 / PR / review 步骤；部署段（S5 内容，正常）。

## 3. 苏格拉底式拷问

| # | 问题 | 评级 | 要点 / 缺口 |
|---|---|---|---|
| Q1 | 现在谁在执行检查？忘了跑就 merge 会怎样？ | 缺口 | 目前只是约定，没有任何东西拦。需要 CI（自动跑）+ 分支保护（强制）。免费账号的私有仓库不能设分支保护 |
| Q2 | 为什么选这个数据库？ | 缺口 → 部分 | 第一次用了**公司现有系统**的语境回答（"app 已存在、迁移成本"）——违背净室立场，面试会前后矛盾。暴露出 ADR-0001 的 MongoDB 没和我讨论过 → 改用 PostgreSQL。第二次只说了"更熟 SQL"，缺数据本身的理由 |
| Q3 | 预算到 80% 没看邮件会怎样？ | 部分 | AWS 不会做任何事。真正拦住要三层：通知到手机 → Budget Actions → 设计上的成本上限（并发、限流、重试上限、token 上限） |

## 4. 模拟面试

### 面试题 1：审批权限设计 — 部分
三方（claimant / preparer / approver）和两条规则讲清楚了；**漏答"怎么测试"**，也没讲服务端执行、身份取自令牌、审计。

> Model answer: "Each claim stores the claimant, the preparer and, at approval time, the approver. The approver must hold the APPROVER role and be neither the claimant nor the preparer. I enforce it on the server; the approver's identity comes from the verified JWT, never the request body. Every approval writes an audit entry. Tests cover each bypass: approving your own claim, approving a claim you prepared, calling approve without the role, passing another user's ID in the body — plus the happy path writing exactly one audit entry, and two concurrent approvals where only one succeeds."

### 面试题 2：账本只追加、不重复入账（PostgreSQL） — 缺口 → 深挖后理解
第一次只答了应用层的状态检查，数据库层空白。之后追问并理清了下面的内容。

> Model answer: "Two layers. In the app, approval is a conditional update — `WHERE id = $1 AND status = 'SUBMITTED' AND version = $2` — in the same transaction that inserts the ledger entries; zero rows means 409. In the database: a unique constraint on the ledger's idempotency key, the app's DB role has only INSERT and SELECT on the ledger, and a trigger rejects UPDATE/DELETE. Corrections are reversal rows with a unique `reversal_of`."

### 深挖记录：并发、幂等、版本号（我自己追问出来的）

1. **粒度对齐**：claim = 报销单（多行），按报销单审批（行业叫 expense report）。被退回后**同一张单子**改了再提交，历史记在 `claim_decisions`（每条带 `claim_version`、原因代码）。
2. **审批事务**：改单子（条件更新）+ 记决定 + 记流水 + 记审计，一个事务。
3. **两类问题**：重复（同一件事做两次）vs 并发冲突（不同的事互相踩）。
4. **两种工具**：
   - 条件更新（状态 + 版本号，乐观锁）：防并发冲突，也挡住大部分重复。
   - 唯一约束（幂等）：防重复，是数据库层的最后防线。
5. **我提出的替代方案**：`claim_decisions` 上"每张单子最多一条 APPROVED"的部分唯一索引 → 这本身就是以 claim_id 为键的幂等。审批路径上流水幂等键是冗余的；保留它是为了人工成本入账、将来的 outbox、脚本修复等其他写入来源。（评级：强）
6. **幂等键粒度**：恰好覆盖"让这件事不同"的因素。太粗（无行号 / 无版本）误拦合法操作；太细（随机 UUID）放过重复。
7. **版本号**：服务端每次修改 +1；浏览器打开时记下，提交时带上；对不上就 409。回答"我看到的还是最新的吗"，幂等回答"这件事做过了吗"。
8. **条件更新本身是原子的**，不需要另外 `SELECT … FOR UPDATE`（悲观锁）。

**小测验**：5 题中 4 题强。附加题（响应丢失后自动重试）数据层判断正确，但漏了体验问题：用户的操作其实成功了却看到 409 → 需要 API 层幂等（`Idempotency-Key` 返回首次结果）。

### 面试题 3：金额代码排错 — 部分
找到：用了 `number` 而不是 Decimal；没检查币种。
缺：1.005 在二进制里是 1.00499…；舍入位置应为"每行先舍入、合计不再舍入"（M4/M5）；输入应为字符串；**又漏答了"怎么改"**。

> Model answer: "Money is a binary float — 1.005 is 1.00499…, and `toFixed` isn't reliable half-up. It rounds only at the total, but our rule rounds each line and sums the rounded lines. It ignores currency. Fix: decimal strings with currency in; per line Decimal → FX to CAD with the stored rate → round half-up; total = sum of rounded lines; reject unexpected currencies. Tests: 1.005 → 1.01, 0.1 + 0.2 → 0.30, mixed CAD/USD, empty claim."

### 面试题 4：行为面试，改变技术决定 — 部分
换库理由讲得好（事务一致性、JOIN 报表、熟悉 SQL）。问题：说了"自动审批"（违背"AI 只提议"）；S/T 讲成产品背景且像在讲某家公司；"MongoDB 适合流水账"说反了；Result 太虚。修订版见 `star-bank.md` 故事 1。

## 5. 缺口清单

- 流程 E：每项检查拦什么、顺序的理由、测试在流程中的位置
- CI 的作用与分支保护
- 讲本项目时必须站在"从零设计"的立场，不要代入公司系统
- 回答"为什么选 X"：需求 → 具体能力 → 承认对方的优点 → 个人因素
- **面试答题要覆盖题目的每个子问题（两次漏答："怎么测试"、"怎么改"）——答题前先复述有几问**
- 永远不说"自动审批"：AI 起草和预检，人确认和审批
- API 层幂等对用户体验的意义

## 6. 行动项

| # | 行动 | 何时 |
|---|---|---|
| 1 | 写 CI（GitHub Actions 跑 `pnpm check`）——我写，教学模式 | Sprint 1 第一个任务 |
| 2 | ADR-0002：PostgreSQL 取代 MongoDB（托管、ORM/查询工具、测试数据库、Lambda 连接、checkpointer），同步改 CLAUDE.md / 计划 / domain-rules / 系统地图 | Sprint 2 之前 |
| 3 | 每次 Sprint Review 检查剩余 AWS 额度（R2） | 持续 |
| 4 | 把 BC/SK/MB PST 来源换成各省官网 | Sprint 1 写税率表时 |
