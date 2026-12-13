import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  order: { id: "order-1", status: "paid", total: 15, email: "buyer@example.com" } as { id: string; status: string; total: number; email: string } | null,
  items: [] as Array<{ product_id: string; product_name: string; unit_price: number }>,
  files: {} as Record<string, string | null>,
  sign: vi.fn(),
}));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  from: (table: string) => {
    let productId = "";
    const result = () => table === "orders" ? { data: mocks.order, error: null }
      : table === "order_items" ? { data: mocks.items, error: null }
      : { data: { file_path: mocks.files[productId] ?? null }, error: null };
    const query = {
      select: () => query,
      eq: (column: string, value: string) => { if (column === "id") productId = value; return query; },
      maybeSingle: async () => result(),
      then: (resolve: (value: unknown) => unknown) => Promise.resolve(result()).then(resolve),
    };
    return query;
  },
  storage: { from: () => ({ createSignedUrl: mocks.sign }) },
} }));

import { getOrderDelivery } from "@/lib/order-delivery.server";

describe("Download on the payment confirmation page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.order = { id: "order-1", status: "paid", total: 15, email: "buyer@example.com" };
    mocks.items = [
      { product_id: "main", product_name: "Kit Maternal", unit_price: 8.9 },
      { product_id: "extra", product_name: "Super Pacote", unit_price: 5 },
      { product_id: "gift", product_name: "Kit de Matemática", unit_price: 0 },
    ];
    mocks.files = { main: "maternal.zip", extra: "super.zip", gift: "matematica.zip" };
    mocks.sign.mockImplementation(async (path: string) => ({ data: { signedUrl: `https://download.example/${path}` }, error: null }));
  });

  it("releases every file of a paid order: main product, extra offer and free gift", async () => {
    const delivery = await getOrderDelivery("cs_test_1");
    expect(delivery?.downloads).toEqual([
      { name: "Kit Maternal", url: "https://download.example/maternal.zip", gift: false },
      { name: "Super Pacote", url: "https://download.example/super.zip", gift: false },
      { name: "Kit de Matemática", url: "https://download.example/matematica.zip", gift: true },
    ]);
  });

  it("never releases a file before the payment is confirmed", async () => {
    mocks.order = { id: "order-1", status: "pending", total: 15, email: "buyer@example.com" };
    const delivery = await getOrderDelivery("cs_test_1");
    expect(delivery).toEqual({ status: "pending", total: 15, email: "buyer@example.com", downloads: [] });
    expect(mocks.sign).not.toHaveBeenCalled();
  });

  it("returns nothing for an unknown payment", async () => {
    mocks.order = null;
    expect(await getOrderDelivery("cs_test_unknown")).toBeNull();
    expect(mocks.sign).not.toHaveBeenCalled();
  });
});
