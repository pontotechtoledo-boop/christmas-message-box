import { describe, expect, it } from "vitest";
import { checkoutPaymentOptions } from "@/lib/checkout-payment-options";

describe("Pagamento direto sem Link", () => {
  it("desativa o Link para não pedir seu código de confirmação", () => {
    expect(checkoutPaymentOptions.wallet_options.link.display).toBe("never");
  });
  it("não exige coleta de telefone no pagamento", () => {
    expect(checkoutPaymentOptions.phone_number_collection.enabled).toBe(false);
  });
  it("oferece cartão, Pix e boleto na compra direta e no carrinho", () => {
    expect(checkoutPaymentOptions.payment_method_types).toEqual(["card", "pix", "boleto"]);
    expect(checkoutPaymentOptions.payment_method_options).toEqual({ pix: { expires_after_seconds: 3600 }, boleto: { expires_after_days: 3 } });
  });
});