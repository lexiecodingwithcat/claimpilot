# Product Brief: ClaimPilot

> Status: draft · Owner: Lexie Cui · Last updated: 2026-11-25
> All company and people details are generic or synthetic.

## 1. Problem

In small project-based firms (engineering services, consulting), expense claims are entered by hand from paper or photographed receipts. Each receipt takes **2–3 minutes** to enter, so a claim with 10 receipts plus several days of living-out allowance (LOA) takes 25–35 minutes, and errors increase as the number of receipts grows. Employees often claim expenses days or weeks after a trip, so receipts arrive in batches, LOA days must be reconstructed from memory, and the same receipt is sometimes claimed twice. Approvers then spend their time catching typos and duplicates instead of judging whether an expense is reasonable, and project managers see project costs late.

## 2. Users and roles

| Role | Does what | Cares most about |
|---|---|---|
| **Office admin (preparer)** — primary v1 user | Collects receipts from employees, prepares and submits claims on their behalf | Entering claims quickly and correctly |
| Employee (claimant) | Hands in receipts and trip details; is reimbursed | Getting paid correctly and on time |
| Approver | Reviews claims; approves or rejects them | Whether each expense is accurate and within policy |
| Finance | Marks approved claims as paid; owns the cost ledger | Correct amounts and a clean audit trail |
| PM | Tracks project cost against budget and profit | Seeing project costs early and accurately |
| Admin (system) | Manages users, roles and expense policies | Correct configuration and access control |

**Segregation of duties**: a claim records both the claimant and the preparer. The approver must be neither of them.

## 3. Current workflow (as-is)

1. The employee hands in receipts after the trip, often days later.
2. Someone (the employee or an office admin) enters each expense line by hand and uploads the receipt images. **Slow and error-prone**: 2–3 minutes per receipt; LOA days and dates are entered one by one.
3. The approver opens each line, downloads the receipt and checks that the expense is claimable, not already claimed, and matches the receipt. **Most rejections are typos.**
4. The approver approves or sends the claim back for correction.
5. Finance pays the claim in the next pay cycle and marks it as paid.
6. The PM sees the cost in project reports only later, often after the pay cycle.

## 4. Proposed workflow (to-be, v1)

1. The office admin uploads a batch of receipts for an employee, with an optional note (e.g. "Dec 3–5, site visit for project X").
2. AI extracts each receipt (vendor, date, amount, tax) and looks up the employee's timesheets for those dates.
3. The agent matches each line to a project and task code, generates per-diem / LOA lines from policy, and runs checks (duplicates, policy caps, mismatches between receipt and timesheet).
4. The admin reviews a **draft** claim in which every line shows its source, the reason for the suggestion and a confidence score; low-confidence fields are highlighted. The admin edits and confirms.
5. The claim is submitted. The approver sees the claim together with the pre-check results and approves or rejects it. **AI never approves.**
6. On approval, the cost is posted to the project cost ledger immediately, so the PM sees it within seconds instead of after the pay cycle.
7. Finance pays outside the system and marks the claim as paid.

If extraction or the agent fails, the admin can still complete the claim manually.

## 5. Goals (v1)

1. **Faster entry**: cut the admin's hands-on time per claim from 25–35 minutes to a few minutes of review.
2. **Fewer errors reaching the approver**: catch duplicates, policy violations and data-entry mismatches before approval.
3. **Earlier cost visibility**: project cost is visible at approval time, not after payment.
4. **Safe AI**: AI only proposes; every claim is confirmed and approved by humans, and every change is auditable.

## 6. Non-goals (v1)

- **No real payments or bank integration** — `PAID` is a status set manually by Finance.
- **No accounting system / ERP integration** — the project cost ledger is the system of record for this demo.
- **No native mobile app** — the web app only needs to work in a mobile browser.
- **No employee self-service chat** — planned for v2. The data model already separates claimant and preparer, so v2 only changes permissions.
- **No multi-company administration UI** — every document carries `orgId`, but only one company is run.

## 7. Success metrics

Baselines are assumptions until measured. AI-side numbers are measured in Sprint 10 on synthetic claims with ground truth.

| Metric | Definition | Baseline (assumption) | Target | How measured |
|---|---|---|---|---|
| Hands-on time per claim | Median time from "batch uploaded" to "claim submitted", for a claim with 10 receipts + 3 LOA days | 25–35 min manual | ≤ 5 min | Timed demo runs on synthetic claims |
| Field accuracy | Share of extracted fields (vendor, date, amount, tax) equal to ground truth | n/a | ≥ 95% on amount and date | Extraction eval set |
| Draft acceptance | Share of AI-drafted lines confirmed without edits | n/a | ≥ 80% | Agent eval set |
| Project match accuracy | Share of lines matched to the correct project and task code | n/a | ≥ 90% | Agent eval set |
| Pre-check catch rate | Share of seeded errors (duplicates, over cap, receipt/timesheet mismatch) flagged before approval | 0% (no automated checks) | ≥ 90% | Synthetic claims with injected errors |
| Send-back rate by reason | Share of submitted claims sent back by the approver, split by reason code (typo, wrong project, missing receipt, policy, personal, other) | Typos are the main reason today (assumption) | Typo send-backs near 0; tracked per reason | Reason codes on reject + demo runs |
| Cost visibility lag | Time from approval to cost appearing in the project report | Weeks (after pay cycle) | < 1 min | Integration test + demo |
| AI cost per claim | Bedrock + Textract cost per claim | n/a | Tracked and reported | Agent run traces |

## 8. Scope of v1

**In scope** (needed for the end-to-end demo):
- Batch receipt upload and asynchronous extraction
- Expense assistant agent: timesheet lookup, project matching, per-diem / LOA lines, duplicate and policy checks, draft with reasons and confidence
- Human review: edit and confirm the draft; manual entry as a fallback
- Claim workflow `DRAFT → SUBMITTED → APPROVED | REJECTED → PAID` (+ `VOIDED`) with segregation of duties and an audit log
- Ledger posting at approval and reversal on void; labor cost posting
- Project cost and profit report

**Out of scope**: see Non-goals.

## 9. Risks and open questions

**Risks**
- Users may not trust AI drafts → show the source, reason and confidence for every line, and keep manual entry available.
- Poor receipt photos lower extraction accuracy → highlight low-confidence fields for review.
- LLM cost and latency grow with batch size → track cost per claim; use the LLM only for project matching.
- Receipts contain personal data → private encrypted storage; send the LLM only the fields it needs.
- AWS Free plan limits and end date → see `docs/risks.md`.

**Open questions**
- **Vehicle conflict check** (the same vehicle claimed by two people on the same day): needs a vehicle identifier on fuel and mileage lines. v1 or v2? Default: v2, unless time allows.
- Can a small firm always find a second approver when the office admin is also an approver? If not, should segregation of duties be configurable per organization (with an audit entry)?

## 10. Assumptions

- A firm of about 50 employees, roughly half of whom travel to project sites.
- A typical claim has about 10 receipts and 3–5 LOA days.
- Claims are mostly in CAD, with occasional USD receipts.
- The approver is a manager or PM; Finance pays in a regular pay cycle.
- Timesheets are entered before or with the expense claim, so they can be used to check claim dates.
