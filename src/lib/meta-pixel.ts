// Meta Pixel, loaded only when the visitor's advertising choice allows it (see src/lib/consent.ts).
import { canTrack, onConsentChange } from "./consent";

export const META_PIXEL_ID = "1184345067399433";

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[];
  push: Fbq;
  loaded: boolean;
  version: string;
};
type PixelWindow = Window & { fbq?: Fbq; _fbq?: Fbq };

let initialized = false;
let allowed = false;

function install() {
  const w = window as PixelWindow;
  if (!w.fbq) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, args);
      else fbq.queue.push(args);
    } as Fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.queue = [];
    w.fbq = fbq;
    if (!w._fbq) w._fbq = fbq;
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(s);
  }
  if (!initialized) {
    w.fbq?.("init", META_PIXEL_ID, {}, { agent: "lovable" });
    initialized = true;
  }
}

async function refresh() {
  allowed = await canTrack("advertising");
  const w = window as PixelWindow;
  if (allowed) {
    install();
    w.fbq?.("consent", "grant");
  } else if (w.fbq) {
    w.fbq("consent", "revoke");
  }
  return allowed;
}

let ready: Promise<boolean> | null = null;
/** Starts the pixel once on the client; returns whether tracking is allowed. */
export function startMetaPixel(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (!ready) {
    ready = refresh();
    onConsentChange(() => { ready = refresh(); });
  }
  return ready;
}

/** Sends a standard event only when advertising tracking is permitted; refused events are dropped, never replayed. */
export async function trackMeta(event: string, params?: Record<string, unknown>, eventId?: string) {
  if (!(await startMetaPixel())) return;
  const fbq = (window as PixelWindow).fbq;
  if (eventId) fbq?.("track", event, params ?? {}, { eventID: eventId });
  else fbq?.("track", event, params ?? {});
}
