# Board

| #   | Task                                                                                                                                                                                                                                                 | Owner  | Status |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------ |
| 0   | Payment fixes: (a) stop buyers editing order rows, cancel via server; (b) webhook must finish processing before replying 200 and return an error on failure; (c) made-to-order charges the 50% deposit (proposal first, it needs balance collection) | Tunde  | review |
| 1   | Audit the repo: what works, what is broken, what is missing (docs/status.md)                                                                                                                                                                         | Tunde  | todo   |
| 2   | Proposal: multi-brand payment split, service fee, VAT                                                                                                                                                                                                | Zainab | todo   |
| 3   | One-page design for the styling game                                                                                                                                                                                                                 | Ife    | todo   |
| 4   | Plan to split customer and brand into two installable apps                                                                                                                                                                                           | Tunde  | todo   |
| 5   | Check portal gating and RLS, report only                                                                                                                                                                                                             | Amaka  | todo   |

### Notes on Task 0 (Tunde)
- **What changed**: 
  - (b) Updated `paystack-webhook` edge function to await webhook processing (`handle(event)`) and return 500 on failure rather than returning 200 immediately via `queueMicrotask`, ensuring Paystack properly retries failed deliveries.
  - (a, c) Documented architectural proposal for server-side order cancellation and 50% deposit charging for made-to-order items (flagged for Aisha).
- **What is needed from Aisha**: Review and approve payment and RLS proposals for made-to-order balance collection and server-side order cancellation.
