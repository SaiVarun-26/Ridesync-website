import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import { primeExperience } from "./lib/experienceChunk";
import { primeDocumentPage } from "./lib/documentChunk";
import { getRoute } from "./lib/route";
import "./index.css";

// Vercel Web Analytics. Loaded after the page has painted, as its own chunk, so
// neither the intro timeline nor the first-screen JavaScript waits for it.
const loadAnalytics = () =>
  import("@vercel/analytics")
    .then(({ inject }) => inject())
    .catch(() => {});
if (document.readyState === "complete") loadAnalytics();
else window.addEventListener("load", loadAnalytics, { once: true });

// Seasonal winter overlay. A separate, self-mounting layer that sits above the
// site: it reads no app state and changes none, and it loads after the page so
// it never competes with the first screen. Remove these lines and the site runs
// exactly as it did before.
const loadWinter = () =>
  import("./winter")
    .then((m) => m.startWinter())
    .catch(() => {});
if (document.readyState === "complete") loadWinter();
else window.addEventListener("load", loadWinter, { once: true });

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
  import("@/pages/DocumentPage").then(({ default: DocumentPage }) => {
    primeDocumentPage(DocumentPage);
    hydrateRoot(container, <App />);
  });
}
