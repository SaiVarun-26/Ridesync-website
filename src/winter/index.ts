/**
 * Winter overlay entry point.
 *
 * Mounted once, after the page has loaded, as a completely separate layer:
 * one canvas above everything and one toggle pill next to the header nav. It
 * reads the page but never changes the app: removing `src/winter` and the two
 * lines in `main.tsx` restores the original website exactly.
 */
import { experience, INTRO_DONE_EVENT } from "@/lib/experience";
import { WinterEngine } from "./engine";
import { createToggle } from "./ui";

const PREF_KEY = "ridesync:winter";
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

/** Stored choice, or null when the visitor has not chosen. */
function readPref(): boolean | null {
  try {
    const value = window.localStorage.getItem(PREF_KEY);
    if (value === "on") return true;
    if (value === "off") return false;
  } catch {
    // Storage can be blocked. Fall back to the seasonal default.
  }
  return null;
}

function writePref(on: boolean): void {
  try {
    window.localStorage.setItem(PREF_KEY, on ? "on" : "off");
  } catch {
    // Ignore: the toggle still works for this page view.
  }
}

/** Seasonal window: December 1 to January 5, local time. */
function inSeason(now = new Date()): boolean {
  const month = now.getMonth();
  return month === 11 || (month === 0 && now.getDate() <= 5);
}

let started = false;

export function startWinter(): void {
  if (started || typeof window === "undefined") return;
  started = true;

  // The overlay canvas. Fixed, above the page, and never a target for input.
  const canvas = document.createElement("canvas");
  canvas.className = "rs-winter-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.setAttribute("data-rs-winter", "");
  const cs = canvas.style;
  cs.position = "fixed";
  cs.top = "0";
  cs.left = "0";
  cs.width = "100%";
  cs.height = "100%";
  cs.pointerEvents = "none";
  cs.zIndex = "70";
  cs.contain = "strict";
  document.body.appendChild(canvas);

  const reducedQuery = window.matchMedia(REDUCED_QUERY);
  let reduced = reducedQuery.matches;
  const engine = new WinterEngine(canvas, { reduced });

  // The phone scene only exists on the home page. On it, winter waits for the
  // intro to finish, so the intro is seen exactly as it is without the overlay.
  const home = !!document.querySelector('[data-pose="hero"]');
  let open = !home || experience.introDone || reduced;
  let on = readPref() ?? (inSeason() && !reduced);

  const toggle = createToggle(() => setOn(!on, true));
  toggle.setOn(on);

  function setOn(next: boolean, persist: boolean): void {
    if (next === on) return;
    on = next;
    if (persist) writePref(on);
    toggle.setOn(on);
    if (!open) return;
    if (on) engine.start();
    else engine.stop();
  }

  /**
   * Places the pill left of the header navigation, on the same line as the
   * links. On a wide screen it keeps the nav's own 24px gap. On a narrow one it
   * centres itself in the free space between the logo and the nav, so it never
   * covers a link and never moves one.
   */
  const place = (): boolean => {
    const header = document.querySelector("header");
    const nav = header?.querySelector("nav");
    const brand = header?.querySelector('a[aria-label="RideSync home"]');
    if (!nav || !brand) return false;
    const navRect = nav.getBoundingClientRect();
    const brandRect = brand.getBoundingClientRect();
    if (!navRect.width || !navRect.height) return false;
    const width = toggle.el.offsetWidth || 36;
    const free = navRect.left - brandRect.right;
    const gap = free >= width + 48 ? 24 : Math.max(6, (free - width) / 2);
    const vw = document.documentElement.clientWidth || window.innerWidth;
    toggle.el.style.right = `${Math.max(8, Math.round(vw - navRect.left + gap))}px`;
    toggle.el.style.top = `${Math.round(navRect.top + navRect.height / 2)}px`;
    return true;
  };

  const reveal = (): void => {
    if (place()) toggle.setReady(true);
    else window.setTimeout(() => place() && toggle.setReady(true), 400);
  };

  // The header rises into place when the intro ends, so follow it for a moment.
  const settle = (): void => {
    for (const delay of [0, 350, 900, 1600, 2400]) window.setTimeout(place, delay);
  };

  /** Let the page settle, then fade the snow in. */
  const begin = (): void => {
    window.setTimeout(() => {
      if (on && open) engine.start();
    }, 1200);
  };

  const openGate = (): void => {
    open = true;
    reveal();
    settle();
    if (on) begin();
  };

  if (open) {
    reveal();
    settle();
    if (on) begin();
  } else {
    window.addEventListener(INTRO_DONE_EVENT, openGate, { once: true });
  }

  let resizeTimer = 0;
  const onResize = (): void => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (open) place();
    }, 180);
  };
  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", onResize);

  // Reduced motion: the engine slows and thins out; an automatic seasonal
  // start stays off. A choice the visitor made is always kept.
  const onReduced = (): void => {
    reduced = reducedQuery.matches;
    engine.setReduced(reduced);
    const want = readPref() ?? (inSeason() && !reduced);
    setOn(want, false);
  };
  reducedQuery.addEventListener("change", onReduced);
}
