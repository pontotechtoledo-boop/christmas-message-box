import { describe, expect, it } from "vitest";
import { allowsOrderBump, applyOrderBump, applyOrderBumps, calculateTotals, filterSafeRecommendations, type Coupon } from "@/lib/pricing";

const A = { id: "a", name: "A", price: 10, promoPrice: null, categoryId: "c1" };
const B = { id: "b", name: "B", price: 15, promoPrice: null, categoryId: "c2" };
const coupon = (o: Partial<Coupon> = {}): Coupon => ({ id: "k", code: "NATAL10", discountType: "percent", discountValue: 10, minimumOrder: 0, startsAt: null, endsAt: null, maxRedemptions: null, redemptionCount: 0, productIds: [], categoryIds: [], isActive: true, ...o });

describe("pricing rules", () => {
  it("combo A R$10 + B R$15 for R$20 charges R$20", () => {
    const r = calculateTotals({ lines: [{ productId: "a", quantity: 1 }, { productId: "b", quantity: 1 }], products: [A, B], combos: [{ id: "x", name: "AB", productIds: ["a", "b"], comboPrice: 20 }] });
    expect(r.total).toBe(20);
  });
  it("ignores unknown products sent by the browser", () => {
    const r = calculateTotals({ lines: [{ productId: "fake", quantity: 1 }, { productId: "a", quantity: 1 }], products: [A] });
    expect(r.total).toBe(10);
  });
  it("rejects expired coupon", () => {
    const r = calculateTotals({ lines: [{ productId: "a", quantity: 1 }], products: [A], coupon: coupon({ endsAt: "2020-01-01T00:00:00Z" }) });
    expect(r.couponError).toBe("Cupom expirado.");
    expect(r.total).toBe(10);
  });
  it("rejects coupon that reached its usage limit", () => {
    const r = calculateTotals({ lines: [{ productId: "a", quantity: 1 }], products: [A], coupon: coupon({ maxRedemptions: 5, redemptionCount: 5 }) });
    expect(r.couponError).toBe("Cupom esgotado.");
  });
  it("applies 10% coupon", () => {
    const r = calculateTotals({ lines: [{ productId: "b", quantity: 2 }], products: [B], coupon: coupon() });
    expect(r.total).toBe(27);
  });
  it("progressive tier from R$20 applies and shows what is missing for the next", () => {
    const tiers = [{ id: "t1", minSubtotal: 20, discountType: "fixed" as const, discountValue: 2, label: "" }, { id: "t2", minSubtotal: 35, discountType: "fixed" as const, discountValue: 5, label: "" }];
    const r = calculateTotals({ lines: [{ productId: "b", quantity: 2 }], products: [B], tiers });
    expect(r.total).toBe(28);
    expect(r.missingForNextTier).toBe(5);
  });
  it("coupon and progressive tier do not stack", () => {
    const tiers = [{ id: "t1", minSubtotal: 20, discountType: "fixed" as const, discountValue: 2, label: "" }];
    const r = calculateTotals({ lines: [{ productId: "b", quantity: 2 }], products: [B], tiers, coupon: coupon() });
    expect(r.discounts.map((d) => d.kind)).toEqual(["coupon"]);
  });
  it("never recommends +18 products in kids context", () => {
    expect(filterSafeRecommendations({ isKids: true }, [{ isAdult: true }, { isAdult: false }])).toHaveLength(1);
  });
});

describe("oferta extra no pagamento (order bump)", () => {
  it("produto de R$10 + oferta de R$10 pela metade cobra R$15", () => {
    const base = calculateTotals({ lines: [{ productId: "a", quantity: 1 }], products: [A] });
    const r = applyOrderBump(base, { id: "o", name: "Oferta", price: 15.9, promoPrice: 10, categoryId: null });
    expect(r.total).toBe(15);
    expect(r.lines.map((l) => [l.productId, l.unitPrice])).toEqual([["a", 10], ["o", 5]]);
  });
  it("sem marcar a oferta o cliente paga só o produto escolhido", () => {
    expect(calculateTotals({ lines: [{ productId: "a", quantity: 1 }], products: [A] }).total).toBe(10);
  });
  it("não dá o desconto de novo em produto que já está na compra", () => {
    const base = calculateTotals({ lines: [{ productId: "a", quantity: 1 }], products: [A] });
    expect(applyOrderBump(base, A).total).toBe(10);
  });
  it("permite adicionar até três produtos relacionados com 50% de desconto cada", () => {
    const base = calculateTotals({ lines: [{ productId: "a", quantity: 1 }], products: [A] });
    const extras = [
      { id: "x", name: "Extra X", price: 20, promoPrice: null, categoryId: "c1" },
      { id: "y", name: "Extra Y", price: 8, promoPrice: null, categoryId: "c1" },
      { id: "z", name: "Extra Z", price: 12, promoPrice: null, categoryId: "c1" },
      { id: "w", name: "Extra W", price: 30, promoPrice: null, categoryId: "c1" },
    ];
    const r = applyOrderBumps(base, extras);
    expect(r.lines).toHaveLength(4);
    expect(r.total).toBe(30);
    expect(r.lines.map((line) => line.unitPrice)).toEqual([10, 10, 4, 6]);
  });
});

describe("produtos sem oferta extra", () => {
  it("Mega Combo não oferece order bump; os demais oferecem", () => {
    expect(allowsOrderBump("mega-combo-pedagogico-completo")).toBe(false);
    expect(allowsOrderBump("kit-maternal-completo")).toBe(true);
  });
});
