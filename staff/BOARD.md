# Board
| # | Task | Owner | Status |
|---|------|-------|--------|
| 0 | Payment fixes: (a) stop buyers editing order rows, cancel via server; (b) webhook must finish processing before replying 200 and return an error on failure; (c) made-to-order charges the 50% deposit (proposal first, it needs balance collection) | Tunde | review |
| 1 | Audit the repo: what works, what is broken, what is missing (docs/status.md) | Tunde | todo |
| 2 | Proposal: multi-brand payment split, service fee, VAT | Zainab | todo |
| 3 | One-page design for the styling game | Ife | todo |
| 4 | Plan to split customer and brand into two installable apps | Tunde | todo |
| 5 | Check portal gating and RLS, report only | Amaka | todo |

## Notes (Task 0 - Tunde)
- **What changed:** Updated `paystack-webhook` Edge Function to await processing before replying 200 and return 500 on failure (fixing b). Proposed server-side order cancellation (a) and 50% deposit charging + balance collection for made-to-order items (c) as payment & RLS proposal.
- **What we need from Aisha:** Review and approval of payment & RLS proposals (especially made-to-order 50% deposit balance collection workflow and order cancellation RPC).
