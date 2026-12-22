/**
 * The ❄ Winter toggle. A fixed pill that sits in the header's top-right
 * navigation, placed next to the existing Download button. It is a separate
 * element: the header component is not changed and the pill never joins its
 * layout, so nothing shifts.
 */
const STYLE_ID = "rs-winter-toggle-style";

const FLAKE_SVG =
  '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" ' +
  'stroke-width="1.5" stroke-linecap="round" aria-hidden="true" focusable="false">' +
  '<path d="M12 2.4v19.2M3.7 7.2l16.6 9.6M20.3 7.2L3.7 16.8"/>' +
  '<path d="M9.6 4.9 12 7.2l2.4-2.3M9.6 19.1 12 16.8l2.4 2.3" opacity=".8"/>' +
  "</svg>";

// Same design language as the header: pill, faint border, Inter, expo ease.
const CSS = `
.rs-winter-toggle{
  position:fixed;z-index:80;right:24px;top:40px;
  display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 13px;
  border:1px solid rgba(255,255,255,.12);border-radius:999px;
  background:rgba(255,255,255,.04);color:rgba(255,255,255,.66);
  font-family:var(--font-sans,"Inter",system-ui,sans-serif);
  font-size:13px;font-weight:500;letter-spacing:-.01em;line-height:1;
  cursor:pointer;pointer-events:auto;
  -webkit-tap-highlight-color:transparent;user-select:none;
  -webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);
  opacity:0;visibility:hidden;transform:translateY(calc(-50% + 6px)) scale(.96);
  transition:opacity .6s var(--ease-expo,cubic-bezier(.16,1,.3,1)),
    transform .6s var(--ease-expo,cubic-bezier(.16,1,.3,1)),
    background-color .45s ease,border-color .45s ease,color .45s ease,box-shadow .45s ease;
}
.rs-winter-toggle.is-ready{opacity:1;visibility:visible;transform:translateY(-50%) scale(1);}
.rs-winter-toggle.is-ready:hover{
  border-color:rgba(255,255,255,.28);color:#fff;background:rgba(255,255,255,.08);
  transform:translateY(calc(-50% - 1px)) scale(1.02);
  box-shadow:0 10px 24px -12px rgba(0,0,0,.9);
}
.rs-winter-toggle.is-ready:active{transform:translateY(-50%) scale(.97);}
.rs-winter-toggle:focus-visible{outline:2px solid rgba(255,255,255,.7);outline-offset:4px;}
.rs-winter-toggle.is-on{
  color:#fff;border-color:rgba(176,124,255,.38);background:rgba(124,77,255,.16);
}
.rs-winter-toggle.is-on.is-ready:hover{
  background:rgba(124,77,255,.24);border-color:rgba(176,124,255,.55);
  box-shadow:0 10px 28px -14px rgba(124,77,255,.7);
}
.rs-winter-icon{display:inline-flex;width:14px;height:14px;}
.rs-winter-toggle.is-on .rs-winter-icon{color:#c9b3ff;animation:rs-winter-turn 18s linear infinite;}
@keyframes rs-winter-turn{to{transform:rotate(360deg);}}
.rs-winter-label{display:inline-block;}
@media (max-width:639px){
  .rs-winter-toggle{padding:0 10px;height:30px;gap:0;}
  .rs-winter-label{display:none;}
}
@media (prefers-reduced-motion:reduce){
  .rs-winter-toggle{transition:none !important;}
  .rs-winter-toggle.is-on .rs-winter-icon{animation:none !important;}
}
`;

export interface WinterToggle {
  el: HTMLButtonElement;
  setOn(on: boolean): void;
  setReady(ready: boolean): void;
  destroy(): void;
}

export function createToggle(onClick: () => void): WinterToggle {
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  const el = document.createElement("button");
  el.type = "button";
  el.className = "rs-winter-toggle";
  el.setAttribute("data-rs-winter", "");
  el.setAttribute("aria-label", "Winter mode");
  el.setAttribute("aria-pressed", "false");
  el.innerHTML =
    `<span class="rs-winter-icon">${FLAKE_SVG}</span>` +
    '<span class="rs-winter-label">Winter</span>';

  const click = (event: MouseEvent) => {
    event.preventDefault();
    onClick();
  };
  el.addEventListener("click", click);
  document.body.appendChild(el);

  return {
    el,
    setOn(on) {
      el.classList.toggle("is-on", on);
      el.setAttribute("aria-pressed", on ? "true" : "false");
    },
    setReady(ready) {
      el.classList.toggle("is-ready", ready);
    },
    destroy() {
      el.removeEventListener("click", click);
      el.remove();
    },
  };
}
