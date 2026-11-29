# System Map

A living map of ClaimPilot: every concept we learn is placed on a **layer** and a **flow**.
Status shows where the blind spots are. Update it after each task.

Status: ✅ can explain and build · 🟡 learning · ⬜ blind spot (not yet covered)

## 1. Big picture

```mermaid
flowchart LR
  subgraph Client
    WEB[React app]
  end
  subgraph Edge
    CF[CloudFront + S3 static]
    APIGW[API Gateway HTTP API]
  end
  subgraph Compute
    API[Lambda: Express API]
    WORKER[Lambda: receipt worker]
    AGENT[Agent runner: LangGraph]
  end
  subgraph Async
    S3R[(S3 receipts bucket)]
    SQS[SQS queue]
    DLQ[SQS DLQ]
  end
  subgraph Data
    MDB[(MongoDB Atlas)]
  end
  subgraph AI
    TX[Textract]
    BR[Bedrock]
  end
  subgraph Platform
    COG[Cognito]
    SSM[SSM / Secrets Manager]
    CW[CloudWatch logs, metrics, alarms]
  end

  WEB --> CF
  WEB -- JWT --> APIGW --> API
  WEB -- login --> COG
  API -- verify JWT --> COG
  API --> MDB
  WEB -- presigned PUT --> S3R
  S3R -- event --> SQS --> WORKER
  SQS -. after N failures .-> DLQ
  WORKER --> TX
  WORKER --> MDB
  API -- start run --> AGENT
  AGENT --> BR
  AGENT -- tools via domain API --> API
  AGENT -- checkpoints --> MDB
  API & WORKER & AGENT --> CW
  API & WORKER --> SSM
```

## 2. The six flows

Each flow is a path a request or change takes through the system. Most interview
questions are really "walk me through flow X, and what happens when step N fails?".

**A. Synchronous API request** (every button click)
Browser → API Gateway → Lambda (Express) → auth middleware (verify Cognito JWT, load role) → Zod validation → route handler → `packages/domain` (pure logic) → Mongoose → MongoDB → audit log → JSON response / unified error format

**B. Receipt upload & extraction** (async)
Browser asks API for presigned URL → browser PUTs file directly to S3 → S3 event → SQS → worker Lambda (idempotent by `sha256`) → Textract `AnalyzeExpense` → map fields → write `receiptDocuments` → failures retried, then DLQ → alarm

**C. Agent run** (async, human in the loop)
`POST /agent-runs` → run starts in background → LangGraph nodes (extract → timesheets → project match [LLM, Bedrock] → per diem → policy checks → assemble draft) → checkpoint to MongoDB → **interrupt** → user reviews/edits → resume → tool creates claim *draft* via domain API with the user's identity → browser polls run status

**D. Claim lifecycle & ledger**
DRAFT → submit → SUBMITTED → approve → **one transaction**: conditional update `{_id, status, version}` + insert `projectCostEntries` (idempotencyKey) + audit log → APPROVED → PAID; void → `REVERSAL` entries → reports aggregate the ledger

**E. Delivery (CI/CD)**
Local: edit → `pnpm lint / typecheck / test` → commit → push branch → PR → GitHub Actions runs the same checks → review → merge to `main` → Actions assumes AWS role via **OIDC** → `cdk deploy` → CloudFormation creates/updates resources → smoke test

**F. Operate (cross-cutting)**
Structured JSON logs → CloudWatch → metrics (business + technical) → alarms → you get notified; AWS Budgets guards cost; agent run traces record tool calls, tokens, cost

## 3. Concept inventory

| Layer | Concept | Flow | Sprint | Status |
|---|---|---|---|---|
| Client | React components, state, forms | A | 9 | ✅ |
| Client | Polling / streaming run status, low-confidence UI | C | 9 | ⬜ |
| Edge | CloudFront + S3 static hosting | A | 9 | ⬜ |
| Edge | API Gateway HTTP API | A | 5 | ⬜ |
| Compute | Express routing & middleware | A | 2 | ✅ |
| Compute | Lambda (handler, cold start, timeout, memory) | A B C | 5 | 🟡 console only |
| Compute | TypeScript strict, generics, narrowing | all | 1 | 🟡 |
| API design | Zod validation of untrusted input | A C | 2 | ⬜ |
| API design | Unified error format, 409 vs 422, pagination, idempotency keys | A | 2 | ⬜ |
| Domain | Decimal money, rounding points | A D | 1 | ⬜ |
| Domain | Tax by province & date, FX | A D | 1 | ⬜ |
| Domain | State machine | D | 1 | ⬜ |
| Data | SQL / PostgreSQL (replaces MongoDB — ADR-0002 pending) | A D | 2 | 🟡 self-reported, verify in S2 |
| Data | Optimistic locking (conditional update + version) | D | 2 | 🟡 concept passed S0 review quiz |
| Data | Transactions, idempotency (key granularity, DB unique constraints) | D | 4 | 🟡 concept passed S0 review quiz |
| Data | Append-only ledger, reversals | D | 4 | ⬜ |
| Security | Cognito, JWT verification | A | 3 | ⬜ |
| Security | RBAC, audit log | A D | 3 | ⬜ |
| Security | IAM roles & least privilege | B C E | 0, 5 | 🟡 |
| Security | Presigned URLs, private encrypted buckets | B | 5 | ⬜ |
| Security | Secrets in SSM / Secrets Manager | A B | 5 | ⬜ |
| Async | S3 events → SQS → Lambda | B | 6 | ⬜ |
| Async | Retries, visibility timeout, DLQ, idempotent consumer | B | 6 | ⬜ |
| AI | Textract AnalyzeExpense | B | 6 | ⬜ |
| AI | Bedrock, tool calling, structured output | C | 7 | ⬜ |
| AI | LangGraph state/nodes/edges, interrupt, checkpointer | C | 7, 8 | ⬜ |
| AI | Guardrails (agent only proposes) | C | 8 | ⬜ |
| AI | Evals, regression comparison | C F | 10 | ⬜ |
| Delivery | pnpm monorepo, TS/ESLint/Prettier/Vitest config | E | 0 | 🟡 reviewed; can explain choices |
| Delivery | Check order and what each check catches; enforcing checks (CI + branch protection) | E | 0, 1 | 🟡 CI runs on every PR; branch protection not available on private free repo |
| Delivery | Unit / integration / e2e tests | E | 1–9 | 🟡 |
| Delivery | AWS CDK, CloudFormation | E | 5 | ⬜ |
| Delivery | GitHub Actions, OIDC to AWS | E | 1, 5 | 🟡 Actions written in S1; OIDC in S5 |
| Operate | Structured logs, metrics, alarms, tracing | F | 10 | ⬜ |
| Operate | AWS Budgets, cost per claim | F | 0, 10 | 🟡 budget alert set; cost per claim in S10 |
| Operate | Load testing, "100× scale" design | all | 10 | ⬜ |
