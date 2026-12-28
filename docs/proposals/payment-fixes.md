# Proposal: Payment Fixes & Made-to-Order Deposit Collection

**Author:** Tunde (Tech Lead)  
**Status:** Proposal for Aisha Review  
**Date:** December 28, 2026  

---

## Overview

This proposal outlines architectural and implementation changes for Vrbania's payment and order lifecycle handling, specifically addressing Task 0 from the staff board:
1. Preventing buyers from directly editing order rows and handling order cancellations securely via server actions/RPC.
2. Hardening Paystack webhooks to ensure full asynchronous/synchronous processing completion before returning HTTP 200, and returning proper 4xx/5xx status codes on processing failure.
3. Implementing 50% deposit charging for made-to-order items, along with a secure balance collection flow for the remaining 50%.

---

## 1. Security & Order Row Integrity (Stop Buyers Editing Order Rows, Cancel via Server)

### Current State & Vulnerability
- Currently, client-side Supabase client permissions or table policies might permit unauthorized modifications to order/order item records if RLS is misconfigured or overly permissive.
- Order cancellations initiated from client UI might attempt direct updates to `orders.status` or `order_items`, exposing business logic to tampering.

### Proposed Solution
- **Row-Level Security (RLS):** Lock down `orders` and `order_items` tables so that regular authenticated buyers can *never* UPDATE or DELETE order rows directly. Buyers have `SELECT` access to their own orders only.
- **Server Actions / RPC:** Introduce secure database RPC functions (or Supabase Server Functions/Actions) for sensitive order operations:
  - `cancel_order(p_order_id UUID)`: Verifies that the calling user owns the order, checks if the order status permits cancellation (e.g., `pending` or `processing` before fulfillment), and safely updates status to `cancelled`.
- **Audit Logging:** Log all cancellation attempts and administrative status overrides in an audit table.

---

## 2. Webhook Robustness (Complete Processing Before 200 OK)

### Current State & Vulnerability
- Webhook endpoints receiving Paystack event payloads might acknowledge receipt immediately with `200 OK` before background processing (updating order status, recording transactions, updating escrow) completes. If processing fails subsequently, Paystack does not retry because a 200 was already sent.

### Proposed Solution
- **Synchronous Execution / Await Completion:** Ensure the webhook endpoint handler `await`s all critical database operations (verification of signature, transaction recording, order status updates, inventory/escrow adjustments) before sending the HTTP response.
- **Error Handling & Retry Triggers:** If any critical database or business logic step throws an error during webhook processing:
  - Catch the error, log detailed diagnostic info (without exposing secrets).
  - Return HTTP 500 (Internal Server Error) or 400 (Bad Request) to Paystack.
  - Paystack will automatically retry failed webhook delivery attempts according to its retry policy.
- **Idempotency:** Ensure webhook processing is idempotent by checking `paystack_reference` uniqueness / transaction status before applying updates to prevent duplicate order updates on retries.

---

## 3. Made-to-Order 50% Deposit & Balance Collection

### Current State & Business Need
- Made-to-order items require a 50% upfront deposit at checkout, with the remaining 50% collected before fulfillment/shipping or upon completion.
- Currently, checkout calculates total amounts without structured deposit vs. balance tracking.

### Proposed Solution
- **Split Payment Architecture:**
  - When a cart contains `made_to_order` items, calculate the initial charge as 50% of the item total (plus shipping/fees according to rules).
  - Store payment schedule / installment state in the `orders` table (e.g., `payment_type`: `full` vs `deposit`, `deposit_amount_cents`, `balance_amount_cents`, `balance_status`: `pending` | `paid`).
- **Balance Collection Flow:**
  - Once the brand marks a made-to-order item as ready or nearing completion, trigger a balance payment request (via Paystack payment link or saved customer card/auth).
  - Update order fulfillment release once the final 50% balance is verified via webhook.

---

## Action Items & Requirements for Aisha

Because these changes touch **payments and financial transactions**, per Vrbania governance rules (`AGENTS.md`), this document serves as a **proposal only** and requires formal approval from Aisha before any database migrations or payment code changes are implemented or merged.

1. **Review & Approve:** Aisha to review proposed payment flow changes (deposit splitting, balance collection UX, webhook error response behavior).
2. **Accountant Sign-Off:** Confirm accounting treatment for 50% deposits held in escrow vs. Vrbania revenue recognition.
3. **Database RLS Permission Review:** Authorize Amaka / Tunde to implement hardened RLS policies following approval.
