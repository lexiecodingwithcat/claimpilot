# Domain Rules

> Status: draft (Sprint 0) · Last updated: 2026-11-25
> The business rules that `packages/domain` implements. Code must match this file; change this file first.
> Tax rates are cited from public sources (section 9). Policy amounts are **synthetic** — invented for this project, not taken from any employer.

## 1. Money

| Rule | Detail |
|---|---|
| M1 | Money is never a JS `number`. Use `decimal.js` in code, `Decimal128` in MongoDB, and decimal strings in the API (`"12.30"`). |
| M2 | Every amount carries an ISO 4217 currency code. v1 supports `CAD` and `USD`. |
| M3 | Rounding: **2 decimals, half-up** (`Decimal.ROUND_HALF_UP`). |
| M4 | Round **only** at these points: (a) each expected tax component, (b) each line's CAD amount after FX conversion, (c) each line's project cost. Nothing else is rounded. |
| M5 | Totals are the **sum of already-rounded line amounts**. Totals are never re-rounded or recomputed from unrounded values. |
| M6 | The server computes all derived amounts (tax checks, FX, CAD amounts, totals, cost). Amounts from the client or the agent are suggestions and are recomputed. |

## 2. Receipt line amounts

Each expense line stores what the receipt says, in the original currency:

- `subtotal` — pre-tax amount
- `taxes[]` — zero or more components `{ type: GST | HST | PST | QST, amount }`
- `tip` — optional, not taxed
- `total` — amount paid

| Rule | Detail |
|---|---|
| R1 | `total` must equal `subtotal + sum(taxes) + tip` exactly. Otherwise the line gets the error `TOTAL_MISMATCH` and the claim cannot be submitted. |
| R2 | The receipt is the source of truth for **what was paid**. The server does not overwrite receipt taxes; it **checks** them (section 3). |
| R3 | The expense date is a calendar date (`YYYY-MM-DD`) with no time zone. Timestamps (created, approved, …) are stored in UTC. |

## 3. Sales tax (Canada)

### 3.1 Which rate applies

| Rule | Detail |
|---|---|
| T1 | The tax zone is the province or territory **where the purchase happened** (vendor address on the receipt). If it is unknown, fall back to the project's province and flag `TAX_ZONE_ASSUMED`. |
| T2 | The applicable rate is the one in effect on the **expense date** (rates are effective-dated). |
| T3 | Expected tax per component = `round(subtotal × rate)`. If a receipt component differs from the expected value by more than **0.02**, flag `TAX_MISMATCH` (warning for the reviewer, not a hard error). |
| T4 | Tax rules apply only to `CAD` receipts. Foreign receipts carry no Canadian tax components; any foreign tax is part of `subtotal`. |
| T5 | Known exception: the federal **GST/HST break (2024-12-14 to 2025-02-15)** made restaurant meals and some other items zero-rated. Meal receipts dated in that window with no GST/HST must not be flagged. |

### 3.2 Rate table (effective-dated)

Rates before 2024-01-01 are out of scope. `effectiveFrom` = 2024-01-01 means "in effect at least since then".

| Zone | Components | Rate | Effective from | Effective to | Source |
|---|---|---|---|---|---|
| AB, NT, NU, YT | GST | 5% | 2024-01-01 | — | [CRA-1] |
| BC | GST + PST | 5% + 7% | 2024-01-01 | — | [CRA-1], [PROV-1] |
| SK | GST + PST | 5% + 6% | 2024-01-01 | — | [CRA-1], [PROV-1] |
| MB | GST + PST (RST) | 5% + 7% | 2024-01-01 | — | [CRA-1], [PROV-1] |
| QC | GST + QST | 5% + 9.975% | 2024-01-01 | — | [CRA-1], [RQ-1] |
| ON | HST | 13% | 2024-01-01 | — | [CRA-1] |
| NB, NL, PE | HST | 15% | 2024-01-01 | — | [CRA-1] |
| NS | HST | 15% | 2024-01-01 | 2025-03-31 | [CRA-1], [CRA-2] |
| NS | HST | 14% | 2025-04-01 | — | [CRA-1], [CRA-2] |

The table lives in code as data (`packages/domain`), not as `if` statements, so a rate change is a data change plus a test.

### 3.3 Recoverable tax (what counts as project cost)

