# Board
| # | Task | Owner | Status | Notes / Changes / Needs from Aisha |
|---|------|-------|--------|---|
| 0 | Payment fixes: (a) stop buyers editing order rows, cancel via server; (b) webhook must finish processing before replying 200 and return an error on failure; (c) made-to-order charges the 50% deposit (proposal first, it needs balance collection) | Tunde | review | **Changed**: (a) Dropped direct client update/cancel policies on orders; added server-side `cancel_order` RPC function. (b) Updated webhook to `await` handler and return 500 on failure. **Proposal for Aisha ((c))**: Made-to-order deposit collection flow requires splitting order payment into deposit stage (50%) and balance collection stage prior to fulfillment/shipping. Needs Aisha approval before implementation. |
| 1 | Audit the repo: what works, what is broken, what is missing (docs/status.md) | Tunde | todo | |
| 2 | Proposal: multi-brand payment split, service fee, VAT | Zainab | todo | |
| 3 | One-page design for the styling game | Ife | todo | |
| 4 | Plan to split customer and brand into two installable apps | Tunde | todo | |
| 5 | Check portal gating and RLS, report only | Amaka | todo |
