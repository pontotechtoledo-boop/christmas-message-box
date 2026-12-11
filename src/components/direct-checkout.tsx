import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { LoaderCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createCheckout } from "@/lib/checkout.functions";
import { getStripe, getStripeEnvironment, paymentsConfigured, paymentsTestMode } from "@/lib/stripe";
import { trackMeta } from "@/lib/meta-pixel";
import { bumpPrice } from "@/lib/pricing";

export type CheckoutOffer = { id: string; name: string; price: number; image?: string | undefined };
const brl = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function DirectCheckout({ productId, price, offer }: { productId: string; price: number; offer?: CheckoutOffer | null }) {
  const start = useServerFn(createCheckout);
  const [secret, setSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [withOffer, setWithOffer] = useState(false);
  const tracked = useRef(false);
  const bumpId = withOffer && offer ? offer.id : undefined;
  const offerPrice = offer ? bumpPrice(offer.price) : 0;

  useEffect(() => {
    if (!paymentsConfigured) return;
    let active = true;
    setError(null);
    setSecret(null);
    if (!tracked.current) {
      tracked.current = true;
      void trackMeta("InitiateCheckout", { content_ids: [productId], num_items: 1, value: price, currency: "BRL" });
    }
    void start({ data: { lines: [{ productId, quantity: 1 }], ...(bumpId && { bumpProductId: bumpId }), returnUrl: `${window.location.origin}/checkout/retorno?session_id={CHECKOUT_SESSION_ID}`, environment: getStripeEnvironment() } })
      .then((result) => {
        if (!active) return;
        if ("error" in result) setError(result.error);
        else if (result.clientSecret) setSecret(result.clientSecret);
        else setError("Não foi possível abrir o pagamento. Tente novamente.");
      }).catch((err: unknown) => { if (active) setError(err instanceof Error ? err.message : "Não foi possível abrir o pagamento."); });
    return () => { active = false; };
  }, [start, productId, price, attempt, bumpId]);

  if (!paymentsConfigured) return <p role="alert" className="text-destructive">Pagamentos ainda não estão liberados nesta versão.</p>;
  return <>
    {paymentsTestMode && <p className="mb-4 rounded-lg bg-secondary p-3 text-sm text-secondary-foreground">Modo de teste: nenhum valor real é cobrado.</p>}
    {offer && <div className="mb-5 rounded-xl border-2 border-dashed border-primary bg-secondary/40 p-4">
      <span className="inline-block rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary-foreground">Oferta exclusiva · 50% OFF</span>
      <label className="mt-3 grid cursor-pointer grid-cols-[auto_4.5rem_minmax(0,1fr)] items-start gap-3">
        <input type="checkbox" checked={withOffer} onChange={(event) => setWithOffer(event.target.checked)} className="mt-1 size-6 shrink-0 accent-primary"/>
        {offer.image
          ? <img src={offer.image} alt={offer.name} loading="lazy" className="block size-[4.5rem] shrink-0 rounded-lg bg-white object-contain p-1"/>
          : <span aria-hidden="true" className="flex size-[4.5rem] shrink-0 items-center justify-center rounded-lg bg-white text-2xl">📚</span>}
        <span className="min-w-0 text-sm text-foreground">
          <strong className="block text-base">Sim, quero adicionar por apenas mais {brl(offerPrice)}</strong>
          <span className="mt-1 block">{offer.name}</span>
          <span className="mt-1 block text-muted-foreground">De <s>{brl(offer.price)}</s> por <strong className="text-foreground">{brl(offerPrice)}</strong> somente nesta compra. Você recebe os dois materiais no mesmo e-mail.</span>
        </span>
      </label>
      <p aria-live="polite" className="mt-3 border-t border-border pt-3 text-sm font-bold text-foreground">Total a pagar: {brl(price + (withOffer ? offerPrice : 0))}</p>
    </div>}
    {error ? <div role="alert" className="py-8 text-center"><p className="text-destructive">{error}</p><Button variant="outline" className="mt-4" onClick={() => setAttempt((value) => value + 1)}><RotateCcw/>Tentar novamente</Button></div>
      : secret ? <EmbeddedCheckoutProvider key={secret} stripe={getStripe()} options={{ clientSecret: secret }}><EmbeddedCheckout/></EmbeddedCheckoutProvider>
      : <div role="status" className="flex min-h-64 items-center justify-center gap-3 text-muted-foreground"><LoaderCircle className="animate-spin motion-reduce:animate-none"/>Abrindo pagamento seguro…</div>}
  </>;
}
