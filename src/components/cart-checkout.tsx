import { useEffect, useState } from "react";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { createCheckout } from "@/lib/checkout.functions";
import { getStripe, getStripeEnvironment, paymentsConfigured, paymentsTestMode } from "@/lib/stripe";
import type { CartItem } from "@/lib/cart";
import { trackMeta } from "@/lib/meta-pixel";

export function CartCheckout({ items }: { items: CartItem[] }) {
  const start = useServerFn(createCheckout);
  const [email, setEmail] = useState("");
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { supabase.auth.getUser().then(({ data }) => { if (data.user?.email) setEmail(data.user.email); }); }, []);

  if (!paymentsConfigured) return <p className="mt-6 rounded-xl bg-red-50 p-3 text-xs text-red-700">Pagamentos ainda não estão liberados nesta versão do site.</p>;
  if (open) {
    const fetchClientSecret = async () => {
      const r = await start({ data: { lines: items.map((i) => ({ productId: i.productId, quantity: i.quantity })), email, returnUrl: `${window.location.origin}/checkout/retorno?session_id={CHECKOUT_SESSION_ID}`, environment: getStripeEnvironment() } });
      if ("error" in r) { setErr(r.error); setOpen(false); throw new Error(r.error); }
      return r.clientSecret;
    };
    return <div className="mt-6"><EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}><EmbeddedCheckout/></EmbeddedCheckoutProvider>
      <button onClick={() => setOpen(false)} className="mt-3 text-xs font-bold text-[#9a9098] underline">Voltar</button></div>;
  }
  return <form className="mt-6" onSubmit={(e) => { e.preventDefault(); setErr(null); setOpen(true); void trackMeta("InitiateCheckout", { content_ids: items.map((i) => i.productId), num_items: items.reduce((n, i) => n + i.quantity, 0), value: items.reduce((n, i) => n + i.price * i.quantity, 0), currency: "BRL" }); }}>
    {paymentsTestMode && <p className="mb-3 rounded-xl bg-orange-100 p-3 text-[11px] text-orange-800">Modo de teste: nenhum valor real é cobrado. Use o cartão 4242 4242 4242 4242.</p>}
    <p className="mb-3 text-[11px] font-bold text-[#827985]">Pague com Pix, cartão de crédito ou boleto.</p>
    <label className="text-xs font-bold">E-mail para receber o acesso<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-[#e6dcd4] px-3 py-2 text-sm font-normal"/></label>
    {err && <p className="mt-2 text-xs text-red-600">{err}</p>}
    <button className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#d92f78] px-5 py-4 text-xs font-black uppercase tracking-wider text-white hover:bg-[#b51d64]">Ir para o pagamento</button>
  </form>;
}
