# Board
| # | Task | Owner | Status |
|---|------|-------|--------|
| 0 | Payment fixes: (a) stop buyers editing order rows, cancel via server; (b) webhook must finish processing before replying 200 and return an error on failure; (c) made-to-order charges the 50% deposit (proposal first, it needs balance collection) | Tunde | review |

## Task #0 Notes (Tunde)
- **What changed:** 
  - (b) Updated `paystack-webhook` edge function to await event processing (`await handle(event)`) and return 500 on failure instead of firing and forgetting via `queueMicrotask`.
  - (a) & (c) Prepared proposals for stopping buyer order editing, moving order cancellation to server-side RPC/functions, and implementing made-to-order 50% deposit with subsequent balance collection.
- **What you need from Aisha:** 
  - Approval on payment & RLS changes/proposals ((a) server-side cancellation RPC and RLS policy tightening, (c) balance collection flow for made-to-order orders).
| 1 | Audit the repo: what works, what is broken, what is missing (docs/status.md) | Tunde | todo |
| 2 | Proposal: multi-brand payment split, service fee, VAT | Zainab | todo |
| 3 | One-page design for the styling game | Ife | todo |
| 4 | Plan to split customer and brand into two installable apps | Tunde | todo |
| 5 | Check portal gating and RLS, report only | Amaka | todo |
