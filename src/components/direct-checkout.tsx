import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { RotateCcw, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createCheckout } from "@/lib/checkout.functions";
import { getStripe, getStripeEnvironment, paymentsConfigured, paymentsTestMode } from "@/lib/stripe";
import { trackMeta } from "@/lib/meta-pixel";
import { bumpPrice } from "@/lib/pricing";
import { PixPaymentInstructions } from "@/components/pix-payment-instructions";

export type CheckoutOffer = { id: string; name: string; price: number; image?: string | undefined };
const brl = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function DirectCheckout({ productId, productName, price, mathGift, offers = [] }: { productId: string; productName?: string | undefined; price: number; mathGift?: { id: string; name: string } | undefined; offers?: CheckoutOffer[] }) {
  const start = useServerFn(createCheckout);
  const [secret, setSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [selectedOfferIds, setSelectedOfferIds] = useState<string[]>([]);
  const [includeMathGift, setIncludeMathGift] = useState(false);
  const tracked = useRef(false);
  const selectedOffers = useMemo(() => offers.filter((offer) => selectedOfferIds.includes(offer.id)), [offers, selectedOfferIds]);
  const addOnTotal = selectedOffers.reduce((sum, offer) => sum + bumpPrice(offer.price), 0);
  const selectedKey = selectedOfferIds.slice().sort().join(",");

  useEffect(() => {
    if (!paymentsConfigured) return;
    let active = true;
    setError(null);
    setSecret(null);
    // Start downloading Stripe.js while the server creates the Checkout Session.
    void getStripe().catch(() => undefined);
    if (!tracked.current) {
      tracked.current = true;
      void trackMeta("InitiateCheckout", { content_ids: [productId], num_items: 1, value: price, currency: "BRL" });
    }
    const bumpProductIds = selectedKey ? selectedKey.split(",") : [];
    void start({ data: { lines: [{ productId, quantity: 1 }], ...(bumpProductIds.length ? { bumpProductIds } : {}), ...(includeMathGift && mathGift ? { includeMathGift: true } : {}), returnUrl: `${window.location.origin}/checkout/retorno?session_id={CHECKOUT_SESSION_ID}`, environment: getStripeEnvironment() } })
      .then((result) => {
        if (!active) return;
        if ("error" in result) setError(result.error);
        else if (result.clientSecret) setSecret(result.clientSecret);
        else setError("Não foi possível abrir o pagamento. Tente novamente.");
      }).catch((err: unknown) => { if (active) setError(err instanceof Error ? err.message : "Não foi possível abrir o pagamento."); });
    return () => { active = false; };
  }, [start, productId, price, attempt, selectedKey, includeMathGift, mathGift?.id]);

  const toggleOffer = (id: string) => {
    setSelectedOfferIds((current) => current.includes(id)
      ? current.filter((item) => item !== id)
      : current.length < 3 ? [...current, id] : current);
  };

  if (!paymentsConfigured) return <p role="alert" className="text-destructive">Pagamentos ainda não estão liberados nesta versão.</p>;
  return <>
    {mathGift && <section className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-foreground">
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" checked={includeMathGift} onChange={(event) => setIncludeMathGift(event.target.checked)} className="mt-1 size-5 shrink-0 accent-emerald-600"/>
        <span className="min-w-0"><strong className="block text-sm">🎁 Ganhe um Kit de Matemática grátis!</strong><span className="mt-1 block text-xs leading-5 text-muted-foreground">{mathGift.name} — selecione para receber este material junto com sua compra, sem pagar nada a mais.</span></span>
      </label>
    </section>}
    {paymentsTestMode && <p className="mb-4 rounded-lg bg-secondary p-3 text-sm text-secondary-foreground">Modo de teste: nenhum valor real é cobrado.</p>}
    <PixPaymentInstructions productName={productName}/>
    {error ? <div role="alert" className="py-8 text-center"><p className="text-destructive">{error}</p><Button variant="outline" className="mt-4" onClick={() => setAttempt((value) => value + 1)}><RotateCcw/>Tentar novamente</Button></div>
      : secret ? <EmbeddedCheckoutProvider key={secret} stripe={getStripe()} options={{ clientSecret: secret }}><EmbeddedCheckout/></EmbeddedCheckoutProvider>
      : <div role="status" aria-label="Preparando pagamento seguro" className="min-h-[300px] animate-pulse rounded-xl border border-border bg-card p-4 sm:min-h-[340px]">
        <div className="mb-5 h-11 rounded-lg bg-muted"/>
        <div className="mb-5 h-px bg-border"/>
        <div className="mb-2 h-4 w-24 rounded bg-muted"/>
        <div className="mb-5 h-12 rounded-lg bg-muted"/>
        <div className="mb-3 h-5 w-44 rounded bg-muted"/>
        <div className="space-y-2"><div className="h-14 rounded-lg bg-muted"/><div className="h-14 rounded-lg bg-muted"/><div className="h-14 rounded-lg bg-muted"/></div>
        <p className="mt-5 text-center text-xs font-medium text-muted-foreground">Preparando seu pagamento seguro…</p>
      </div>}
    {offers.length > 0 && <section aria-label="Ofertas adicionais opcionais" className="mb-5 rounded-xl border border-border bg-secondary/30 p-4">
      <span className="inline-block rounded-full bg-muted px-3 py-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">Opcional · Você escolhe</span>
      <h2 className="mt-3 text-lg font-bold text-foreground">🎁 Quer adicionar mais algum material?</h2>
      <p className="mt-1 text-sm text-muted-foreground">Estas ofertas são totalmente opcionais. Seu produto principal já está selecionado; marque somente os materiais extras que desejar e aproveite 50% de desconto em cada um.</p>
      <div className="mt-4 space-y-3">
        {offers.map((offer) => {
          const checked = selectedOfferIds.includes(offer.id);
          const discounted = bumpPrice(offer.price);
          return <label key={offer.id} className={`grid cursor-pointer grid-cols-[auto_4.5rem_minmax(0,1fr)] items-start gap-3 rounded-lg border p-3 transition-colors ${checked ? "border-primary bg-primary/5" : "border-border bg-background"}`}>
            <input type="checkbox" checked={checked} onChange={() => toggleOffer(offer.id)} disabled={!checked && selectedOfferIds.length >= 3} className="mt-1 size-5 shrink-0 accent-primary"/>
            {offer.image
              ? <img src={offer.image} alt={offer.name} loading="lazy" className="block size-[4.5rem] shrink-0 rounded-lg bg-white object-contain p-1"/>
              : <span aria-hidden="true" className="flex size-[4.5rem] shrink-0 items-center justify-center rounded-lg bg-white text-2xl">📚</span>}
            <span className="min-w-0 text-sm text-foreground">
              <strong className="block">{offer.name}</strong>
              <span className="mt-1 flex flex-wrap items-center gap-2"><s className="text-xs text-muted-foreground">{brl(offer.price)}</s><b className="text-base text-primary">{brl(discounted)}</b><span className="rounded bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">50% OFF</span></span>
              {checked && <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-primary"><Check size={13}/>Adicionado à compra</span>}
            </span>
          </label>;
        })}
      </div>
      <p aria-live="polite" className="mt-4 border-t border-border pt-3 text-sm font-bold text-foreground">Total a pagar: {brl(price + addOnTotal)}{selectedOffers.length > 0 && <span className="ml-2 text-xs font-normal text-muted-foreground">({selectedOffers.length} {selectedOffers.length === 1 ? "produto adicional" : "produtos adicionais"})</span>}</p>
      {selectedOfferIds.length >= 3 && <p className="mt-1 text-xs text-muted-foreground">Você selecionou o limite de 3 produtos adicionais.</p>}
    </section>}
  </>;
}
