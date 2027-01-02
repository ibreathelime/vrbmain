/**
 * POST /functions/v1/cancel-order
 *
 * Secure server-side cancellation for unpaid orders.
 * Buyers no longer have direct UPDATE privileges on orders; cancellation
 * goes through this endpoint.
 */

import { adminClient, userClient } from "../_shared/supabase.ts";

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const caller = userClient(authHeader);

    const {
      data: { user },
      error: authErr,
    } = await caller.auth.getUser();
    if (authErr || !user) {
      return json({ error: "Not signed in" }, 401);
    }

    const body = (await req.json()) as { orderId: string };
    if (!body.orderId) {
      return json({ error: "Missing orderId" }, 400);
    }

    const db = adminClient();

    const { data: order, error: fetchErr } = await db
      .from("orders")
      .select("id, user_id, payment_status, status")
      .eq("id", body.orderId)
      .single();

    if (fetchErr || !order) {
      return json({ error: "Order not found" }, 404);
    }

    if (order.user_id !== user.id) {
      return json({ error: "Unauthorized" }, 403);
    }

    if (order.payment_status !== "pending") {
      return json({ error: "Cannot cancel an order that is already paid or processed" }, 409);
    }

    const { error: updateErr } = await db
      .from("orders")
      .update({
        status: "cancelled",
        payment_status: "cancelled",
        updated_at: new Date().toISOString(),
      })
      .eq("id", order.id);

    if (updateErr) throw updateErr;

    return json({ success: true, orderId: order.id });
  } catch (e) {
    console.error(e);
    return json({ error: "Cancellation failed" }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}
