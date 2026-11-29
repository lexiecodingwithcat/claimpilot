# Learning Log

Append one entry per task: what was done, what I learned, open questions.

## 2026-11-24 — S00 task 1: skills calibration

- **Done**: 10-question baseline quiz (TypeScript, testing, AWS basics); calibrated `docs/skills.md`.
- **Learned**:
  - `any` disables type checking; `unknown` forces narrowing before use. Zod is how we narrow untrusted input (request bodies, Textract output, LLM JSON).
  - Discriminated unions: check the shared tag (`if (!r.ok)`) and TypeScript narrows the type.
  - Generics carry the input type to the output: `first<T>(arr: T[]): T | undefined`.
  - Money in tests is compared as strings (`"0.30"`), not floats.
  - "Concurrent approval" is an integration test because the conflict is resolved by the database's conditional update.
  - Least privilege in IAM: narrow both `Action` and `Resource`.
- **Process change**: every new concept is placed on `docs/system-map.md` (layer, flow, upstream/downstream, failure mode, trade-off) — CLAUDE.md teach rule 6. Sprint review adds a "draw the flow from memory" step.
- **Open questions / gaps**: generics, type narrowing patterns, writing tests from scratch, IAM policy structure.

## 2026-11-24 — S00 task 2: monorepo scaffold

- **Done** (AI-written, for review): pnpm workspace, `tsconfig.base.json` (strict + `noUncheckedIndexedAccess`), ESLint flat config with type-aware rules, Prettier, Vitest projects, `packages/domain` with a placeholder test. `pnpm check` passes.
- **Decisions to explain**:
  - TypeScript pinned to 6.x: typescript-eslint does not support TS 7 yet. Revisit when it does.
  - `moduleResolution: "Bundler"`: Lambdas will be bundled by esbuild and the web app by Vite, so imports need no `.js` extensions.
  - Workspace packages export `./src/index.ts` directly (no build step between packages).
  - Markdown is excluded from Prettier to keep hand-written docs untouched.
- **Verified**: `no-floating-promises` flags an un-awaited call; `noUncheckedIndexedAccess` makes `arr[0]` `T | undefined`.
- **Review Q&A**:
  - Who emits JS if tsc has `noEmit`? esbuild (Lambda), Vite (web), Vitest (tests). They strip types without checking them, so `pnpm typecheck` is the only real type gate — it must run in CI.
  - Phantom dependency: importing a package you never declared because a dependency happened to install it; breaks when that dependency upgrades or drops it, often first seen in CI or a fresh install. pnpm prevents it by linking only declared deps.
- **Decision**: Node 24 (Lambda `nodejs24.x` blocks updates on 2028-07-01; Node 22 blocks on 2027-08-31, inside the job-search window; Node 26 is newer with more compatibility risk and no extra value for this project). To be recorded in ADR-0001.

## 2026-11-25 — S00 task 3: AWS account safety & cost guard

- **Done** (by me, in the console): monthly budget alert (USD 30); MFA enabled on my IAM user; confirmed the IAM user has no access keys.
- **Learned**:
  - root vs IAM user vs IAM role; roles have no password, whoever assumes them gets temporary credentials (Lambda, GitHub Actions via OIDC in S5).
  - Long-lived access keys are the most common leak; this repo must never hold one.
  - Budgets only alert — they never stop resources. Hourly-billed resources keep costing while idle.
  - Lambda runtime lifecycle: deprecation (no more patches) → block create → block update (deploys fail).
- **Account plan**: AWS Free plan, ends around May 2027, USD 160 credits left. Tracked as R1–R3 in `docs/risks.md`.
- **Deferred until Paid plan upgrade**: IAM billing access, Cost Anomaly Detection.

## 2026-11-25 — S00 task 4: product brief

- **Done**: `docs/product-brief.md` — I drafted sections 1–6; Claude fixed grammar and completed the rest from our discussion; I review it.
- **Learned**:
  - Goal vs metric: a metric needs exact start/end points and an aggregate (median), otherwise it can't be measured.
  - Non-goals manage expectations and show judgment; "not in v1" is not "never".
  - Segregation of duties (maker-checker): approver ≠ claimant **and** approver ≠ preparer. Test a rule by imagining the person who could get around it.
  - Cost is recognized at approval, not at payment, so PMs see it immediately.

## 2026-11-25 — S00 tasks 5–6: domain rules and ADR-0001

- **Done** (Claude drafted, I review): `docs/domain-rules.md` (money, tax, FX, per diem, checks, state machine, ledger) and `docs/adr/0001-technology-stack.md`.
- **Key rules to be able to explain**:
  - Receipt taxes are checked, not overwritten: expected tax is computed and a difference > 0.02 is a warning.
  - GST/HST is recoverable (excluded from project cost); PST/QST is part of cost.
  - FX rate and its date are snapshotted on each line; rates never change history.
  - Ledger period uses the organization's time zone; idempotency keys make approval retries safe.
- **Decisions after review**: rejected claims are sent back and reopened (industry pattern) with a required reason code; reason codes measure AI quality. Voiding a paid claim only for "should not have been paid"; wrong-project fixes need a cost reallocation entry (v2), never void + re-create (double payment).
- **Open**: replace the secondary PST source with provincial pages; decide 409 vs 422 error codes in Sprint 2.

## 2026-11-29 — S01 task 1: CI (GitHub Actions)

- **Done** (I wrote it, teach mode): `.github/workflows/ci.yml` runs `pnpm check` on every PR and on pushes to `main`. First runs green in ~23 s end to end.
- **Learned**:
  - A workflow is `on` (when) → `jobs` (which machine) → `steps` (`uses:` an action or `run:` a command). The runner starts empty: checkout → pnpm → Node → install → check.
  - Writing `types:` under `pull_request` **replaces** the defaults (opened, synchronize, reopened) instead of adding to them.
  - Filter `push` to `main` to avoid running twice per push on a PR branch.
  - `permissions: contents: read` — least privilege for `GITHUB_TOKEN`; unlisted permissions become `none`.
  - `timeout-minutes` is a cost guard.
  - Single source of truth for versions: `.nvmrc` and `packageManager`, never hard-coded in YAML.
  - Install pnpm before `setup-node` because its pnpm cache needs the `pnpm` binary.
  - `--frozen-lockfile`: fail instead of silently updating the lockfile, so CI tests exactly what was committed.
- **Skipped**: the deliberate red run (5c) and the cache timing comparison (5b).
- **Open**: branch protection needs GitHub Pro or a public repo — until then, "never merge red" is a manual rule.
