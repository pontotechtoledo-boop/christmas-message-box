import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { needsAnswer, readChoice, saveChoices, type Purpose } from "@/lib/consent";
import { startMetaPixel, trackMeta } from "@/lib/meta-pixel";

const PURPOSES: Purpose[] = ["analytics", "advertising"];
const OPEN_EVENT = "open-cookie-settings";
const POLICY_PATH = "/politica-de-privacidade";

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/** Permanent "Configurações de cookies" link for footers and error pages. */
export function CookieSettingsLink({ className }: { className?: string }) {
  return <button type="button" onClick={openCookieSettings} className={className ?? "block text-left hover:text-[#c72570]"}>Configurações de cookies</button>;
}

const btn = "flex-1 rounded-full px-5 py-3 text-xs font-black uppercase tracking-wider";

export function CookieConsent() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mode, setMode] = useState<"hidden" | "banner" | "settings">("hidden");
  const [choices, setChoices] = useState<Record<Purpose, boolean>>({ analytics: false, advertising: false });
  const panelRef = useRef<HTMLDivElement>(null);
  const gpc = typeof navigator !== "undefined" && (navigator as unknown as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
  const onPolicy = pathname === POLICY_PATH;

  useEffect(() => {
    void needsAnswer(PURPOSES).then((needed) => { if (needed) setMode("banner"); });
    const open = () => {
      setChoices({ analytics: readChoice("analytics") === "granted", advertising: readChoice("advertising") === "granted" });
      setMode("settings");
    };
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  // Meta Pixel page views on every navigation, only when advertising is allowed.
  useEffect(() => { void startMetaPixel().then((ok) => { if (ok) void trackMeta("PageView"); }); }, [pathname]);

  const visible = mode !== "hidden";
  const modal = visible && !onPolicy;
  useEffect(() => {
    if (!visible) return;
    const root = document.getElementById("store-root");
    if (modal) {
      root?.setAttribute("inert", "");
      document.body.style.overflow = "hidden";
      panelRef.current?.querySelector<HTMLElement>("button")?.focus();
    } else {
      document.body.style.paddingBottom = `${panelRef.current?.offsetHeight ?? 0}px`;
    }
    return () => { root?.removeAttribute("inert"); document.body.style.overflow = ""; document.body.style.paddingBottom = ""; };
  }, [visible, modal, mode]);

  if (!visible) return null;
  const all = (choice: "granted" | "denied") => { saveChoices({ analytics: choice, advertising: choice }); setMode("hidden"); };
  const save = () => { saveChoices({ analytics: choices.analytics ? "granted" : "denied", advertising: choices.advertising ? "granted" : "denied" }); setMode("hidden"); };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); return; }
    if (e.key !== "Tab" || !modal || !panelRef.current) return;
    const f = panelRef.current.querySelectorAll<HTMLElement>("button, a, input");
    const first = f[0]; const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
  };

  const panel = <div ref={panelRef} role="dialog" aria-modal={modal ? "true" : undefined} aria-labelledby="cookie-title" onKeyDown={onKeyDown}
    className={modal ? "w-full max-w-lg rounded-[1.5rem] border border-[#f0dca1] bg-white p-6 text-[#34213a] shadow-xl" : "fixed inset-x-0 bottom-0 z-50 border-t border-[#f0dca1] bg-white p-5 text-[#34213a] shadow-xl"}>
    <div className={modal ? "" : "mx-auto max-w-3xl"}>
      <h2 id="cookie-title" className="text-lg font-black">{mode === "settings" ? "Configurações de cookies" : "Sua privacidade"}</h2>
      {mode === "banner" ? <>
        <p className="mt-2 text-sm leading-6 text-[#625a67]">Contamos as visitas sem identificar você. Se aceitar, também medimos cliques e usamos cookies de publicidade para saber quais anúncios trazem visitas e compras. Isso nos ajuda a melhorar o site e medir nossa publicidade. <a href={POLICY_PATH} className="font-bold text-[#c72570] underline">Política de privacidade</a></p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={() => all("denied")} className={`${btn} bg-[#d92f78] text-white`}>Recusar tudo</button>
          <button type="button" onClick={() => all("granted")} className={`${btn} bg-[#d92f78] text-white`}>Aceitar tudo</button>
        </div>
        <button type="button" onClick={() => setMode("settings")} className="mt-3 w-full text-xs font-bold text-[#827985] underline">Configurações de cookies</button>
      </> : <>
        {gpc && <p className="mt-2 rounded-xl bg-[#fff6dc] p-3 text-xs text-[#625a67]">O sinal de privacidade do seu navegador está ativo, então a medição e a publicidade ficam desligadas.</p>}
        <ul className="mt-4 space-y-3 text-sm">
          <li className="rounded-xl border border-[#f0dca1] p-3"><b>Necessários</b><span className="ml-2 text-xs text-[#9a9098]">Sempre ativos</span><p className="mt-1 text-xs text-[#827985]">Mantêm o site, o carrinho e o login funcionando.</p></li>
          {([["analytics", "Medição, fornecida pela Lovable", "Contamos as visitas sem identificar você. Com isto ativo, também medimos cliques."], ["advertising", "Publicidade, fornecida pela Meta", "Mede quais anúncios trazem visitas e compras e ajuda a mostrar os anúncios a quem tem interesse."]] as const).map(([key, title, desc]) =>
            <li key={key} className="rounded-xl border border-[#f0dca1] p-3"><label className="flex items-center justify-between gap-3"><b>{title}</b>
              <input type="checkbox" role="switch" disabled={gpc} checked={!gpc && choices[key]} onChange={(e) => setChoices((c) => ({ ...c, [key]: e.target.checked }))} className="h-5 w-5 accent-[#d92f78]"/></label>
              <p className="mt-1 text-xs text-[#827985]">{desc}</p></li>)}
        </ul>
        <button type="button" onClick={save} className={`${btn} mt-5 w-full bg-[#d92f78] text-white`}>Salvar escolhas</button>
      </>}
    </div>
  </div>;

  return modal ? <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">{panel}</div> : panel;
}
