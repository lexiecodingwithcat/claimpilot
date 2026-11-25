# Product Brief: ClaimPilot

> Status: draft · Owner: Lexie Cui · Last updated: 2026 Nov 24
> All company and people details are generic or synthetic.

## 1. Problem
Employees and business team suffers from input expense manually based on the receipts. It costs 2-3 minutes per entry and sometimes have wrong entry when there are too many receipt. Besides, employees often claim expense after their business trip, which will ends up in batch approval and reclaim duplicate receipts.

## 2. Users and roles
| Role | Does what | Cares most about |

|Employee|Claim expense and upload receipt|whether they submit the receipt and get paid|
|Approver|Check the receipt and approve or rejected |whether the receipt is accurate and meet the claim policy|
|PM|Manage total project expense and calculate the profit|whether the receipt is paid on time

## 3. Current workflow (as-is)
1. employee enter the expense into the app and submit
2. approver open the entry and download the receipt, if the expense is claimable and the information entered is correct, then approve the expense
3. Finance pays the expense and mark it as paid
4. PM sees the change of expense of this project in the dashboard

## 4. Proposed workflow (to-be)
1. Employee sends a receipt into the chatbox
2. AI does the OCR and fill into the entry
3. AI warn employee if there is a mismatch
4. AI provides suggestions to approver
5. approver approves or rejects
6. Finance pays the expense and mark it as paid
7. PM sees the change in the project expense 

## 5. Goals (v1)
AI assists the approver and employees on the claim process by increasing the efficiency and accuracy. 

## 6. Non-goals (v1)
This won't have a mobile version.
This won't include the paid process.

## 7. Success metrics

<!-- Each metric must be measurable: exact start/end point, median or mean, how we measure it (synthetic data + evals in Sprint 10).
     Baselines are assumptions until measured — label them. -->

| Metric | Definition | Baseline (assumption) | Target | How measured |
|---|---|---|---|---|
| | | | | |

## 8. Scope of v1

<!-- In: the features that must exist for the demo flow. Out: link to non-goals. -->

## 9. Risks and open questions

<!-- Product risks (users won't trust AI drafts, ...) and open questions to resolve in later sprints. -->

## 10. Assumptions

<!-- Things we believe but have not verified (company size, claims per month, receipts per claim, ...). -->
