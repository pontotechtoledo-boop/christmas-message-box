import { applyOrderBump, calculateTotals, type PricedProduct } from "./pricing";

export type CheckoutLine = { productId: string; quantity: number };

// Builds a pending order with server-side prices. Client prices are never used.
export async function createPendingOrder(args: { lines: CheckoutLine[]; bumpProductId?: string | undefined; email: string; userId: string | null; env: "sandbox" | "live" }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const ids = [...new Set(args.lines.map((l) => l.productId))];
  const { data: rows, error } = await supabaseAdmin.from("products").select("id,name,price,promo_price,category_id").in("id", ids).eq("status", "published");
  if (error) throw new Error(error.message);
  const products: PricedProduct[] = (rows ?? []).map((p) => ({ id: p.id, name: p.name, price: Number(p.price), promoPrice: p.promo_price == null ? null : Number(p.promo_price), categoryId: p.category_id }));
  let totals = calculateTotals({ lines: args.lines, products });
  if (args.bumpProductId && totals.lines.length > 0) {
    // The half-price offer only exists for a published product that has a file to deliver.
    const { data: b, error: bErr } = await supabaseAdmin.from("products").select("id,name,price,promo_price,category_id,file_path").eq("id", args.bumpProductId).eq("status", "published").maybeSingle();
    if (bErr) throw new Error(bErr.message);
    if (!b?.file_path) throw new Error("A oferta especial não está mais disponível. Desmarque a oferta e tente novamente.");
    totals = applyOrderBump(totals, { id: b.id, name: b.name, price: Number(b.price), promoPrice: b.promo_price == null ? null : Number(b.promo_price), categoryId: b.category_id });
  }
  if (totals.lines.length === 0) throw new Error("Nenhum produto disponível no carrinho.");
  if (totals.total < 1) throw new Error("O valor mínimo para pagamento é R$ 1,00.");
  const { data: order, error: oErr } = await supabaseAdmin.from("orders").insert({
    email: args.email, user_id: args.userId, status: "pending", environment: args.env,
    subtotal: totals.subtotal, discount_total: totals.discountTotal, total: totals.total, discount_breakdown: totals.discounts,
  }).select("id").single();
  if (oErr || !order) throw new Error(oErr?.message ?? "Falha ao criar pedido");
  const { error: iErr } = await supabaseAdmin.from("order_items").insert(totals.lines.map((l) => ({ order_id: order.id, product_id: l.productId, product_name: l.name, quantity: l.quantity, unit_price: l.unitPrice })));
  if (iErr) throw new Error(iErr.message);
  return { orderId: order.id, totals };
}
