# STAR Bank

Stories for behavioral and design interviews. Every sentence must be true; fill in real numbers as they become available.

---

### 1. Changing the database before writing persistence code (MongoDB → PostgreSQL)
*Sprint 0 · status: **draft — complete after ADR-0002 is written***

- **Situation**: Early in ClaimPilot (expense + project-cost platform, solo, part-time), the plan had defaulted to MongoDB and ADR-0001 recorded it without a real comparison of options.
- **Task**: In the sprint review I couldn't defend the choice with data-driven reasons. The core is a financial ledger, so the decision had to be right before any data-layer code existed.
- **Action**:
  - Listed what the data needs: approval updates 3–4 tables atomically; the ledger is append-only and must never post twice, enforced by the database (unique constraints, INSERT/SELECT-only role, trigger) rather than only by app code; reports are joins and group-bys; exact `numeric` money.
  - Acknowledged MongoDB's strength (claims with embedded lines are document-shaped) and chose integrity.
  - Considered personal fit: stronger in SQL, so learning time goes to AWS and the agent.
  - Wrote ADR-0002 superseding ADR-0001 instead of editing it; updated plan and domain rules.
- **Result**: Switched with zero migration cost (no persistence code yet). Process change: every key decision now lists options and trade-offs before it is accepted.
- **Likely follow-ups**: What would make you pick MongoDB? How do you connect Lambda to Postgres? How do you enforce append-only? What did ADR-0002 compare for hosting?

---

### 2. Designing approvals that can't double-post or approve stale data
*Sprint 0 (design) · status: **design only — add test numbers after Sprints 2 and 4***

- **Situation**: Approving a claim changes its status, records the decision, posts ledger entries and writes an audit log. Double clicks, client retries, and two approvers acting at once are normal.
- **Task**: Guarantee a claim is approved at most once, never posted twice, never approved after someone changed it, and give a retrying user the right answer.
- **Action**:
  - Separated two problems: **duplicates** (same action repeated) vs **concurrency conflicts** (different actions interleaving).
  - Conflicts: conditional update on `status` + `version` (optimistic locking); the browser sends the version it displayed, so a stale approval gets 409.
  - Duplicates: a partial unique index — at most one APPROVED decision per claim — which is idempotency keyed by claim id; plus a deterministic ledger idempotency key (`claim:{id}:line:{n}:POSTING`) covering every other write path (labor postings, future outbox, scripts). Explained why a random UUID would defeat it.
  - API-level `Idempotency-Key` so a retried request returns the first success instead of a confusing 409.
- **Result**: Four scenarios (double click, two approvers, approve vs reject, stale version) each mapped to the mechanism that stops it — they become integration tests. *(Add: number of tests, results.)*
- **Likely follow-ups**: Optimistic vs pessimistic locking? Why keep the ledger key if the decision index already prevents double approval? How would this change with an outbox?

---

## Resume bullets (drafts)

- Designed an append-only project-cost ledger for an AI-assisted expense platform (TypeScript, PostgreSQL, AWS Lambda), using optimistic locking, partial unique indexes and deterministic idempotency keys so approvals can never double-post or apply to stale data. *(Add after Sprint 4: number of concurrency tests, coverage.)*
