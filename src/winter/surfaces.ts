/**
 * Surfaces that can hold a very thin layer of snow: pill buttons, small
 * controls and horizontal dividers that already exist on the page.
 *
 * Everything here is read-only: the elements are only queried and measured.
 * No class, style, attribute or child is added to them.
 */
export interface Cap {
  /** Position along the top edge, 0..1 of the element width. */
  u: number;
  /** Radius of the resting speck, CSS pixels. */
  r: number;
  alpha: number;
  age: number;
  life: number;
  dying: boolean;
}

export interface Surface {
  el: Element;
  /** Viewport rectangle at `measuredScroll`. */
  top: number;
  left: number;
  width: number;
  height: number;
  measuredScroll: number;
  caps: Cap[];
}

/** Existing pill links/buttons, buttons, rules and full-width hairlines. */
const SELECTOR = 'a[class*="rounded-full"], button, hr, .h-px.w-full';
const MAX_SURFACES = 36;

export function collectSurfaces(): Surface[] {
  const out: Surface[] = [];
  const nodes = document.querySelectorAll<Element>(SELECTOR);
  for (const el of nodes) {
    if (out.length >= MAX_SURFACES) break;
    // Never put snow on the winter overlay's own controls.
    if (el.closest("[data-rs-winter]") || el.hasAttribute("data-rs-winter")) continue;
    out.push({ el, top: 0, left: 0, width: 0, height: 0, measuredScroll: 0, caps: [] });
  }
  return out;
}

export function measureSurfaces(list: Surface[], scroll: number): void {
  for (const s of list) {
    const r = s.el.getBoundingClientRect();
    s.top = r.top;
    s.left = r.left;
    s.width = r.width;
    s.height = r.height;
    s.measuredScroll = scroll;
  }
}
