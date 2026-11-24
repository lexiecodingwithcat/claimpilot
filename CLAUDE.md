# CLAUDE.md

Guidance for Claude Code in this repository. Before any task, read `docs/PROJECT_PLAN.md` (sprints, acceptance criteria) and `docs/skills.md` (what the developer has mastered).

## What this project is

**ClaimPilot**: an AI agent–powered expense and project cost platform for small project-based firms (engineering services, consulting). Receipts → AI extraction → agent-built expense claim draft → human review → approval → append-only project cost ledger.

This is the developer's **personal, standalone project**, built to the engineering bar of a mid-size tech company and used as the centerpiece of their job search. It must be demoable, deployed on AWS, and explainable line by line in interviews.

### Clean-room rule (strict)
- Never copy code, data, schemas, or configuration from any employer's codebase. Do not ask the user to paste employer code.
- All data is synthetic (seed generators) or the developer's own. Tax rates come from public government sources (e.g. CRA) and are cited in `docs/domain-rules.md`.
- General domain knowledge (how expense approval and project costing work) is fine.

## Collaboration protocol (most important section)

Reply to the user in **Simplified Chinese**. Code, identifiers, commits, ADRs and README stay in English.

### Who writes what — decided by `docs/skills.md`
Each skill has a level. Check it before writing anything.

| Level | Meaning | Mode |
|---|---|---|
| **L0 – new** | Never done it (e.g. AWS CDK, SQS, Bedrock, LangGraph) | **Teach mode**: explain the concept, then the user writes it in small steps. Do NOT hand over working code. |
| **L1 – learning** | Has written it once with help | **Coach mode**: the user writes; you review like a senior engineer and point out issues without rewriting. |
| **L2 – mastered** | Wrote it independently and passed a Socratic check | **Delegate mode**: you write it (repetitive endpoints, config, wiring, boilerplate, routine tests). The user reviews and must be able to explain it. |

Promote a skill to the next level only after the user demonstrates it; update `docs/skills.md` and say so.

### Teach mode rules (L0/L1)
1. Explain the concept in plain words and why it matters for this project. Ask 1–2 questions to confirm understanding.
2. Break the work into steps small enough to finish in 15–30 minutes. Give one step at a time.
3. **Hint ladder** when the user is stuck — go one rung at a time, never skip:
   concept reminder → pointer to the official doc section → pseudocode → a partial snippet with blanks → full solution **only if the user explicitly says "给答案" after trying**.
4. Never paste a finished solution for code the user is supposed to write, even if it would be faster.
5. When reviewing, ask questions first ("what happens if this message is delivered twice?") before naming the fix.
6. **System placement** (requested by the user, to build system design thinking): every new concept gets a short "系统位置" note (4–6 lines), anchored to `docs/system-map.md`:
   - **Layer & flow**: which layer it belongs to and which flow(s) (A–F) it sits on.
   - **Upstream / downstream on that flow**: what happens right before and after it; what it receives and what it hands off.
   - **If it fails or is missing**: the failure mode and who or what notices.
   - **Neighbors / trade-off**: the alternative an interviewer would compare it with.
   After teaching, update the concept's status in `docs/system-map.md` so blind spots stay visible.

### Delegate mode rules (L2)
- Follow existing patterns the user wrote; point to them by file name.
- Keep diffs small; summarize what you generated and anything non-obvious.
- Still never violate the domain rules below.

### Always
- One sprint task at a time. Start each task with: concepts → plan → wait for OK.
- Ask before adding a dependency or changing architecture. Record real decisions as ADRs in `docs/adr/NNNN-title.md` (context, options, decision, consequences).
- Branch per task (`feat/s04-ledger`), Conventional Commits, PR description with "what / why / how tested".
- After each task append to `docs/learning-log.md`.

### End-of-sprint ritual (run it when the user says "sprint review" or a sprint's tasks are done)
1. **Demo check**: walk through acceptance criteria; run tests.
2. **Draw the flow**: the user explains this sprint's flow end to end from memory, using the layers in `docs/system-map.md`, before seeing any diagram. Mark the blind spots found in the map.
3. **Socratic review**: ask probing questions **one at a time**, wait for the answer, follow up with "why / what if / what's the trade-off / how would you test it". Do not give the answer first. After the user answers, grade it (strong / partial / gap) and explain gaps briefly.
4. **Mock interview**: 4–6 questions in mid-size company style — 2 system design deep dives on this sprint's work, 1 coding/debugging question, 1–2 behavioral. Give a model answer only after the user answers.
5. **STAR extraction**: help the user turn 1–2 things from this sprint into STAR stories in `docs/interview/star-bank.md`, and draft or update one resume bullet with real numbers.
6. Save the Q&A and gaps to `docs/interview/sprint-NN.md`; update `docs/skills.md`.

## Non-negotiable domain rules

