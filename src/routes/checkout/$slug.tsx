import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { getCatalog } from "@/lib/catalog.functions";
import { storeName } from "@/data/products";
import { allowsOrderBump } from "@/lib/pricing";
import { DirectCheckout } from "@/components/direct-checkout";
import { Button } from "@/components/ui/button";
import { StoreHeader, StoreFooter } from "@/components/store-layout";

export const Route = createFileRoute("/checkout/$slug")({
  staticData: { sitemap: false },
  loader: async ({ params }) => {
    const { products } = await getCatalog();
    const product = products.find((item) => item.slug === params.slug);
    if (!product) throw notFound();
    const mathGift = product.slug.toLowerCase().includes("matematica")
      ? null
      : products.find((item) => item.slug.toLowerCase().includes("matematica") && item.name.toLowerCase().includes("kit") && item.hasFile) ?? null;

    // Checkout offers are restricted to deliverable products in the exact same category.
    // Adult products are never suggested alongside non-adult products.
    const offers = !allowsOrderBump(product.slug) ? [] : products
      .filter((item) =>
        item.id !== product.id &&
        !(item.slug.toLowerCase().includes("matematica") && item.name.toLowerCase().includes("kit")) &&
        item.hasFile &&
        item.category === product.category &&
        (product.isAdult || !item.isAdult)
      )
      .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
      .slice(0, 3);

    return { product, offers, mathGift };
  },
  head: ({ loaderData }) => ({ meta: [
    { name: "robots", content: "noindex" },
    { title: `Comprar ${loaderData?.product.name ?? "material digital"} | ${storeName}` },
    { name: "description", content: "Finalize sua compra com Pix, cartão ou boleto, sem cadastro obrigatório." },
    { property: "og:title", content: `Pagamento seguro | ${storeName}` },
    { property: "og:description", content: "Compre seu material digital e receba o acesso por e-mail após a confirmação." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ], links: [
    { rel: "preconnect", href: "https://js.stripe.com", crossOrigin: "anonymous" },
    { rel: "preconnect", href: "https://api.stripe.com", crossOrigin: "anonymous" },
    { rel: "preconnect", href: "https://m.stripe.network", crossOrigin: "anonymous" },
    { rel: "dns-prefetch", href: "https://js.stripe.com" },
    { rel: "preload", as: "script", href: "https://js.stripe.com/v3", crossOrigin: "anonymous" },
  ] }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { product, offers, mathGift } = Route.useLoaderData();
  return <><StoreHeader/><main className="mx-auto min-h-screen max-w-5xl px-3 py-4 sm:px-6 sm:py-8">
    <Button asChild variant="link" className="mb-2 px-0"><Link to="/produto/$slug" params={{ slug: product.slug }}><ArrowLeft/>Voltar ao produto</Link></Button>
    <h1 className="text-2xl font-bold text-foreground">Finalizar compra</h1>
    <section aria-label="Benefícios e segurança da compra" className="my-3 grid grid-cols-3 gap-2 rounded-xl border border-border bg-card p-3">
      <div className="flex flex-col items-center gap-1 text-center"><span className="flex size-9 items-center justify-center rounded-full bg-amber-100 text-amber-700"><span aria-hidden="true">⚡</span></span><strong className="text-[11px] leading-tight text-foreground sm:text-xs">Acesso imediato</strong><span className="text-[10px] leading-tight text-muted-foreground">Após aprovação</span></div>
      <div className="flex flex-col items-center gap-1 text-center"><span className="flex size-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><ShieldCheck size={19}/></span><strong className="text-[11px] leading-tight text-foreground sm:text-xs">Garantia de 7 dias</strong><span className="text-[10px] leading-tight text-muted-foreground">Compra protegida</span></div>
      <a href="https://wa.me/5545988018222?text=Ol%C3%A1%21%20Preciso%20de%20ajuda%20com%20uma%20compra%20na%20L%C3%ADrio%20Doce." target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 rounded-lg text-center transition hover:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><span className="flex size-9 items-center justify-center rounded-full bg-green-100 text-green-700"><span aria-hidden="true">💬</span></span><strong className="text-[11px] leading-tight text-foreground sm:text-xs">Suporte WhatsApp</strong><span className="text-[10px] leading-tight text-green-700 underline">Fale conosco</span></a>
    </section>
    <DirectCheckout key={product.id} productId={product.id} productName={product.name} price={product.price} mathGift={mathGift ? { id: mathGift.id, name: mathGift.name } : undefined} offers={offers.map((item) => ({ id: item.id, name: item.name, price: item.price, image: item.image }))}/>
  </main><StoreFooter/></>;
}
