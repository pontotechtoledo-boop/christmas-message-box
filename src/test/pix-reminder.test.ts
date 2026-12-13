import { describe, expect, it } from "vitest";
import { selectReminders, whatsappPurchaseLink } from "@/lib/pix-reminder";

const now = new Date("2026-12-13T12:00:00Z");
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();
const order = (orderId: string, email: string | null, minutes: number, sessionOpen = true) => ({ orderId, email, createdAt: minutesAgo(minutes), sessionOpen });

describe("Unpaid Pix reminder", () => {
  it("reminds someone who left their e-mail and did not pay after 30 minutes", () => {
    expect(selectReminders([order("a", "Ana@Example.com", 31)], new Set(), now)).toEqual([{ ...order("a", "Ana@Example.com", 31), email: "ana@example.com" }]);
  });
  it("waits before reminding", () => {
    expect(selectReminders([order("a", "ana@example.com", 29)], new Set(), now)).toEqual([]);
  });
  it("never reminds orders without an e-mail or already completed in Stripe", () => {
    expect(selectReminders([order("a", null, 40), order("b", "", 40), order("c", "ana@example.com", 40, false)], new Set(), now)).toEqual([]);
  });
  it("never reminds someone who paid or was reminded in the last 24 hours", () => {
    expect(selectReminders([order("a", "ana@example.com", 40)], new Set(["ana@example.com"]), now)).toEqual([]);
  });
  it("sends a single reminder per person, for their latest attempt", () => {
    const picked = selectReminders([order("old", "ana@example.com", 90), order("new", "ana@example.com", 45)], new Set(), now);
    expect(picked.map((item) => item.orderId)).toEqual(["new"]);
  });
  it("ignores attempts older than six hours", () => {
    expect(selectReminders([order("a", "ana@example.com", 6 * 60 + 1)], new Set(), now)).toEqual([]);
  });
  it("links to the store WhatsApp", () => {
    expect(whatsappPurchaseLink("Kit Maternal")).toContain("https://wa.me/5545988018222?text=");
  });
});
