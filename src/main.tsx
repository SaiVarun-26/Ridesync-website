import { createRoot, hydrateRoot } from "react-dom/client";
import { inject } from "@vercel/analytics";
import App from "./App";
import { primeExperience } from "./lib/experienceChunk";
import { getRoute } from "./lib/route";
import "./index.css";

// Vercel Web Analytics. Injects a deferred, non-blocking page-view tracker in
// production and no-ops in local development, so the intro timeline and WebGL
// experience are untouched.
inject();

// StrictMode is intentionally off: the intro owns WebGL contexts and a timeline
// that must start exactly once.
const container = document.getElementById("root")!;

if (!container.firstChild) {
  // Development, or a build without prerendering.
  createRoot(container).render(<App />);
} else if (getRoute() === "home") {
  // A prerendered route. The home page's story shell is loaded before hydration,
  // so the static HTML is kept as it is, hydration happens in a single pass and
  // the intro starts from its first frame exactly as before.
  import("@/components/Experience").then(({ default: Experience }) => {
    primeExperience(Experience);
    hydrateRoot(container, <App />);
  });
} else {
  // Privacy, Terms and FAQ never render the story shell, so they hydrate straight
  // away and never download Three.js.
  hydrateRoot(container, <App />);
}
