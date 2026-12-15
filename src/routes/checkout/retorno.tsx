import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Clock, Download, Gift } from "lucide-react";
import { StoreFooter, StoreHeader } from "@/components/store-layout";
import { getOrderStatus } from "@/lib/checkout.functions";
import type { OrderDownload } from "@/lib/order-delivery.server";
import { clearCart } from "@/lib/cart";
import { trackMeta } from "@/lib/meta-pixel";
import { storeName } from "@/data/products";

export const Route = createFileRoute("/checkout/retorno")({
  staticData: { sitemap: false },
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
  const [email, setEmail] = useState("");
  const [downloads, setDownloads] = useState<OrderDownload[]>([]);
  useEffect(() => {
    if (!session_id) return;
    let tries = 0; let stop = false;
    const tick = async () => {
      const r = await fetchStatus({ data: { sessionId: session_id } }).catch(() => null);
      if (stop) return;
      setStatus(r?.status ?? "pending");
      if (r?.status === "paid") {
        setEmail(r.email);
        setDownloads(r.downloads);
        clearCart();
        // One Purchase per checkout session; the session id is the event id so reloads deduplicate.
        const key = `meta_purchase_${session_id}`;
        if (!localStorage.getItem(key)) { localStorage.setItem(key, "1"); void trackMeta("Purchase", { value: r.total, currency: "BRL" }, session_id); }
      }
      // Pix can take a little while to be confirmed by the bank: keep checking for about 3 minutes.
      else if (tries++ < 90) setTimeout(tick, 2000);
    };
    tick();
    return () => { stop = true; };
  }, [session_id, fetchStatus]);
  const paid = status === "paid";
  return <><StoreHeader/><main className="min-h-[60vh] bg-[#fffaf0] px-4 py-10 text-center text-[#34213a] sm:py-16">
    <div className="mx-auto max-w-lg rounded-[1.5rem] border border-[#f0dca1] bg-white p-6 sm:p-8">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ffe0eb] text-[#b51d64]">{paid ? <CheckCircle2/> : <Clock/>}</span>
      <h1 className="mt-5 text-2xl font-black">{paid ? "Pagamento aprovado!" : "Confirmando seu pagamento…"}</h1>
      {paid ? <>
        <p className="mt-3 text-sm text-[#827985]">Seu material já está liberado. Toque no botão abaixo para baixar agora, sem precisar criar conta.</p>
        <ul aria-label="Seus downloads" className="mt-6 space-y-3 text-left">
          {downloads.map((item, index) => <li key={`${item.name}-${index}`} className="rounded-2xl border border-[#f0dca1] bg-[#fffaf0] p-4">
            <p className="text-sm font-bold leading-5">{item.name}</p>
            {item.gift && <p className="mt-1 flex items-center gap-1 text-xs font-bold text-emerald-700"><Gift size={14}/>Brinde grátis</p>}
            {item.url
              ? <a href={item.url} download className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-3.5 text-sm font-black uppercase tracking-wide text-white hover:bg-emerald-700"><Download size={18}/>Baixar arquivo</a>
              : <p className="mt-2 text-xs text-[#827985]">Este arquivo será enviado pelo nosso suporte no WhatsApp.</p>}
          </li>)}
        </ul>
        <p className="mt-5 rounded-xl bg-[#fff4d6] p-3 text-left text-xs leading-5 text-[#6b5a2e]"><strong>Como abrir:</strong> o arquivo vem compactado (ZIP). No celular, abra-o no app Arquivos e toque nele para descompactar. No computador, clique com o botão direito e escolha “Extrair tudo”.</p>
        {email && <p className="mt-4 text-xs text-[#827985]">Também enviamos os links para <strong className="break-all text-[#34213a]">{email}</strong>. Confira a caixa de spam se não encontrar.</p>}
        <p className="mt-4 text-xs text-[#827985]">Precisa de ajuda? <a href="https://wa.me/5545988018222" target="_blank" rel="noreferrer" className="font-bold text-[#b51d64] underline">Fale com a gente no WhatsApp (45) 98801-8222</a></p>
      </> : <>
        <p className="mt-3 text-sm text-[#827985]">Assim que o Pix for confirmado, o botão para baixar seu material aparece aqui nesta tela, sozinho. Isso leva alguns segundos — não feche a página.</p>
        <p className="mt-4 text-xs text-[#827985]">O link também chega no seu e-mail. Dúvidas? <a href="https://wa.me/5545988018222" target="_blank" rel="noreferrer" className="font-bold text-[#b51d64] underline">WhatsApp (45) 98801-8222</a></p>
      </>}
      <Link to="/" className="mt-6 inline-flex text-xs font-bold text-[#b51d64] underline">Voltar para a loja</Link>
    </div>
  </main><StoreFooter/></>;
}
