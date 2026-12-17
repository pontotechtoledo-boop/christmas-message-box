import { allowsOrderBump, applyOrderBumps, calculateTotals, type PricedProduct } from "./pricing";

export type CheckoutLine = { productId: string; quantity: number };

// Builds a pending order with server-side prices. Client prices and add-on eligibility are never trusted.
export async function createPendingOrder(args: { lines: CheckoutLine[]; bumpProductIds?: string[] | undefined; bumpProductId?: string | undefined; includeMathGift?: boolean | undefined; email: string; userId: string | null; env: "sandbox" | "live" }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const ids = [...new Set(args.lines.map((l) => l.productId))];
  const { data: rows, error } = await supabaseAdmin.from("products").select("id,name,slug,price,promo_price,category_id,is_adult").in("id", ids).eq("status", "published");
  if (error) throw new Error(error.message);
  const products: PricedProduct[] = (rows ?? []).map((p) => ({ id: p.id, name: p.name, price: Number(p.price), promoPrice: p.promo_price == null ? null : Number(p.promo_price), categoryId: p.category_id, isAdult: p.is_adult }));
  let totals = calculateTotals({ lines: args.lines, products });
  let mathGift: { id: string; name: string } | null = null;
  if (args.includeMathGift && rows?.length === 1 && !String(rows[0]?.slug ?? "").toLowerCase().includes("matematica")) {
    const { data: gifts, error: giftError } = await supabaseAdmin.from("products")
      .select("id,name,slug,file_path,is_adult").eq("status", "published").not("file_path", "is", null)
      .ilike("slug", "%matematica%").limit(2);
    if (giftError) throw new Error(giftError.message);
    const gift = gifts?.find((item) => String(item.name).toLowerCase().includes("kit"));
    if (!gift || gifts!.filter((item) => String(item.name).toLowerCase().includes("kit")).length !== 1 || gift.is_adult) {
      throw new Error("O brinde gratuito não está disponível no momento. Atualize a página e tente novamente.");
    }
    mathGift = { id: gift.id, name: gift.name };
  }

  const requestedBumpIds = [...new Set([...(args.bumpProductIds ?? []), ...(args.bumpProductId ? [args.bumpProductId] : [])])].slice(0, 3);
  if (requestedBumpIds.length && totals.lines.length > 0) {
    const primaryProduct = products.find((p) => p.id === totals.lines[0]?.productId);
    const primarySlug = String(rows?.find((r) => r.id === primaryProduct?.id)?.slug ?? "");
    if (!allowsOrderBump(primarySlug)) throw new Error("Este produto não tem ofertas adicionais. Atualize a página e tente novamente.");
    if (!primaryProduct?.categoryId) throw new Error("Não há ofertas relacionadas disponíveis para este produto.");
    const { data: bumps, error: bumpError } = await supabaseAdmin
      .from("products")
      .select("id,name,slug,price,promo_price,category_id,file_path,is_adult")
      .in("id", requestedBumpIds)
      .eq("status", "published");
    if (bumpError) throw new Error(bumpError.message);
    const eligible = (bumps ?? []).filter((b) =>
      Boolean(b.file_path) &&
      !(String(b.slug ?? "").toLowerCase().includes("matematica") && String(b.name ?? "").toLowerCase().includes("kit")) &&
      b.category_id === primaryProduct.categoryId &&
      (primaryProduct.isAdult || !b.is_adult) &&
      !totals.lines.some((line) => line.productId === b.id)
    );
    if (eligible.length !== requestedBumpIds.length) {
      throw new Error("Uma ou mais ofertas não estão mais disponíveis ou não pertencem à categoria deste produto. Atualize a página e tente novamente.");
    }
    totals = applyOrderBumps(totals, eligible.map((b) => ({
      id: b.id, name: b.name, price: Number(b.price),
      promoPrice: b.promo_price == null ? null : Number(b.promo_price), categoryId: b.category_id,
    })));
  }
  if (totals.lines.length === 0) throw new Error("Nenhum produto disponível no carrinho.");
  if (totals.total < 1) throw new Error("O valor mínimo para pagamento é R$ 1,00.");
  const { data: order, error: oErr } = await supabaseAdmin.from("orders").insert({
    email: args.email, user_id: args.userId, status: "pending", environment: args.env,
    subtotal: totals.subtotal, discount_total: totals.discountTotal, total: totals.total, discount_breakdown: totals.discounts,
  }).select("id").single();
  if (oErr || !order) throw new Error(oErr?.message ?? "Falha ao criar pedido");
  const orderItems = totals.lines.map((l) => ({ order_id: order.id, product_id: l.productId, product_name: l.name, quantity: l.quantity, unit_price: l.unitPrice }));
  if (mathGift) orderItems.push({ order_id: order.id, product_id: mathGift.id, product_name: mathGift.name, quantity: 1, unit_price: 0 });
  const { error: iErr } = await supabaseAdmin.from("order_items").insert(orderItems);
  if (iErr) throw new Error(iErr.message);
  return { orderId: order.id, totals };
}
