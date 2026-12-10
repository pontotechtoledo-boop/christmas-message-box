import { z } from "zod";

export const checkoutInput = z.object({
  lines: z.array(z.object({ productId: z.string().uuid(), quantity: z.number().int().min(1).max(20) })).min(1).max(50),
  bumpProductId: z.string().uuid().optional(),
  email: z.string().trim().email().max(200).optional(),
  returnUrl: z.string().url().max(500),
  environment: z.enum(["sandbox", "live"]),
});

export function checkoutRecipient(session: { customer_details?: { email?: string | null } | null; customer_email?: string | null }) {
  const result = z.string().trim().email().safeParse(session.customer_details?.email ?? session.customer_email);
  return result.success ? result.data.toLowerCase() : null;
}