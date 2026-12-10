import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export async function deleteProduct(client: SupabaseClient<Database>, productId: string) {
  const references = await client.from("order_items").select("id", { count: "exact", head: true }).eq("product_id", productId);
  if (references.error) throw new Error(references.error.message);
  // Keep purchased files available to existing customers.
  const archived = (references.count ?? 0) > 0;
  const query = archived
    ? client.from("products").update({ status: "inactive", show_on_home: false, is_featured: false })
    : client.from("products").delete();
  const result = await query.eq("id", productId).select("id");
  if (result.error) throw new Error(result.error.message);
  if (result.data?.length !== 1) throw new Error("Não foi possível excluir o produto. Verifique sua permissão e atualize a página.");
  return { archived };
}