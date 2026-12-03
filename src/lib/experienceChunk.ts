import type { ComponentType, ReactNode } from "react";

type ExperienceComponent = ComponentType<{ children: ReactNode }>;

let loaded: ExperienceComponent | null = null;

/**
 * Hands App a story shell that is already in memory. The prerenderer primes it
 * with a static import, and the browser primes it right before hydration, so the
 * prerendered home page hydrates in one pass instead of suspending back to the
 * empty fallback.
 */
export function primeExperience(component: ExperienceComponent) {
  loaded = component;
}

/** The story shell if it is already in memory, otherwise null (App goes lazy). */
export function primedExperience(): ExperienceComponent | null {
  return loaded;
}

/** Lazy loader for the story shell, reusing the primed module when present. */
export function loadExperience(): Promise<{ default: ExperienceComponent }> {
  return import("@/components/Experience").then((mod) => ({
    default: (loaded ??= mod.default),
  }));
}
