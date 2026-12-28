# Board
| # | Task | Owner | Status |
|---|------|-------|--------|
| 0 | Payment fixes: (a) stop buyers editing order rows, cancel via server; (b) webhook must finish processing before replying 200 and return an error on failure; (c) made-to-order charges the 50% deposit (proposal first, it needs balance collection) | Tunde | review |
| 1 | Audit the repo: what works, what is broken, what is missing (docs/status.md) | Tunde | todo |
| 2 | Proposal: multi-brand payment split, service fee, VAT | Zainab | todo |
| 3 | One-page design for the styling game | Ife | todo |
| 4 | Plan to split customer and brand into two installable apps | Tunde | todo |
| 5 | Check portal gating and RLS, report only | Amaka | todo |

---
### Status Updates (Task 0)
- **What changed:** Drafted comprehensive architectural proposal (`docs/proposals/payment-fixes.md`) detailing order row security (server-side cancel/RLS), webhook hardening (await processing before 200 OK + error status on failure), and made-to-order 50% deposit with balance collection flow. Marked Task 0 as `review`.
- **What you need from Aisha:** Formal review and sign-off on payment proposal, plus accountant approval for 50% deposit holding and balance collection mechanics.
