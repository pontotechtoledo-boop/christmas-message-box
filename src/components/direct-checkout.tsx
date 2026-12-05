import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { LoaderCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createCheckout } from "@/lib/checkout.functions";
import { getStripe, getStripeEnvironment, paymentsConfigured, paymentsTestMode } from "@/lib/stripe";
import { trackMeta } from "@/lib/meta-pixel";

export function DirectCheckout({ productId, price }: { productId: string; price: number }) {
  const start = useServerFn(createCheckout);
  const [secret, setSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!paymentsConfigured) return;
    let active = true;
    setError(null);
    setSecret(null);
    void trackMeta("InitiateCheckout", { content_ids: [productId], num_items: 1, value: price, currency: "BRL" });
    void start({ data: { lines: [{ productId, quantity: 1 }], returnUrl: `${window.location.origin}/checkout/retorno?session_id={CHECKOUT_SESSION_ID}`, environment: getStripeEnvironment() } })
      .then((result) => {
        if (!active) return;
        if ("error" in result) setError(result.error);
        else if (result.clientSecret) setSecret(result.clientSecret);
        else setError("Não foi possível abrir o pagamento. Tente novamente.");
      }).catch((err: unknown) => { if (active) setError(err instanceof Error ? err.message : "Não foi possível abrir o pagamento."); });
    return () => { active = false; };
  }, [start, productId, price, attempt]);

  if (!paymentsConfigured) return <p role="alert" className="text-destructive">Pagamentos ainda não estão liberados nesta versão.</p>;
  return <>
    {paymentsTestMode && <p className="mb-4 rounded-lg bg-secondary p-3 text-sm text-secondary-foreground">Modo de teste: nenhum valor real é cobrado.</p>}
    {error ? <div role="alert" className="py-8 text-center"><p className="text-destructive">{error}</p><Button variant="outline" className="mt-4" onClick={() => setAttempt((value) => value + 1)}><RotateCcw/>Tentar novamente</Button></div>
      : secret ? <EmbeddedCheckoutProvider stripe={getStripe()} options={{ clientSecret: secret }}><EmbeddedCheckout/></EmbeddedCheckoutProvider>
      : <div role="status" className="flex min-h-64 items-center justify-center gap-3 text-muted-foreground"><LoaderCircle className="animate-spin motion-reduce:animate-none"/>Abrindo pagamento seguro…</div>}
  </>;
}