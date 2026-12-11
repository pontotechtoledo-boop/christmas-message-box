import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getRecentPurchase, type RecentPurchase } from "@/lib/recent-purchase.functions";

export function RecentPurchaseNotice() {
  const load = useServerFn(getRecentPurchase);
  const [purchase, setPurchase] = useState<RecentPurchase>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    void load().then((result) => { if (active) setPurchase(result); }).catch(() => {});
    return () => { active = false; };
  }, [load]);

  if (!purchase || dismissed) return null;
  return <aside aria-live="polite" className="fixed left-3 right-3 top-20 z-30 mx-auto flex max-w-sm items-start gap-3 rounded-xl border border-[#f0dca1] bg-white/95 p-3 shadow-lg backdrop-blur sm:left-5 sm:right-auto">
    <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#ffe0eb] text-lg">🛍️</span>
    <p className="min-w-0 flex-1 text-xs leading-5 text-[#514958]"><strong className="font-bold text-[#34213a]">{purchase.buyerLabel} comprou</strong> {purchase.productName}.</p>
    <button type="button" onClick={() => setDismissed(true)} aria-label="Fechar aviso de compra" className="shrink-0 text-sm text-slate-400 hover:text-slate-700">×</button>
  </aside>;
}
