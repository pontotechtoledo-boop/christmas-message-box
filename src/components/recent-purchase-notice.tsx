import { useEffect, useRef, useState } from "react";

const NOTICE_DURATION_MS = 5200;

export function RecentPurchaseNotice() {
  const [visible, setVisible] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioUnlockedRef = useRef(false);

  useEffect(() => {
    let active = true;
    const showTimer = setTimeout(() => {
      if (active) setVisible(true);
    }, 1200);
    const hideTimer = setTimeout(() => {
      if (active) setVisible(false);
    }, 1200 + NOTICE_DURATION_MS);

    const unlockAudio = () => {
      if (audioUnlockedRef.current) return;
      try {
        const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) return;
        audioContextRef.current = new AudioContextClass();
        void audioContextRef.current.resume();
        audioUnlockedRef.current = true;
      } catch {
        // Sound is optional.
      }
    };
    window.addEventListener("pointerdown", unlockAudio, { once: true });
    window.addEventListener("keydown", unlockAudio, { once: true });

    return () => {
      active = false;
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
      void audioContextRef.current?.close();
    };
  }, []);

  if (!visible) return null;
  return (
    <aside
      aria-live="polite"
      aria-label="Notificação de compras nas últimas 24 horas"
      className="fixed left-3 right-3 top-20 z-50 mx-auto flex w-[calc(100vw-24px)] max-w-[340px] items-center gap-3 rounded-xl border border-[#f0dca1] bg-white/95 p-3 shadow-lg backdrop-blur animate-in fade-in slide-in-from-top-2 duration-300 sm:left-5 sm:right-auto"
    >
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#ffe0eb] text-lg">🛍️</span>
      <p className="min-w-0 flex-1 text-sm font-semibold leading-5 text-[#34213a]">64 pessoas compraram nossos produtos nas últimas 24 horas.</p>
    </aside>
  );
}
