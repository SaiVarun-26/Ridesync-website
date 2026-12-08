import type { ComponentType } from "react";
import type { DocKey } from "@/config/legal";

type DocumentComponent = ComponentType<{ page: DocKey }>;

let loaded: DocumentComponent | null = null;

/**
 * Hands App a document page that is already in memory. The prerenderer primes it
 * with a static import, and the browser primes it right before hydrating a
 * document route, so those pages hydrate in one pass instead of suspending back
 * to an empty fallback. The home page never downloads this chunk.
 */
export function primeDocumentPage(component: DocumentComponent) {
  loaded = component;
}

/** The document page if it is already in memory, otherwise null (App goes lazy). */
export function primedDocumentPage(): DocumentComponent | null {
  return loaded;
}

/** Lazy loader for document pages, reusing the primed module when present. */
export function loadDocumentPage(): Promise<{ default: DocumentComponent }> {
  return import("@/pages/DocumentPage").then((mod) => ({
    default: (loaded ??= mod.default),
  }));
}