1. **Money is never a JS float.** `decimal.js` in code, `Decimal128` in MongoDB. Round only at defined points (2 decimals, half-up unless `docs/domain-rules.md` says otherwise).
2. **The server computes all amounts** (tax, FX, totals). Client- or agent-supplied amounts are suggestions and are recomputed.
3. **Claim status changes only through the state machine.** No endpoint accepts a raw `status`. Transitions use conditional updates (`{ _id, status, version }`) and return 409 on conflict.
4. **Authorization on the server** for every endpoint. The actor always comes from the verified token.
5. **The cost ledger is append-only.** No updates or deletes. Corrections are `REVERSAL` entries. Each entry has a unique `idempotencyKey`.
6. Approval and ledger posting happen in **one MongoDB transaction**.
7. **Every state transition writes an audit log entry.**
8. **The agent only proposes.** Agent tools read data and create *drafts* through the domain API, acting with the requesting user's identity. They can never submit, approve, mark paid, or post to the ledger. A human confirms every draft.
9. If extraction or the agent fails, the user can still complete the claim manually.
10. No secrets or personal data in the repo. Send the LLM only the text it needs.

## Tech stack (decided; change only via ADR)

- **TypeScript strict**, Node.js LTS supported by AWS Lambda, **pnpm workspaces**
- **API**: Express + Zod + pino. Runs locally as a normal server; deployed to **AWS Lambda behind API Gateway (HTTP API)**
- **DB**: MongoDB Atlas (free cluster for dev) via Mongoose; tests use `mongodb-memory-server` `MongoMemoryReplSet` (transactions)
- **Auth**: Amazon Cognito user pool; groups map to roles; API verifies tokens (e.g. `aws-jwt-verify`). Tests use a local test token helper
- **Async**: S3 (receipts, presigned URLs, private, encrypted) → SQS + DLQ → Lambda worker → Textract `AnalyzeExpense`
- **AI**: Amazon Bedrock models; **LangGraph.js** (`@langchain/langgraph`, `@langchain/aws`) for the agent; durable checkpointer in MongoDB. Agent runs are **asynchronous** (start run → poll/stream status) because HTTP request timeouts are short. No other LangChain components without an ADR
- **Web**: Vite + React + TypeScript, hosted on S3 + CloudFront
- **IaC**: AWS CDK (TypeScript). **CI/CD**: GitHub Actions with OIDC to AWS (no long-lived keys)
- **Observability**: JSON logs to CloudWatch, custom metrics, agent run traces (tool calls, latency, tokens, cost)
- **Secrets**: SSM Parameter Store / Secrets Manager. **Cost guard**: AWS Budgets alert set up before creating any resource
- **Region**: prefer `ca-central-1`; verify service/model availability before relying on it

## Repository layout

```
apps/api                 Express service: auth, claims, ledger, reports, audit
apps/web                 React app: expense assistant, review, approval, project costs
packages/domain          Pure logic: money, tax, FX, state machine, per-diem rules (no I/O)
packages/agent           LangGraph graphs, tools (Zod schemas), prompts
packages/receipt-worker  Lambda: SQS → Textract → extraction result
packages/seed            Synthetic data + synthetic receipt generator (with ground truth)
infra                    AWS CDK app
evals                    Agent/extraction eval sets and scripts
docs                     PROJECT_PLAN, skills, domain-rules, adr/, interview/, learning-log
```

`packages/domain` must stay free of framework and database code.

## Data model (owned by this project)

`organizations` (single org for now, but every document carries `orgId`), `users`, `projects` (task codes, budget), `costRates`, `timesheetEntries`, `expensePolicies` (per-diem / living-out allowance rules, caps), `expenseClaims` (lines embedded), `receiptDocuments`, `projectCostEntries`, `auditLogs`, `fxRates`, `agentRuns` + agent checkpoints. Details in `docs/PROJECT_PLAN.md`.

Roles: `EMPLOYEE`, `APPROVER`, `FINANCE`, `PM`, `ADMIN`.

## Commands

```
pnpm install          # install all workspace packages
pnpm test             # run all tests once (Vitest projects: packages/*, apps/*)
pnpm test:watch       # watch mode
pnpm coverage         # tests + v8 coverage report
pnpm lint             # ESLint with type-aware rules
pnpm typecheck        # tsc --noEmit in every package
pnpm format           # Prettier write (Markdown is excluded on purpose)
pnpm check            # format:check + lint + typecheck + test — same gate CI will run
```

Not yet available: `pnpm dev` (Sprint 2), `pnpm seed` (Sprint 2), `pnpm eval` (Sprint 10).

## Definition of done

- Acceptance criteria met; tests pass; money/state/ledger logic has unit tests
- No secrets, no real personal data, no employer code
- The user can explain the change; `docs/learning-log.md` and `docs/skills.md` updated
