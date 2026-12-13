// Rules for the unpaid-Pix reminder; kept pure so they can be tested without Stripe or the database.
export const REMINDER_WAIT_MINUTES = 30;
export const REMINDER_MAX_AGE_HOURS = 6;
export const REMINDER_EMAIL_COOLDOWN_HOURS = 24;

export type ReminderCandidate = { orderId: string; email: string | null; createdAt: string; sessionOpen: boolean };

/** One reminder per person: their latest unpaid order, old enough, never to someone who paid or was reminded recently. */
export function selectReminders(candidates: ReminderCandidate[], blockedEmails: ReadonlySet<string>, now: Date): Array<ReminderCandidate & { email: string }> {
  const newest = now.getTime() - REMINDER_WAIT_MINUTES * 60_000;
  const oldest = now.getTime() - REMINDER_MAX_AGE_HOURS * 3_600_000;
  const byEmail = new Map<string, ReminderCandidate & { email: string }>();
  for (const candidate of candidates) {
    const email = candidate.email?.trim().toLowerCase();
    if (!email || !candidate.sessionOpen || blockedEmails.has(email)) continue;
    const created = new Date(candidate.createdAt).getTime();
    if (!(created <= newest && created >= oldest)) continue;
    const current = byEmail.get(email);
    if (!current || new Date(current.createdAt).getTime() < created) byEmail.set(email, { ...candidate, email });
  }
  return [...byEmail.values()];
}

export function whatsappPurchaseLink(productName?: string) {
  const text = productName ? `Olá! Quero comprar pelo WhatsApp: ${productName}` : "Olá! Quero fazer minha compra pelo WhatsApp.";
  return `https://wa.me/5545988018222?text=${encodeURIComponent(text)}`;
}
