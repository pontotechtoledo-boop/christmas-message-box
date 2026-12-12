import { z } from "zod";

export const checkoutInput = z.object({
  lines: z.array(z.object({ productId: z.string().uuid(), quantity: z.number().int().min(1).max(20) })).min(1).max(50),
  bumpProductIds: z.array(z.string().uuid()).max(3).refine((ids) => new Set(ids).size === ids.length, "Produtos adicionais duplicados.").optional(),
  // Legacy single-offer input remains accepted during rollout; new clients send bumpProductIds.
  bumpProductId: z.string().uuid().optional(),
  includeMathGift: z.boolean().optional(),
  email: z.string().trim().email().max(200).optional(),
  returnUrl: z.string().url().max(500),
  environment: z.enum(["sandbox", "live"]),
});

export function checkoutRecipient(session: { customer_details?: { email?: string | null } | null; customer_email?: string | null }) {
  const result = z.string().trim().email().safeParse(session.customer_details?.email ?? session.customer_email);
  return result.success ? result.data.toLowerCase() : null;
}
