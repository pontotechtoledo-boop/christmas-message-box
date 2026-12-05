import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Clock } from "lucide-react";
import { StoreFooter, StoreHeader } from "@/components/store-layout";
import { getOrderStatus } from "@/lib/checkout.functions";
import { clearCart } from "@/lib/cart";
import { trackMeta } from "@/lib/meta-pixel";
import { storeName } from "@/data/products";

export const Route = createFileRoute("/checkout/retorno")({
  validateSearch: (s: Record<string, unknown>): { session_id?: string | undefined } => ({ session_id: typeof s["session_id"] === "string" ? s["session_id"] : undefined }),
  head: () => ({ meta: [
    { title: `Pedido recebido | ${storeName}` }, { name: "robots", content: "noindex" },
    { name: "description", content: "Acompanhe a confirmação do seu pagamento e seus materiais digitais." },
    { property: "og:title", content: `Pedido recebido | ${storeName}` },
    { property: "og:description", content: "Acompanhe a confirmação do seu pagamento e seus materiais digitais." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ReturnPage,
});

function ReturnPage() {
  const { session_id } = Route.useSearch();
  const fetchStatus = useServerFn(getOrderStatus);
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => {
    if (!session_id) return;
    let tries = 0; let stop = false;
    const tick = async () => {
      const r = await fetchStatus({ data: { sessionId: session_id } }).catch(() => null);
      if (stop) return;
      setStatus(r?.status ?? "pending");
      if (r?.status === "paid") {
        clearCart();
        // One Purchase per checkout session; the session id is the event id so reloads deduplicate.
        const key = `meta_purchase_${session_id}`;
        if (!localStorage.getItem(key)) { localStorage.setItem(key, "1"); void trackMeta("Purchase", { value: r.total, currency: "BRL" }, session_id); }
      }
      else if (tries++ < 15) setTimeout(tick, 2000);
    };
    tick();
    return () => { stop = true; };
  }, [session_id, fetchStatus]);
  const paid = status === "paid";
  return <><StoreHeader/><main className="min-h-[60vh] bg-[#fffaf0] px-4 py-16 text-center text-[#34213a]">
    <div className="mx-auto max-w-lg rounded-[1.5rem] border border-[#f0dca1] bg-white p-8">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ffe0eb] text-[#b51d64]">{paid ? <CheckCircle2/> : <Clock/>}</span>
      <h1 className="mt-5 text-2xl font-black">{paid ? "Pagamento aprovado!" : "Confirmando seu pagamento…"}</h1>
      <p className="mt-3 text-sm text-[#827985]">{paid ? "Seus arquivos já estão liberados. Entre em Minha Conta com o mesmo e-mail usado na compra para baixar." : "No cartão e no Pix isso leva alguns segundos. No boleto, a liberação acontece quando o banco confirmar o pagamento (até 3 dias úteis). Você pode acompanhar o pedido em Minha Conta."}</p>
      <Link to="/minha-conta" className="mt-6 inline-flex rounded-full bg-[#d92f78] px-6 py-3.5 text-xs font-black uppercase tracking-wider text-white hover:bg-[#b51d64]">Ir para Minha Conta</Link>
    </div>
  </main><StoreFooter/></>;
}
