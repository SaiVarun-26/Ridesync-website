/**
 * Build-time renderer. `scripts/prerender.mjs` bundles this file with Vite,
 * renders each public route to HTML and writes it into the static build, so every
 * URL ships real markup instead of an empty `<div id="root">`.
 *
 * The story shell is imported statically and primed here, which is the only
 * difference from the browser: `components/Experience` (and with it the intro,
 * Lenis, GSAP and the Three.js canvas) renders its normal markup, and every
 * animation still starts from its own `useEffect` after hydration.
 */
import { renderToString } from "react-dom/server";
import App from "./App";
import Experience from "./components/Experience";
import { primeExperience } from "./lib/experienceChunk";
import { setPrerenderPath } from "./lib/route";
import { docs, type FaqItem, type Paragraph } from "./config/legal";
import { site } from "./config/site";

primeExperience(Experience);

const ORIGIN = "https://ridesync-live.vercel.app";

const home = {
  title: "RideSync | Ride Together. Stay Together.",
  description:
    "RideSync is an open-source Flutter application for motorcycle group rides with live location sharing, intelligent route tracking, and ride summaries.",
  path: "/",
};

export const ROUTES = ["/", "/privacy", "/terms", "/faq"] as const;

/** Flattens a paragraph (plain string or linked fragments) to its text. */
function plain(body: Paragraph): string {
  return typeof body === "string" ? body : body.map((part) => part.t).join("");
}

function faqEntity(item: FaqItem) {
  return {
    "@type": "Question",
    name: item.q,
    acceptedAnswer: { "@type": "Answer", text: plain(item.a) },
  };
}

function structuredData(path: string) {
  const url = `${ORIGIN}${path}`;

  if (path === "/") {
    return [
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "RideSync",
        applicationCategory: "TravelApplication",
        operatingSystem: "Android",
        url: `${ORIGIN}/`,
        downloadUrl: site.apkUrl,
        description: home.description,
        author: { "@type": "Person", name: site.author },
        sameAs: [site.githubUrl],
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
    ];
  }

  if (path === "/faq") {
    return [
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        url,
        mainEntity: (docs.faq.faqs ?? []).map(faqEntity),
      },
    ];
  }

  const doc = path === "/terms" ? docs.terms : docs.privacy;
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: doc.metaTitle,
      description: doc.description,
      url,
      isPartOf: { "@type": "WebSite", name: "RideSync", url: `${ORIGIN}/` },
    },
  ];
}

export interface RouteHead {
  title: string;
  description: string;
  url: string;
  /** Serialised JSON-LD blocks, ready to drop into the document head. */
  jsonLd: string[];
}

/** Title and description for a route: the home copy, or the document's own meta. */
function metaFor(path: string) {
  if (path === home.path) return home;
  const doc = path === "/terms" ? docs.terms : path === "/faq" ? docs.faq : docs.privacy;
  return { title: doc.metaTitle, description: doc.description, path: doc.path };
}

export function renderRoute(path: string): { html: string; head: RouteHead } {
  const meta = metaFor(path);

  setPrerenderPath(path);
  const html = renderToString(<App />);

  return {
    html,
    head: {
      title: meta.title,
      description: meta.description,
      url: `${ORIGIN}${meta.path === "/" ? "/" : meta.path}`,
      // Escape `<` so the payload can never close the script tag early.
      jsonLd: structuredData(path).map((block) =>
        JSON.stringify(block).replace(/</g, "\\u003c"),
      ),
    },
  };
}
