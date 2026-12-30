# Board
| # | Task | Owner | Status |
|---|------|-------|--------|
| 0 | Payment fixes: (a) stop buyers editing order rows, cancel via server; (b) webhook must finish processing before replying 200 and return an error on failure; (c) made-to-order charges the 50% deposit (proposal first, it needs balance collection) | Tunde | review |

## Task 0 Changes & Proposal (Tunde)
- **What changed**:
  1. (a) Removed direct client UPDATE policies on `orders` and added a secure server-side RPC `cancel_order(p_order_id)` allowing cancellation only for pending orders.
  2. (b) Updated `paystack-webhook` edge function to await event processing before responding (returning 200 on success or 50% on failure rather than background microtask fire-and-forget).
  3. (c) Outlined proposal for made-to-order 50% deposit charging and balance collection workflow.
- **What we need from Aisha**:
  - Review of payment flow changes, RLS policy adjustments, and approval for the made-to-order 50% deposit & balance collection proposal.
| 1 | Audit the repo: what works, what is broken, what is missing (docs/status.md) | Tunde | todo |
| 2 | Proposal: multi-brand payment split, service fee, VAT | Zainab | todo |
| 3 | One-page design for the styling game | Ife | todo |
| 4 | Plan to split customer and brand into two installable apps | Tunde | todo |
| 5 | Check portal gating and RLS, report only | Amaka | todo |
