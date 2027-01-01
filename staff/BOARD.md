# Board
| # | Task | Owner | Status |
|---|------|-------|--------|
| 0 | Payment fixes: (a) stop buyers editing order rows, cancel via server; (b) webhook must finish processing before replying 200 and return an error on failure; (c) made-to-order charges the 50% deposit (proposal first, it needs balance collection) | Tunde | review |
| 1 | Audit the repo: what works, what is broken, what is missing (docs/status.md) | Tunde | todo |
| 2 | Proposal: multi-brand payment split, service fee, VAT | Zainab | todo |
| 3 | One-page design for the styling game | Ife | todo |
| 4 | Plan to split customer and brand into two installable apps | Tunde | todo |
| 5 | Check portal gating and RLS, report only | Amaka | todo |

## Task 0 Update (Tunde)
- **What changed**: 
  - Fixed Paystack webhook (`supabase/functions/paystack-webhook/index.ts`) to finish processing `handle(event)` before replying 200 and return 500 error on failure (replacing async fire-and-forget `queueMicrotask`).
- **What you need from Aisha**: 
  - Review and approval of payment & RLS policy proposals for items (a) and (c):
    1. **Stop buyers editing order rows & cancel via server**: RLS hardening preventing direct client updates to sensitive order financial columns (subtotal, total, payment status), restricting client updates to cancellation of unpaid orders via secure server actions or strict RLS policy.
    2. **Made-to-order 50% deposit & balance collection**: Proposal for workflow and data model adjustments to charge 50% deposit upfront on made-to-order items and queue subsequent balance collection.
