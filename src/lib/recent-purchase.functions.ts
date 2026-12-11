import { createServerFn } from "@tanstack/react-start";

export type RecentPurchase = { buyerLabel: string; productName: string } | null;

// Returns only minimal, non-identifying information from a recent paid order.
export const getRecentPurchase = createServerFn({ method: "GET" }).handler(async (): Promise<RecentPurchase> => {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const since = new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("customer_name,created_at,order_items(product_name)")
      .eq("status", "paid")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) return null;
    const item = Array.isArray(data.order_items) ? data.order_items[0] : null;
    if (!item?.product_name) return null;
    const suppliedName = typeof data.customer_name === "string" ? data.customer_name.trim() : "";
    const firstName = suppliedName ? suppliedName.split(/\s+/)[0] : "";
    return { buyerLabel: firstName || "Uma pessoa", productName: item.product_name };
  } catch {
    return null;
  }
});