v1 assumption: the company is registered for GST/HST and claims input tax credits (ITCs). It is not registered for QST.

| Rule | Detail |
|---|---|
| T6 | GST and HST are **recoverable**: excluded from project cost. |
| T7 | PST and QST are **not recoverable**: included in project cost. |
| T8 | Simplification: v1 treats GST/HST on all categories as fully recoverable. The 50% limit on ITCs for meals and entertainment is a v2 rule. |

## 4. Foreign exchange

| Rule | Detail |
|---|---|
| F1 | Source: **Bank of Canada daily exchange rate** (Valet series `FXUSDCAD`) [BOC-1]. |
| F2 | Use the rate for the expense date. If none was published (weekend, holiday), use the most recent earlier business day. |
| F3 | The rate and its date are **stored on the line** (`fxRate`, `fxRateDate`). Later rate updates never change existing lines. |
| F4 | `cadTotal = round(total × fxRate)`. CAD lines use `fxRate = 1`. |
| F5 | Rates are fetched once a day and stored in `fxRates`; the API never calls the Bank of Canada during a request. |
| F6 | Out of scope v1: currencies other than USD, and using the card statement's actual rate. |

## 5. Project cost of an expense line

```
CAD line:      cost = subtotal + PST/QST + tip                     (GST/HST excluded, T6–T7)
Foreign line:  cost = round(total × fxRate)                        (no Canadian tax to recover)
```

Each line's cost is rounded once (M4c). The claim's project cost is the sum of line costs.

## 6. Per diem and living-out allowance (LOA)

Policies live in `expensePolicies`, are effective-dated and per organization. Values below are the **synthetic seed policy**.

| Item | Amount (CAD) | Per |
|---|---|---|
| LOA | 60.00 | eligible day |
| Meal per diem | 80.00 | eligible day |
| Incidentals | 15.00 | eligible day |

| Rule | Detail |
|---|---|
| P1 | An **eligible day** is a date on which the employee has a timesheet entry on a project marked `isRemote`. |
| P2 | Per-diem and LOA lines are generated by the system (`source: PER_DIEM_AUTO`) from timesheets and policy; humans can remove them but not change their amounts. |
| P3 | One LOA, one meal per diem and one incidentals line at most per employee per day, across all non-voided claims. |
| P4 | If a meal receipt is claimed on a day that also has a meal per diem, flag `PER_DIEM_AND_MEAL_RECEIPT` for the reviewer. |
| P5 | Policy amounts are taken from the policy version in effect on the eligible day. |

## 7. Checks before approval

Errors block submission. Warnings are shown to the reviewer and the approver.

| Code | Level | Rule |
|---|---|---|
| `DUPLICATE_RECEIPT_FILE` | error | The same receipt file (`sha256`) is already on a non-voided claim. |
| `TOTAL_MISMATCH` | error | R1 failed. |
| `MISSING_PROJECT` | error | Line has no project or task code. |
| `POSSIBLE_DUPLICATE` | warning | Same claimant, same date, same normalized vendor and same total as another non-voided line. |
| `NO_TIMESHEET` | warning | Expense date has no timesheet entry for the claimant on the line's project. |
| `TAX_MISMATCH` | warning | T3. |
| `TAX_ZONE_ASSUMED` | warning | T1 fallback used. |
| `OVER_CAP` | warning | Meal receipt > 75.00 CAD or lodging > 250.00 CAD per night (synthetic caps). |
| `PER_DIEM_AND_MEAL_RECEIPT` | warning | P4. |
| `LOW_CONFIDENCE` | warning | An AI-extracted field has confidence below the configured threshold. |

Out of scope v1 (open question in the product brief): vehicle conflict check.

## 8. Claim state machine

```
DRAFT ──submit──▶ SUBMITTED ──approve──▶ APPROVED ──markPaid──▶ PAID
  │                  │                      │                    │
  │cancel            └──reject──▶ REJECTED  └────void──┐   void──┘
  ▼                                  │                ▼
VOIDED                     reopen ──┘ (→ DRAFT)     VOIDED
```

