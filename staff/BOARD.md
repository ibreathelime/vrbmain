# Board

| #   | Task                                                                                                                                                                                                                                                 | Owner  | Status |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------ |
| 0   | Payment fixes: (a) stop buyers editing order rows, cancel via server; (b) webhook must finish processing before replying 200 and return an error on failure; (c) made-to-order charges the 50% deposit (proposal first, it needs balance collection) | Tunde  | review |
| 1   | Audit the repo: what works, what is broken, what is missing (docs/status.md)                                                                                                                                                                         | Tunde  | todo   |
| 2   | Proposal: multi-brand payment split, service fee, VAT                                                                                                                                                                                                | Zainab | todo   |
| 3   | One-page design for the styling game                                                                                                                                                                                                                 | Ife    | todo   |
| 4   | Plan to split customer and brand into two installable apps                                                                                                                                                                                           | Tunde  | todo   |
| 5   | Check portal gating and RLS, report only                                                                                                                                                                                                             | Amaka  | todo   |

### Notes on Task #0 (Tunde)

- **What changed:**
  1. Webhook (`paystack-webhook`) now awaits processing (`await handle(event)`) before replying 200 and returns a 500 error on processing failure.
  2. Created server-side cancellation endpoint (`cancel-order`) to handle order cancellation securely on the server without client-side order row tampering.
  3. Created proposal for made-to-order 50% deposit & balance collection (`docs/proposals/made-to-order-deposit.md`).
- **What we need from Aisha:** Review and approval of the payment & deposit proposal for made-to-order balance collection.
