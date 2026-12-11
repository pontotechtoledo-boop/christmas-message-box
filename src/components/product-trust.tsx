import { Link } from "@tanstack/react-router";
import { Zap, ShieldCheck, MessageCircle, Lock, Star, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { guaranteeDays, type Review } from "@/data/reviews";

export function TrustBadges() {
  const items = [
    { icon: Zap, title: "Entrega imediata", text: "Link de download no seu e-mail logo após o pagamento" },
    { icon: Lock, title: "Pagamento seguro", text: "Pix, cartão ou boleto, sem cadastro" },
    ...(guaranteeDays ? [{ icon: ShieldCheck, title: `Garantia de ${guaranteeDays} dias`, text: "" }] : []),
    { icon: MessageCircle, title: "Suporte no WhatsApp", text: "(45) 98801-8222" },
  ];
  return <ul className="mt-5 grid grid-cols-2 gap-2.5">{items.map(({ icon: Icon, title, text }) => <li key={title} className="flex min-w-0 gap-2.5 rounded-lg bg-[#fff6dc] p-3"><Icon size={18} className="shrink-0 text-[#c72570]"/><span className="min-w-0 text-[11px] leading-4 text-slate-600"><b className="block text-xs text-slate-800">{title}</b>{text}</span></li>)}</ul>;
}

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return <span className="flex text-[#f2b01e]" aria-label={`${value} de 5 estrelas`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} fill={i <= Math.round(value) ? "currentColor" : "none"}/>)}</span>;
}

export function ratingSummary(reviews: Review[]) {
  if (!reviews.length) return null;
  return { average: reviews.reduce((s, r) => s + r.rating, 0) / reviews.length, count: reviews.length };
}

export function RatingLine({ reviews, storeWide = false }: { reviews: Review[]; storeWide?: boolean }) {
  const s = ratingSummary(reviews);
  if (!s) return null;
  return <a href="#avaliacoes" className="mt-3 inline-flex items-center gap-2 text-xs text-slate-600"><Stars value={s.average}/><b>{s.average.toFixed(1).replace(".", ",")}</b><span>({s.count} {s.count === 1 ? "avaliação" : "avaliações"})</span><span className="font-bold text-[#c72570] underline">Ver avaliações{storeWide ? " da loja" : ""}</span></a>;
}

export function ReviewsSection({ reviews, storeWide = false }: { reviews: Review[]; storeWide?: boolean }) {
  const s = ratingSummary(reviews);
  if (!s) return null;
  return <section id="avaliacoes" className="mt-14 scroll-mt-24 border-t border-slate-100 pt-9">
    <p className="text-[10px] font-black uppercase tracking-[.2em] text-[#c72570]">{storeWide ? "Opiniões de clientes da loja" : "Quem comprou recomenda"}</p>
    <div className="mt-2 flex flex-wrap items-center gap-3"><h2 className="font-sans text-2xl font-bold text-[#34213a]">{storeWide ? "Avaliações de clientes da loja" : "Avaliações do produto"}</h2><Stars value={s.average} size={18}/><span className="text-sm text-slate-600">{s.average.toFixed(1).replace(".", ",")} de 5 · {s.count} {s.count === 1 ? "avaliação" : "avaliações"}</span></div>
    {storeWide && <p className="mt-2 text-xs text-slate-500">Depoimentos gerais de clientes da Lírio Doce; não são avaliações específicas deste produto.</p>}
    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{reviews.map((r) => <figure key={r.name + r.text} className="rounded-xl border border-slate-100 p-5"><Stars value={r.rating} size={14}/><blockquote className="mt-3 text-sm leading-6 text-slate-600">“{r.text}”</blockquote><figcaption className="mt-3 text-xs font-bold text-slate-800">{r.name}{r.city ? <span className="font-normal text-slate-500"> · {r.city}</span> : null}</figcaption></figure>)}</div>
  </section>;
}

export function MobileBuyBar({ slug, price, originalPrice }: { slug: string; price: number; originalPrice?: number | undefined }) {
  const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  return <div data-buy-bar className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-[#f0dca1] bg-background/95 px-4 py-3 backdrop-blur lg:hidden">
    <div className="min-w-0">{originalPrice && originalPrice > price ? <s className="block text-[11px] text-slate-400">{fmt(originalPrice)}</s> : null}<strong className="text-lg text-[#34213a]">{fmt(price)}</strong></div>
    <Button asChild variant="store" className="h-11 shrink-0 rounded-lg px-5 text-xs font-black uppercase"><Link to="/checkout/$slug" params={{ slug }}><ShoppingBag size={16}/>Comprar agora</Link></Button>
  </div>;
}