| Transition | From → To | Who | Guards | Side effects |
|---|---|---|---|---|
| submit | DRAFT → SUBMITTED | preparer or claimant | ≥ 1 line; no errors (section 7) | — |
| approve | SUBMITTED → APPROVED | approver | approver ≠ claimant **and** approver ≠ preparer | **One transaction**: status update + ledger POSTING entries + audit log |
| reject (send back) | SUBMITTED → REJECTED | approver | same as approve; **reason code required** (S6) | — |
| reopen | REJECTED → DRAFT | preparer or claimant | — | Lines become editable again; resubmission goes through approval again |
| markPaid | APPROVED → PAID | finance | finance user ≠ claimant | — |
| void | APPROVED or PAID → VOIDED | finance | reason required; only when the claim **should not have been paid** (S7) | **One transaction**: status update + REVERSAL entries + audit log. Recovering money already paid happens outside the system. |
| cancel | DRAFT → VOIDED | preparer or claimant | — | No ledger impact |

| Rule | Detail |
|---|---|
| S1 | No endpoint accepts a raw `status`. Status changes only through the transitions above. |
| S2 | Every transition is a conditional update on `{ _id, orgId, status, version }` and increments `version`. If nothing matched, the request fails with a conflict (error codes are defined in Sprint 2). |
| S3 | Every transition writes an audit log entry: actor (from the verified token), action, from, to, timestamp, reason. |
| S4 | Lines can be edited only in `DRAFT`. |
| S5 | The actor always comes from the verified token, never from the request body. |
| S6 | `REJECTED` means "sent back for correction", the common pattern in expense tools. A reject carries a reason code — `TYPO`, `WRONG_PROJECT`, `MISSING_RECEIPT`, `POLICY`, `PERSONAL` or `OTHER` (free text required for `OTHER`). Reason codes feed the "send-back rate by reason" metric and the AI evals. A claim that should never be paid is cancelled by its preparer after reopening (`REJECTED → DRAFT → VOIDED`). |
| S7 | Voiding is for claims that should not have been paid at all (duplicate, personal expense). It must **not** be used to fix a wrong project: void + re-create would pay the employee twice. Moving cost between projects is a **cost reallocation** ledger entry — v2. |
| S8 | Out of scope v1: rejecting or holding individual lines while approving the rest. |

## 9. Project cost ledger

| Rule | Detail |
|---|---|
| L1 | Append-only. Entries are never updated or deleted. |
| L2 | On approval, one `POSTING` entry per expense line: `sourceType: EXPENSE`, project, task code, amount = line cost (section 5). |
| L3 | `period` = `YYYY-MM` of the posting timestamp in the **organization's time zone** (seed org: `America/Edmonton`). |
| L4 | On void, one `REVERSAL` per original entry: amount = −original, `reversalOf` = original entry id, period = period of the void. Original entries stay untouched. |
| L5 | `idempotencyKey` is unique: `claim:{claimId}:line:{lineId}:POSTING` or `…:REVERSAL`. Retrying an approval can never post twice. |
| L6 | Labor cost: `hours × cost rate`, using the rate whose `effectiveFrom` is the latest one ≤ the work date. Posted when the timesheet entry is approved, key `timesheet:{entryId}:POSTING`. Rate changes never modify existing entries. |
| L7 | Reports are aggregations over entries. No stored running totals. |

## 10. Sources

- [CRA-1] Canada Revenue Agency — GST/HST calculator (and rates): https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/charge-collect-which-rate/calculator.html
- [CRA-2] Canada Revenue Agency — Nova Scotia HST rate decrease, transitional rules: https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/notice342/nova-scotia-hst-rate-decrease-questions-answers-general-transitional-rules-personal-property-services.html
- [CRA-3] Government of Canada — GST/HST break (closed): https://www.canada.ca/en/services/taxes/child-and-family-benefits/gst-hst-holiday-tax-break.html
- [RQ-1] Revenu Québec — GST/HST and QST basics: https://www.revenuquebec.ca/en/businesses/consumption-taxes/gsthst-and-qst/
- [PROV-1] TaxTips.ca — Sales tax rates 2026 (secondary source for BC/SK/MB PST; **TODO: replace with each province's own page**): https://www.taxtips.ca/salestaxes/sales-tax-rates-2026.htm
- [BOC-1] Bank of Canada — Daily exchange rates and Valet API: https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/ , https://www.bankofcanada.ca/valet-api-how-to/
