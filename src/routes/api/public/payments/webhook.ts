import { createFileRoute } from "@tanstack/react-router";
import { type StripeEnv, verifyWebhook } from "@/lib/stripe.server";

async function setOrder(session: any, status: "paid" | "failed" | "canceled") {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const orderId = session.metadata?.orderId;
  if (!orderId) return;
  // Only move pending orders; paid orders are never downgraded.
  const { data: updated } = await supabaseAdmin.from("orders")
    .update({ status, ...(status === "paid" && { paid_at: new Date().toISOString(), stripe_payment_intent: typeof session.payment_intent === "string" ? session.payment_intent : null }) })
    .eq("id", orderId).eq("status", "pending").select("id,total");
  if (status === "paid" && updated?.length) {
    await supabaseAdmin.from("payments").insert({ order_id: orderId, amount: Number(updated[0]!.total), status: "paid", provider: "stripe", provider_ref: session.id });
  }
}

async function handle(req: Request, env: StripeEnv) {
  const event = await verifyWebhook(req, env);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error: dup } = await supabaseAdmin.from("webhook_events").insert({ id: event.id, type: event.type });
  if (dup) return; // already processed
  const s = event.data.object;
  switch (event.type) {
    case "checkout.session.completed": if (s.payment_status !== "unpaid") await setOrder(s, "paid"); break;
    case "checkout.session.async_payment_succeeded": await setOrder(s, "paid"); break;
    case "checkout.session.async_payment_failed": await setOrder(s, "failed"); break;
    case "checkout.session.expired": await setOrder(s, "canceled"); break;
  }
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: { handlers: { POST: async ({ request }) => {
    const rawEnv = new URL(request.url).searchParams.get("env");
    if (rawEnv !== "sandbox" && rawEnv !== "live") return Response.json({ received: true, ignored: "invalid env" });
    try { await handle(request, rawEnv); return Response.json({ received: true }); }
    catch (e) { console.error("Webhook error:", e); return new Response("Webhook error", { status: 400 }); }
  } } },
});
