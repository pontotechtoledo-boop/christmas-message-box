import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { deleteProduct } from "@/lib/delete-product";

function fixture(count = 0, rows: { id: string }[] = [{ id: "caixa" }], error: { message: string } | null = null) {
  const remove = vi.fn();
  const update = vi.fn();
  const eq = vi.fn(() => ({ select: vi.fn(async () => ({ data: rows, error })) }));
  remove.mockReturnValue({ eq });
  update.mockReturnValue({ eq });
  const from = vi.fn((table: string) => table === "order_items"
    ? { select: vi.fn(() => ({ eq: vi.fn(async () => ({ count, error: null })) })) }
    : { delete: remove, update });
  return { client: { from } as unknown as SupabaseClient<Database>, from, remove, update, eq };
}

describe("Admin product deletion", () => {
  it("deletes only the requested product when it has no orders", async () => {
    const f = fixture();
    expect(await deleteProduct(f.client, "caixa")).toEqual({ archived: false });
    expect(f.remove).toHaveBeenCalledOnce();
    expect(f.eq).toHaveBeenCalledWith("id", "caixa");
    expect(f.update).not.toHaveBeenCalled();
  });
  it("preserves previously purchased products by deactivating them", async () => {
    const f = fixture(1);
    expect(await deleteProduct(f.client, "kit")).toEqual({ archived: true });
    expect(f.remove).not.toHaveBeenCalled();
    expect(f.update).toHaveBeenCalledWith({ status: "inactive", show_on_home: false, is_featured: false });
  });
  it("does not report success when access policies affect no rows", async () => {
    const f = fixture(0, []);
    await expect(deleteProduct(f.client, "caixa")).rejects.toThrow("Não foi possível excluir");
  });
  it("surfaces failed deletion without reporting success", async () => {
    const f = fixture(0, [], { message: "Falha na conexão" });
    await expect(deleteProduct(f.client, "caixa")).rejects.toThrow("Falha na conexão");
  });
});
