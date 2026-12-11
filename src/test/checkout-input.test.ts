import { describe, expect, it } from "vitest";
import { checkoutInput, checkoutRecipient } from "@/lib/checkout-input";

describe("Compra direta sem conta", () => {
  it("aceita comprar sem conta e sem fornecer e-mail antes da Stripe", () => {
    const input = { lines: [{ productId: "dae55aff-cb56-42fa-8eaa-b682aa021e03", quantity: 1 }], returnUrl: "https://liriodoce.lovable.app/checkout/retorno", environment: "live" };
    expect(checkoutInput.parse(input).email).toBeUndefined();
    expect(checkoutInput.safeParse({ ...input, email: "inválido" }).success).toBe(false);
  });
  it("usa o e-mail informado no pagamento para a entrega ao comprador convidado", () => {
    expect(checkoutRecipient({ customer_details: { email: "Comprador@example.com" } })).toBe("comprador@example.com");
    expect(checkoutRecipient({ customer_details: { email: "inválido" } })).toBeNull();
  });
  it("aceita até três ofertas adicionais e rejeita quatro", () => {
    const base = { lines: [{ productId: "dae55aff-cb56-42fa-8eaa-b682aa021e03", quantity: 1 }], returnUrl: "https://liriodoce.lovable.app/checkout/retorno", environment: "live" };
    const ids = ["dae55aff-cb56-42fa-8eaa-b682aa021e03", "bae55aff-cb56-42fa-8eaa-b682aa021e03", "cae55aff-cb56-42fa-8eaa-b682aa021e03", "dae55aff-cb56-42fa-8eaa-b682aa021e04"];
    expect(checkoutInput.safeParse({ ...base, bumpProductIds: ids.slice(0, 3) }).success).toBe(true);
    expect(checkoutInput.safeParse({ ...base, bumpProductIds: ids }).success).toBe(false);
  });
});