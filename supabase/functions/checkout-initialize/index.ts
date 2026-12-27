/**
 * POST /functions/v1/checkout-initialize
 *
 * The client sends ONLY: [{ productId, qty, size }] + addressId.
 * The server reads real prices from the database, computes the total, creates
 * the order + escrow rows, and asks Paystack to initialize the transaction.
 *
 * The client never tells the server how much to charge. That is the whole point.
 *
 * Deploy: supabase functions deploy checkout-initialize
 * Secrets: supabase secrets set PAYSTACK_SECRET_KEY=sk_live_xxx
 */

import { quoteOrder, type PricedLine } from "../_shared/money.ts";
import { adminClient, userClient } from "../_shared/supabase.ts";

const PAYSTACK_SECRET = Deno.env.get("PAYSTACK_SECRET_KEY")!;

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type CartLine = { productId: string; qty: number; size?: string };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    // ── Authenticate the caller with their own JWT ──────────────────────
    const authHeader = req.headers.get("Authorization") ?? "";
    const caller = userClient(authHeader);

    const {
      data: { user },
      error: authErr,
    } = await caller.auth.getUser();
    if (authErr || !user) {
      return json({ error: "Not signed in" }, 401);
    }

    const body = (await req.json()) as { items: CartLine[]; addressId: string };
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return json({ error: "Cart is empty" }, 400);
    }
    if (body.items.length > 50) {
      return json({ error: "Too many items" }, 400);
    }

    // ── Elevated client for the writes ──────────────────────────────────
    const db = adminClient();

    // ── Read real prices from the DB ────────────────────────────────────
    const productIds = [...new Set(body.items.map((i) => i.productId))];

    const { data: products, error: prodErr } = await db
      .from("products")
      .select(
        "id, name, price_kobo, is_published, availability, lead_time_days, brand_id, brands(id, name, commission_bps, is_active)",
      )
      .in("id", productIds);

    if (prodErr) throw prodErr;

    const priced: PricedLine[] = [];
    for (const item of body.items) {
      const p = products?.find((x) => x.id === item.productId);
      if (!p) return json({ error: `Product ${item.productId} not found` }, 400);
      if (!p.is_published) return json({ error: `${p.name} is no longer available` }, 409);

      const brand = Array.isArray(p.brands) ? p.brands[0] : p.brands;
      if (!brand?.is_active) {
        return json({ error: `${p.name} is from an inactive brand` }, 409);
      }

      const qty = Math.floor(Number(item.qty));
      if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
        return json({ error: "Invalid quantity" }, 400);
      }

      priced.push({
        productId: p.id,
        brandId: brand.id,
        brandName: brand.name,
        qty,
        unitPriceKobo: p.price_kobo,
        commissionBps: brand.commission_bps,
        availability: p.availability,
      });
    }

    // ── Verify the address belongs to this user ─────────────────────────
    const { data: address } = await db
      .from("addresses")
      .select("*")
      .eq("id", body.addressId)
      .eq("user_id", user.id)
      .single();

    if (!address) return json({ error: "Invalid shipping address" }, 400);

    // ── The authoritative quote ─────────────────────────────────────────
    const quote = quoteOrder(priced);

    const orderNumber = `VRB${Date.now().toString(36).toUpperCase()}${Math.random()
      .toString(36)
      .slice(2, 5)
      .toUpperCase()}`;
    const reference = `${orderNumber}-${crypto.randomUUID().slice(0, 8)}`;

    // ── Create the order ────────────────────────────────────────────────
    const { data: order, error: orderErr } = await db
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: user.id,
        subtotal_kobo: quote.subtotalKobo,
        delivery_kobo: quote.deliveryKobo,
        service_fee_kobo: quote.serviceFeeKobo,
        vat_kobo: quote.vatKobo,
        total_kobo: quote.totalKobo,
        commission_kobo: quote.platformCommissionKobo,
        currency: "NGN",
        status: "pending_deposit",
        payment_status: "pending",
        paystack_reference: reference,
        shipping_address: address,
        // legacy columns kept in sync so existing screens don't break
        subtotal_cents: quote.subtotalKobo,
        total_cents: quote.totalKobo,
        shipping_cents: quote.deliveryKobo,
        tax_cents: quote.vatKobo,
      })
      .select("id")
      .single();

    if (orderErr) throw orderErr;

    // ── Order items ─────────────────────────────────────────────────────
    const itemRows = priced.map((line) => {
      const p = products!.find((x) => x.id === line.productId)!;
      const commissionKobo = Math.round(
        (line.unitPriceKobo * line.qty * (line.commissionBps ?? 1000)) / 10_000,
      );
      return {
        order_id: order.id,
        product_id: line.productId,
        brand_id: line.brandId,
        product_name: p.name,
        brand_name: line.brandName,
        qty: line.qty,
        unit_price_kobo: line.unitPriceKobo,
        unit_price_cents: line.unitPriceKobo,
        commission_bps: line.commissionBps,
        commission_kobo: commissionKobo,
        net_payable_kobo: line.unitPriceKobo * line.qty - commissionKobo,
        availability: line.availability ?? "ready_to_ship",
        lead_time_days: p.lead_time_days ?? 0,
        size: body.items.find((i) => i.productId === line.productId)?.size ?? null,
      };
    });

    const { error: itemsErr } = await db.from("order_items").insert(itemRows);
    if (itemsErr) throw itemsErr;

    // ── Escrow rows: held until delivery is confirmed ───────────────────
    const { error: escrowErr } = await db.from("escrow_entries").insert(
      quote.brands.map((b) => ({
        order_id: order.id,
        brand_id: b.brandId,
        gross_kobo: b.subtotalKobo,
        commission_kobo: b.commissionKobo,
        net_payable_kobo: b.netPayableKobo,
        state: "held",
      })),
    );
    if (escrowErr) throw escrowErr;

    // ── Ask Paystack to initialize ──────────────────────────────────────
    const psRes = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: user.email,
        amount: quote.totalKobo, // already kobo — do NOT multiply
        currency: "NGN",
        reference,
        metadata: {
          order_id: order.id,
          order_number: orderNumber,
          user_id: user.id,
          brands: quote.brands.map((b) => b.brandName),
        },
      }),
    });

    const psData = await psRes.json();
    if (!psData.status) {
      await db.from("orders").update({ payment_status: "failed" }).eq("id", order.id);
      return json({ error: psData.message ?? "Could not start payment" }, 502);
    }

    await db.from("payments").insert({
      order_id: order.id,
      reference,
      amount_kobo: quote.totalKobo,
      status: "pending",
    });

    return json({
      orderId: order.id,
      orderNumber,
      reference,
      accessCode: psData.data.access_code,
      authorizationUrl: psData.data.authorization_url,
      // Send the breakdown back so the UI can show it — display only.
      quote,
    });
  } catch (e) {
    console.error(e);
    return json({ error: "Checkout failed" }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}
