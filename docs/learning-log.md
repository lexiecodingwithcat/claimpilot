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
