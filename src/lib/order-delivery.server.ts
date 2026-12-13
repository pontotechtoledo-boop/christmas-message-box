export type OrderDownload = { name: string; url: string | null; gift: boolean };
export type OrderDelivery = { status: string; total: number; email: string; downloads: OrderDownload[] };

const LINK_SECONDS = 60 * 60;

// Delivery shown on the return page to guests: the unguessable Stripe session id is the buyer's proof,
// and links are only signed once the verified webhook has marked the order paid.
export async function getOrderDelivery(sessionId: string): Promise<OrderDelivery | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: order } = await supabaseAdmin.from("orders").select("id,status,total,email").eq("stripe_session_id", sessionId).maybeSingle();
  if (!order) return null;
  const delivery: OrderDelivery = { status: order.status, total: Number(order.total), email: order.email ?? "", downloads: [] };
  if (order.status !== "paid") return delivery;
  const { data: items } = await supabaseAdmin.from("order_items").select("product_id,product_name,unit_price").eq("order_id", order.id);
  for (const item of items ?? []) {
    let url: string | null = null;
    if (item.product_id) {
      const { data: product } = await supabaseAdmin.from("products").select("file_path").eq("id", item.product_id).maybeSingle();
      if (product?.file_path) {
        const { data: signed } = await supabaseAdmin.storage.from("product-files").createSignedUrl(product.file_path, LINK_SECONDS, { download: true });
        url = signed?.signedUrl ?? null;
      }
    }
    delivery.downloads.push({ name: item.product_name, url, gift: Number(item.unit_price) === 0 });
  }
  return delivery;
}
