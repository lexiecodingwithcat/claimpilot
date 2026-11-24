# ClaimPilot

AI agent–powered expense and project cost platform for small project-based firms.
Receipts → AI extraction → agent-built claim draft → human review → approval → append-only project cost ledger.

Personal, clean-room project. All data is synthetic.

- Plan: [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md)
- Skills matrix: [docs/skills.md](docs/skills.md)
- Guidance for Claude Code: [CLAUDE.md](CLAUDE.md)

## Getting started

Requires Node 24 (see `.nvmrc`) and pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm check   # format, lint, typecheck, test
```

## Repository layout

| Path | Purpose |
|---|---|
| `packages/domain` | Pure business logic (money, tax, FX, state machine). No I/O. |
| `docs/` | Plan, skills matrix, system map, ADRs, learning log |

More packages (`apps/api`, `apps/web`, `packages/agent`, …) are added sprint by sprint.
