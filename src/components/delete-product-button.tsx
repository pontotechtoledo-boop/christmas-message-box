import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogHeader, AlertDialogFooter } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { deleteProduct } from "@/lib/delete-product";

export function DeleteProductButton({ product, onDeleted }: { product: { id: string; name: string }; onDeleted: (message: string) => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const { archived } = await deleteProduct(supabase, product.id);
      setOpen(false);
      onDeleted(archived ? "Produto retirado da loja. Os downloads de compras anteriores foram preservados." : "Produto excluído com sucesso.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível excluir. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return <>
    <Button variant="ghost" size="icon" className="text-destructive" title={`Excluir ${product.name}`} aria-label={`Excluir ${product.name}`} onClick={() => { setError(null); setOpen(true); }}><Trash2 /></Button>
    <AlertDialog open={open} onOpenChange={(value) => { if (!busy) setOpen(value); }}>
      <AlertDialogContent className="max-w-[calc(100%-2rem)] sm:max-w-lg">
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir produto?</AlertDialogTitle>
          <AlertDialogDescription>Deseja excluir “{product.name}”? Esta ação não pode ser desfeita. Se houver compras anteriores, o produto será apenas desativado para preservar os downloads dos clientes.</AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="destructive" disabled={busy} onClick={() => void confirm()}>{busy ? "Excluindo…" : "Excluir produto"}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}