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
- **Process change**: teach mode now adds a short upstream / downstream / neighbors note to each new concept (CLAUDE.md, teach rule 6).
- **Open questions / gaps**: generics, type narrowing patterns, writing tests from scratch, IAM policy structure.
