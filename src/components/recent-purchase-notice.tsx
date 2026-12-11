import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getRecentPurchase } from "@/lib/recent-purchase.functions";

export function RecentPurchaseNotice() {
  const load = useServerFn(getRecentPurchase);
  const [hasRecentPurchase, setHasRecentPurchase] = useState(false);
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState("Uma pessoa acabou de comprar.");
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioUnlockedRef = useRef(false);

  useEffect(() => {
    let active = true;
    let showTimer: ReturnType<typeof setTimeout> | undefined;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let nextTimer: ReturnType<typeof setTimeout> | undefined;

    const unlockAudio = () => {
      if (audioUnlockedRef.current) return;
      try {
        const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) return;
        const context = new AudioContextClass();
        audioContextRef.current = context;
        void context.resume();
        audioUnlockedRef.current = true;
      } catch {
        // Sound is optional; the notice still works if audio is unavailable.
      }
    };

    const playChime = () => {
      const context = audioContextRef.current;
      if (!audioUnlockedRef.current || !context || context.state !== "running") return;
      try {
        const now = context.currentTime;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(880, now);
        oscillator.frequency.setValueAtTime(1174.66, now + 0.09);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.075, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(now);
        oscillator.stop(now + 0.34);
      } catch {
        // Ignore browser audio errors.
      }
    };

    const scheduleNext = () => {
      nextTimer = setTimeout(() => {
        if (!active) return;
        setMessage(Math.random() < 0.5 ? "Um cliente acabou de comprar." : "Uma pessoa acabou de comprar.");
        setVisible(true);
        playChime();
        hideTimer = setTimeout(() => {
          if (!active) return;
          setVisible(false);
          scheduleNext();
        }, 5200);
      }, 10000);
    };

    const onFirstInteraction = () => unlockAudio();
    window.addEventListener("pointerdown", onFirstInteraction, { once: true });
    window.addEventListener("keydown", onFirstInteraction, { once: true });

    void load().then((result) => {
      if (!active || !result) return;
      setHasRecentPurchase(true);
      showTimer = setTimeout(() => {
        if (!active) return;
        setVisible(true);
        playChime();
        hideTimer = setTimeout(() => {
          if (!active) return;
          setVisible(false);
          scheduleNext();
        }, 5200);
      }, 4500);
    }).catch(() => {});

    return () => {
      active = false;
      if (showTimer) clearTimeout(showTimer);
      if (hideTimer) clearTimeout(hideTimer);
      if (nextTimer) clearTimeout(nextTimer);
      window.removeEventListener("pointerdown", onFirstInteraction);
      window.removeEventListener("keydown", onFirstInteraction);
      void audioContextRef.current?.close();
    };
  }, [load]);

  if (!hasRecentPurchase || !visible) return null;
  return (
    <aside
      aria-live="polite"
      aria-label="Notificação de compra recente"
      className="fixed left-3 right-3 top-20 z-50 mx-auto flex w-[calc(100vw-24px)] max-w-[340px] items-center gap-3 rounded-xl border border-[#f0dca1] bg-white/95 p-3 shadow-lg backdrop-blur animate-in fade-in slide-in-from-top-2 duration-300 sm:left-5 sm:right-auto"
    >
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#ffe0eb] text-lg">🛍️</span>
      <p className="min-w-0 flex-1 text-sm font-semibold leading-5 text-[#34213a]">{message}</p>
    </aside>
  );
}
