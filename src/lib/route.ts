/**
 * Tiny path router. The site is prerendered to static HTML, so this decides what
 * a route renders both at build time and in the browser.
 */
export type Route = "home" | "features" | "guide" | "faq" | "privacy" | "terms" | "notFound";

const routes: Record<string, Route> = {
  "": "home",
  "/index.html": "home",
  "/features": "features",
  "/group-riding-guide": "guide",
  "/faq": "faq",
  "/privacy": "privacy",
  "/terms": "terms",
};

/** Set by the prerenderer before it renders, so the build emits the right route. */
let prerenderedPath: string | null = null;

export function setPrerenderPath(path: string | null) {
  prerenderedPath = path;
}

export function getRoute(): Route {
  const current =
    prerenderedPath ?? (typeof window === "undefined" ? "/" : window.location.pathname);
  return routes[current.replace(/\/+$/, "")] ?? "notFound";
}
