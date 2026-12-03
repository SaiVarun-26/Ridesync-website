/**
 * Tiny path router. The site is prerendered to static HTML, so this decides what
 * a route renders both at build time and in the browser.
 */
export type Route = "home" | "privacy" | "terms" | "faq";

/** Set by the prerenderer before it renders, so the build emits the right route. */
let prerenderedPath: string | null = null;

export function setPrerenderPath(path: string | null) {
  prerenderedPath = path;
}

export function getRoute(): Route {
  const current =
    prerenderedPath ?? (typeof window === "undefined" ? "/" : window.location.pathname);
  const path = current.replace(/\/+$/, "").toLowerCase();
  if (path === "/privacy") return "privacy";
  if (path === "/terms") return "terms";
  if (path === "/faq") return "faq";
  return "home";
}
