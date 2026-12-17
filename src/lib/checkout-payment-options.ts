import type Stripe from "stripe";

// Shared by direct and cart checkout; Link must not introduce a login/code step.
export const checkoutPaymentOptions = {
  payment_method_types: ["card", "pix", "boleto"],
  payment_method_options: { pix: { expires_after_seconds: 3600 }, boleto: { expires_after_days: 3 } },
  wallet_options: { link: { display: "never" } },
  phone_number_collection: { enabled: false },
} satisfies Pick<Stripe.Checkout.SessionCreateParams, "payment_method_types" | "payment_method_options" | "wallet_options" | "phone_number_collection">;