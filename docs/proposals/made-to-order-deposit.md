# Proposal: Made-to-Order 50% Deposit & Balance Collection

**Author:** Tunde (Tech Lead)  
**Flagged for:** Aisha (Product & Payments Lead)  
**Status:** Proposal / Review

---

## Background & Problem

Currently, checkout charges the full basket amount upfront for both `ready_to_ship` and `made_to_order` items. For bespoke or made-to-order items requiring production lead times (e.g. 7–21 days), charging 100% upfront is not industry standard and ties up buyer funds while production is pending.

However, moving to a 50% deposit model requires a structured mechanism for **subsequent balance collection** when production is completed and items are ready for dispatch.

---

## Proposed Solution

1. **Deposit Split at Checkout:**
   - For items with `availability = 'made_to_order'`, `quoteOrder` calculates a 50% deposit (`depositKobo` using `madeToOrderDepositBps` = 5000).
   - The initial Paystack charge initializes for the sum of:
     - 100% of ready-to-ship items
     - 50% of made-to-order items
     - 100% of delivery fees, service fees, and VAT (if applicable).

2. **Order Status Workflow:**
   - `pending_deposit` -> Initial state before payment.
   - `deposit_paid` -> 50% deposit successfully paid via webhook.
   - `in_production` -> Brand starts production.
   - `balance_pending` / `ready_for_dispatch` -> Production finished; system triggers payment link / notification to buyer for the remaining 50% balance.
   - `fully_paid` / `out_for_delivery` -> Balance settled, item dispatched.

3. **Escrow & Ledger Updates:**
   - Escrow entries track both gross merchandise value and deposit amounts.
   - Release from escrow requires both deposit and final balance settlement.

---

## Action Required from Aisha

Please review this proposal for payment flow adjustments and balance collection UX. Once approved, we will implement the balance payment trigger endpoint and notification emails.
