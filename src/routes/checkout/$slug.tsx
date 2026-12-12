import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { getCatalog } from "@/lib/catalog.functions";
import { storeName } from "@/data/products";
import { DirectCheckout } from "@/components/direct-checkout";
import { Button } from "@/components/ui/button";
import { StoreHeader, StoreFooter } from "@/components/store-layout";

export const Route = createFileRoute("/checkout/$slug")({
  loader: async ({ params }) => {
    const { products } = await getCatalog();
    const product = products.find((item) => item.slug === params.slug);
    if (!product) throw notFound();

    // Checkout offers are restricted to deliverable products in the exact same category.
    // Adult products are never suggested alongside non-adult products.
    const offers = products
      .filter((item) =>
        item.id !== product.id &&
        item.hasFile &&
        item.category === product.category &&
        (product.isAdult || !item.isAdult)
      )
      .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
      .slice(0, 3);

    return { product, offers };
  },
  head: ({ loaderData }) => ({ meta: [
    { title: `Comprar ${loaderData?.product.name ?? "material digital"} | ${storeName}` },
    { name: "description", content: "Finalize sua compra com Pix, cartão ou boleto, sem cadastro obrigatório." },
    { property: "og:title", content: `Pagamento seguro | ${storeName}` },
    { property: "og:description", content: "Compre seu material digital e receba o acesso por e-mail após a confirmação." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { product, offers } = Route.useLoaderData();
  return <><StoreHeader/><main className="mx-auto min-h-screen max-w-5xl px-3 py-4 sm:px-6 sm:py-8">
    <Button asChild variant="link" className="mb-2 px-0"><Link to="/produto/$slug" params={{ slug: product.slug }}><ArrowLeft/>Voltar ao produto</Link></Button>
    <h1 className="text-2xl font-bold text-foreground">Finalizar compra</h1>
    <div className="my-3 overflow-hidden rounded-2xl border border-[#ead5e4] shadow-sm"><img src="/checkout-banner.svg" alt="Lírio Doce: acesso imediato, garantia de 7 dias, pagamento seguro e suporte pelo WhatsApp" className="block h-auto w-full" /></div>
    <section aria-label="Produto principal da compra" className="my-3 rounded-xl border border-primary/30 bg-primary/5 p-3 sm:p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-primary">Seu produto principal</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-foreground">{product.name}</h2>
        <strong className="text-2xl font-extrabold text-foreground">{product.price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</strong>
      </div>
      <span className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck size={16}/>Pagamento seguro · Sem cadastro obrigatório</span>
    </section>
    <DirectCheckout key={product.id} productId={product.id} price={product.price} offers={offers.map((item) => ({ id: item.id, name: item.name, price: item.price, image: item.image }))}/>
  </main><StoreFooter/></>;
}
