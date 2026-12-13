import { checkoutRecipient } from "./checkout-input";
import { createStripeClient } from "./stripe.server";
import { sendTemplateEmail } from "./email-templates/send-email";
import { REMINDER_EMAIL_COOLDOWN_HOURS, REMINDER_MAX_AGE_HOURS, REMINDER_WAIT_MINUTES, selectReminders, type ReminderCandidate } from "./pix-reminder";

const SITE_URL = "https://liriodoce.lovable.app";
const brl = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Called only by the authenticated schedule. Recipients come from the order or its Stripe session, never from a request.
export async function sendPixReminders(now = new Date()) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const newest = new Date(now.getTime() - REMINDER_WAIT_MINUTES * 60_000);
  const oldest = new Date(now.getTime() - REMINDER_MAX_AGE_HOURS * 3_600_000);
  const { data: orders, error } = await supabaseAdmin.from("orders")
    .select("id,email,created_at,stripe_session_id,total")
    .eq("status", "pending").eq("environment", "live").is("reminder_sent_at", null)
    .gte("created_at", oldest.toISOString()).lte("created_at", newest.toISOString())
    .order("created_at", { ascending: true }).limit(500);
  if (error) throw new Error(error.message);
  if (!orders?.length) return { checked: 0, sent: 0, failed: 0 };

  // Guests type their e-mail inside Stripe, so unpaid sessions are the only place it exists.
  const stripe = createStripeClient("live");
  const sessions = new Map<string, { open: boolean; email: string | null }>();
  let startingAfter: string | undefined;
  for (let page = 0; page < 6; page++) {
    const list = await stripe.checkout.sessions.list({
      created: { gte: Math.floor(oldest.getTime() / 1000) - 120, lte: Math.floor(newest.getTime() / 1000) + 120 },
      limit: 100, ...(startingAfter ? { starting_after: startingAfter } : {}),
    });
    for (const session of list.data) sessions.set(session.id, { open: session.status === "open", email: checkoutRecipient(session) });
    const last = list.data[list.data.length - 1];
    if (!list.has_more || !last) break;
    startingAfter = last.id;
  }

  const candidates: ReminderCandidate[] = orders.map((order) => {
    const session = order.stripe_session_id ? sessions.get(order.stripe_session_id) : undefined;
    return { orderId: order.id, email: order.email || session?.email || null, createdAt: order.created_at, sessionOpen: session ? session.open : true };
  });
  const emails = [...new Set(candidates.map((c) => c.email?.toLowerCase()).filter((e): e is string => Boolean(e)))];
  if (!emails.length) return { checked: orders.length, sent: 0, failed: 0 };

  const since = new Date(now.getTime() - REMINDER_EMAIL_COOLDOWN_HOURS * 3_600_000).toISOString();
  const { data: recent, error: recentError } = await supabaseAdmin.from("orders").select("email")
    .in("email", emails).or(`reminder_sent_at.gte.${since},and(status.eq.paid,paid_at.gte.${since})`);
  if (recentError) throw new Error(recentError.message);
  const blocked = new Set((recent ?? []).map((row) => row.email.toLowerCase()));

  let sent = 0, failed = 0;
  for (const reminder of selectReminders(candidates, blocked, now)) {
    const order = orders.find((item) => item.id === reminder.orderId);
    if (!order) continue;
    const { data: items } = await supabaseAdmin.from("order_items").select("product_id,product_name,unit_price").eq("order_id", order.id);
    if (!items?.length) continue;
    const main = items.find((item) => Number(item.unit_price) > 0 && item.product_id) ?? items[0];
    let checkoutUrl = `${SITE_URL}/produtos`;
    if (main?.product_id) {
      const { data: product } = await supabaseAdmin.from("products").select("slug,status").eq("id", main.product_id).maybeSingle();
      if (product?.slug && product.status === "published") checkoutUrl = `${SITE_URL}/checkout/${product.slug}`;
    }
    // Claim first: a paid or already-reminded order matches no row, so nothing is sent.
    const { data: claimed, error: claimError } = await supabaseAdmin.from("orders")
      .update({ reminder_sent_at: now.toISOString(), email: reminder.email })
      .eq("id", order.id).eq("status", "pending").is("reminder_sent_at", null).select("id");
    if (claimError || !claimed?.length) continue;
    try {
      await sendTemplateEmail("pix-reminder", reminder.email, {
        templateData: { products: items.map((item) => item.product_name), total: brl(Number(order.total)), checkoutUrl },
        replyTo: "papelarialiriodoce@gmail.com",
        idempotencyKey: `pix-reminder-${order.id}`,
      });
      sent++;
    } catch (sendError) {
      failed++;
      console.error("pix reminder failed", order.id, sendError);
      await supabaseAdmin.from("orders").update({ reminder_sent_at: null }).eq("id", order.id);
      if (sendError && typeof sendError === "object" && "status" in sendError && sendError.status === 429) break;
    }
  }
  return { checked: orders.length, sent, failed };
}
