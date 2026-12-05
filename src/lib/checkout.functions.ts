import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { createStripeClient, getStripeErrorMessage } from "./stripe.server";
import { createPendingOrder } from "./checkout.server";
import { checkoutInput } from "./checkout-input";

export const createCheckout = createServerFn({ method: "POST" })
  .inputValidator((d) => checkoutInput.parse(d))
  .handler(async ({ data }): Promise<{ clientSecret: string } | { error: string }> => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      let userId: string | null = null;
      let accountEmail: string | null = null;
      const auth = getRequestHeader("authorization");
      if (auth?.startsWith("Bearer ")) {
        const { data: u } = await supabaseAdmin.auth.getUser(auth.slice(7));
        userId = u.user?.id ?? null;
        accountEmail = u.user?.email ?? null;
      }
      const email = (data.email ?? accountEmail ?? "").toLowerCase();
      const { orderId, totals } = await createPendingOrder({ lines: data.lines, email, userId, env: data.environment });
      const stripe = createStripeClient(data.environment);
      let customer: string | undefined;
      if (email) {
        const existing = await stripe.customers.list({ email, limit: 1 });
        customer = existing.data[0]?.id ?? (await stripe.customers.create({ email, ...(userId && { metadata: { userId } }) })).id;
      }
      const description = totals.lines.map((l) => `${l.quantity}x ${l.name}`).join(", ").slice(0, 400);
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        ui_mode: "embedded_page",
        locale: "pt-BR",
        return_url: data.returnUrl,
        ...(customer ? { customer } : { customer_creation: "always" as const }),
        // Brazilian payment methods: card, Pix (instant) and boleto (settles in days, paid via async webhook).
        payment_method_types: ["card", "pix", "boleto"],
        payment_method_options: { pix: { expires_after_seconds: 3600 }, boleto: { expires_after_days: 3 } },
        line_items: [{ quantity: 1, price_data: { currency: "brl", unit_amount: Math.round(totals.total * 100), product_data: { name: "Pedido Lírio Doce", description } } }],
        payment_intent_data: { description },
        metadata: { orderId, ...(userId && { userId }) },
        client_reference_id: orderId,
      });
      await supabaseAdmin.from("orders").update({ stripe_session_id: session.id }).eq("id", orderId);
      return { clientSecret: session.client_secret ?? "" };
    } catch (error) {
      console.error("checkout error", error);
      return { error: error instanceof Error && !("raw" in error) ? error.message : getStripeErrorMessage(error) };
    }
  });

export const getOrderStatus = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ sessionId: z.string().regex(/^cs_[A-Za-z0-9_]+$/) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: o } = await supabaseAdmin.from("orders").select("status,total,email").eq("stripe_session_id", data.sessionId).maybeSingle();
    return o ? { status: o.status, total: Number(o.total), email: o.email } : null;
  });
