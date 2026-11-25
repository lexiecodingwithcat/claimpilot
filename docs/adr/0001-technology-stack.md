# ADR-0001: Technology stack

- Status: Accepted
- Date: 2026-11-25
- Deciders: project owner (reviewed with Claude Code)

## Context

ClaimPilot is a solo, part-time project (~6 months) that must:

- be deployed on AWS, demoable, and explainable line by line in interviews;
- teach AWS, IaC, async processing and AI agents along the way;
- cost close to nothing while idle (AWS Free plan until ~May 2027, USD 160 credits; see `docs/risks.md`);
- handle money correctly (decimals, transactions, append-only ledger).

The developer is fluent in JavaScript, Express, MongoDB/Mongoose and React, and new to TypeScript, AWS and agents.

## Decisions

### 1. Language and runtime: TypeScript (strict) on Node.js 24

- **Options**: Node 22, 24, 26 (all available as Lambda runtimes).
- **Decision**: Node 24.
- **Why**: Lambda blocks function updates for `nodejs22.x` on 2027-08-31, inside the job-search window; `nodejs24.x` is supported until 2028-07-01, which covers the project's life. Node 26 adds a year we don't need and carries more ecosystem-compatibility risk because it is newer.
- TypeScript is pinned to **6.x** because typescript-eslint does not support TypeScript 7 yet.

### 2. Repository: pnpm workspaces monorepo

- **Options**: polyrepo; monorepo with npm, Yarn or pnpm workspaces.
- **Decision**: monorepo with pnpm.
- **Why**: API, agent, worker and web share `packages/domain`; one repo keeps them in sync with one commit and one CI gate (`pnpm check`). pnpm links only declared dependencies, which prevents phantom dependencies — important when each Lambda is bundled separately. It is also fast and disk-efficient.
- **Cost**: one extra tool (via `corepack`); occasional tools that assume a flat `node_modules`.

### 3. Database: MongoDB Atlas

- **Options**: PostgreSQL (RDS / Aurora / a hosted service), DynamoDB, MongoDB Atlas.
- **Decision**: MongoDB Atlas (free cluster for development).
- **Why**:
  - Claims with embedded lines are document-shaped: a claim and its lines are read and written together.
  - Multi-document transactions (replica set) cover "approve + post ledger + audit" atomically; `Decimal128` stores money exactly.
  - The developer already knows MongoDB well, so learning time goes to AWS and agents instead.
  - The Atlas free tier has no hourly cost; managed relational databases on AWS bill per hour even when idle.
  - LangGraph has a MongoDB checkpointer, so agent state lives in the same database.
- **Trade-offs accepted**: no foreign keys or database-level schema by default (enforced with Zod + Mongoose, and JSON Schema validation on key collections); reporting uses the aggregation pipeline instead of SQL; Lambda must reuse the client connection across invocations.
- **Rejected**: DynamoDB — ad-hoc reporting is hard, single-table design is a steep extra learning curve, and transactions have item limits. PostgreSQL would be the strongest choice for the ledger and reporting; it was rejected mainly for idle cost and learning-time budget, and remains the answer to "what would you change at scale?".

### 4. Compute: AWS Lambda behind API Gateway (HTTP API)

- **Options**: Lambda, ECS Fargate (+ load balancer), EC2.
- **Decision**: Lambda. Express runs locally as a normal server and on Lambda through an adapter.
- **Why**: pay per request with no idle cost; no servers to patch; matches the async parts (S3 → SQS → Lambda).
- **Consequences**: cold starts; API Gateway's request timeout (about 30 s) means agent runs must be asynchronous (start → poll). A detailed Lambda vs ECS ADR is written in Sprint 5.

### 5. Testing and code quality: Vitest, ESLint (typescript-eslint), Prettier

- **Vitest over Jest**: native TypeScript and ESM without extra transforms; Jest-compatible API; same pipeline as Vite for the web app.
- **ESLint + Prettier over Biome**: Biome is faster but has no type-aware rules; `no-floating-promises` matters for Lambda handlers. ESLint checks correctness, Prettier formats.
- `tsc --noEmit` is the only type gate (esbuild and Vite strip types without checking), so it runs in `pnpm check` and in CI.

### 6. Agent: LangGraph.js on Amazon Bedrock

- **Options**: hand-written tool-calling loop; LangGraph.js; Bedrock Agents (managed).
- **Decision**: hand-write a loop first to learn the mechanics (Sprint 7), then use LangGraph.js for the product agent.
- **Why**: LangGraph gives an explicit graph, `interrupt` for human review and a durable checkpointer — exactly the "agent proposes, human confirms" flow. Bedrock keeps model calls inside AWS (IAM, no extra API keys). Managed Bedrock Agents hide the mechanics the project is meant to demonstrate.
- No other LangChain components without a new ADR.

### 7. Infrastructure and delivery: AWS CDK (TypeScript), GitHub Actions with OIDC

- **Options**: CDK, Terraform, SAM / Serverless Framework.
- **Decision**: CDK in TypeScript.
- **Why**: same language as the app; high-level constructs (`bucket.grantRead(fn)`) produce least-privilege IAM; widely used with AWS. GitHub Actions assumes an AWS role via OIDC, so no long-lived keys exist anywhere.
- **Trade-off**: AWS-only (Terraform is multi-cloud); CloudFormation limits and slower deploys.

## Consequences

- One language (TypeScript) across API, agent, worker, web and infrastructure.
- Near-zero idle cost; costs appear with Textract, Bedrock and load tests (tracked in `docs/risks.md`).
- Node 24 must be upgraded before 2028-07-01; TypeScript 7 adoption waits for typescript-eslint.
- MongoDB choices (embedded lines, aggregation reporting) are revisited in the Sprint 10 "100× scale" design note.
