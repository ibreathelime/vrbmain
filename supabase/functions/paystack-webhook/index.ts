/**
 * POST /functions/v1/paystack-webhook
 *
 * The ONLY code path allowed to mark an order paid.
 *
 * Right now checkout trusts the browser's `onSuccess` callback. Anyone can call
 * that from the console. This replaces it: Paystack tells your server directly,
 * you verify the HMAC signature, you re-verify the amount, then you mark it paid.
 *
 * Deploy:
 *   supabase functions deploy paystack-webhook --no-verify-jwt
 *   (--no-verify-jwt is required — Paystack doesn't send a Supabase JWT)
 *
 * Then in the Paystack dashboard → Settings → API Keys & Webhooks, set the
 * live webhook URL to:
 *   https://<project-ref>.supabase.co/functions/v1/paystack-webhook
 */

import { createHmac } from "node:crypto";
import { adminClient } from "../_shared/supabase.ts";

const PAYSTACK_SECRET = Deno.env.get("PAYSTACK_SECRET_KEY")!;
const db = adminClient();

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  // ── 1. Verify it really came from Paystack ────────────────────────────
  const raw = await req.text();
  const signature = req.headers.get("x-paystack-signature");

  const expected = createHmac("sha512", PAYSTACK_SECRET).update(raw).digest("hex");

  if (!signature || !timingSafeEqual(signature, expected)) {
    console.warn("Rejected webhook: bad signature");
    return new Response("Invalid signature", { status: 401 });
  }

  const event = JSON.parse(raw);

  try {
    await handle(event);
    return new Response("ok", { status: 200 });
  } catch (e) {
    console.error("Webhook processing failed:", e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});

async function handle(event: { event: string; data: Record<string, unknown> }) {
  if (event.event !== "charge.success") return;

  const data = event.data;
  const reference = String(data.reference);
  const amountKobo = Number(data.amount);

  // ── 2. Idempotency: have we already processed this reference? ─────────
  const { data: payment } = await db
    .from("payments")
    .select("id, order_id, amount_kobo, status")
    .eq("reference", reference)
    .maybeSingle();

  if (!payment) {
    console.error(`Webhook for unknown reference ${reference}`);
    return;
  }
  if (payment.status === "success") return; // already done

  // ── 3. Re-verify against Paystack directly. Never trust the payload
  //       alone, even with a valid signature. ────────────────────────────
  const verifyRes = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    { headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` } },
  );
  const verify = await verifyRes.json();

  if (!verify.status || verify.data?.status !== "success") {
    await db
      .from("payments")
      .update({
        status: "failed",
        gateway_response: verify.data?.gateway_response ?? "verify failed",
        raw_payload: event,
      })
      .eq("id", payment.id);
    return;
  }

  // ── 4. Amount must match what we asked for ────────────────────────────
  const verifiedAmount = Number(verify.data.amount);
  if (verifiedAmount !== payment.amount_kobo || verifiedAmount !== amountKobo) {
    console.error(
      `Amount mismatch on ${reference}: expected ${payment.amount_kobo}, got ${verifiedAmount}`,
    );
    await db
      .from("payments")
      .update({
        status: "failed",
        gateway_response: `amount mismatch: ${verifiedAmount}`,
        raw_payload: event,
      })
      .eq("id", payment.id);
    return;
  }

  // ── 5. Mark paid ──────────────────────────────────────────────────────
  const paystackFeeKobo = Number(verify.data.fees ?? 0);

  await db
    .from("payments")
    .update({
      status: "success",
      channel: verify.data.channel,
      paystack_fee_kobo: paystackFeeKobo,
      gateway_response: verify.data.gateway_response,
      raw_payload: event,
      verified_at: new Date().toISOString(),
    })
    .eq("id", payment.id);

  await db
    .from("orders")
    .update({
      payment_status: "paid",
      status: "deposit_paid",
      paystack_fee_kobo: paystackFeeKobo,
      updated_at: new Date().toISOString(),
    })
    .eq("id", payment.order_id);

  // Escrow stays 'held'. It becomes 'releasable' only when the buyer or a
  // rider confirms delivery — that transition lives in your fulfilment code,
  // not here.

  console.log(`Order ${payment.order_id} paid: ${reference}`);
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
