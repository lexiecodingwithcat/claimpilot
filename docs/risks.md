# Risk Register

Project risks that can change the plan. Reviewed at every sprint review.
No account IDs, emails or other identifying details here.

| ID | Risk | Likelihood | Impact | Mitigation / trigger | Owner | Status |
|---|---|---|---|---|---|---|
| R1 | **AWS Free plan ends (~May 2027)** — about when Sprint 11 ends. Unless upgraded to the Paid plan, the account is closed and its resources deleted, so the live demo disappears during the job search. | High | High | Upgrade to the Paid plan **before Sprint 9** (public demo deploy), or earlier if R2 triggers. On upgrade: re-check the budget, enable IAM billing access and Cost Anomaly Detection. | me | Open |
| R2 | **Free plan credits run out early** (USD 160 left on 2026-11-25). Bedrock (S7–8), Textract (S6) and load testing (S10) are the likely big spenders. | Medium | High | Check remaining credits at every sprint review. If below USD 50, upgrade to the Paid plan before continuing. Load tests in S10 run with a capped dataset and are torn down the same day. | me | Open |
| R3 | **Some services may be restricted on the Free plan** (Textract, Bedrock model access, Cognito not yet verified). | Medium | Medium | Verify each service in the console before its sprint starts (S3: Cognito, S6: Textract, S7: Bedrock). If blocked, upgrade early (see R1). | me | Open |

## Log

- 2026-11-25: Register created in Sprint 0. Budget alert of USD 30/month already in place; IAM user MFA enabled.
