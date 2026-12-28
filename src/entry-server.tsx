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
import DocumentPage from "./pages/DocumentPage";
import { primeExperience } from "./lib/experienceChunk";
import { primeDocumentPage } from "./lib/documentChunk";
import { setPrerenderPath } from "./lib/route";
import { docs, type FaqItem, type Paragraph } from "./config/legal";
import { site, socialFor } from "./config/site";

primeExperience(Experience);
primeDocumentPage(DocumentPage);

const ORIGIN = "https://ridesync-live.vercel.app";

/** Stable ids so every entity is described once and referenced elsewhere. */
const ORG_ID = `${ORIGIN}/#organization`;
const SITE_ID = `${ORIGIN}/#website`;
const APP_ID = `${ORIGIN}/#software`;

const home = {
  title: "RideSync | Motorcycle Group Ride Tracking & Navigation",
  description:
    "RideSync is an open-source Flutter app for motorcycle group rides. Track riders live on one map, follow group navigation and review every ride.",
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

/** The project itself: who builds it, how to reach them, and its logo. */
function organization() {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: "RideSync",
    url: `${ORIGIN}/`,
    description: home.description,
    email: site.email,
    logo: {
      "@type": "ImageObject",
      url: `${ORIGIN}/ridesync_logo.webp`,
      width: 991,
      height: 991,
      caption: "RideSync logo",
    },
    founder: { "@type": "Person", name: site.founder, url: site.profileUrl },
    sameAs: [site.githubUrl, site.profileUrl, site.linkedinUrl],
  };
}

/** The site as a whole, published by the organization above. */
function website() {
  return {
    "@type": "WebSite",
    "@id": SITE_ID,
    name: "RideSync",
    url: `${ORIGIN}/`,
    description: home.description,
    inLanguage: "en",
    publisher: { "@id": ORG_ID },
  };
}

/** The Android app this site presents: free, open source, Android only. */
function softwareApplication() {
  const author = { "@type": "Person", name: site.founder, url: site.profileUrl };

  return {
    "@type": "SoftwareApplication",
    "@id": APP_ID,
    name: "RideSync",
    description:
      "RideSync is an open-source Flutter application for motorcycle group rides featuring live rider tracking, route synchronization and ride summaries.",
    applicationCategory: "NavigationApplication",
    applicationSubCategory: "Maps & Navigation",
    operatingSystem: "Android",
    softwareVersion: site.version,
    url: `${ORIGIN}/`,
    downloadUrl: `${ORIGIN}${site.apkUrl}`,
    author,
    creator: author,
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": SITE_ID },
    sameAs: [site.githubUrl],
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
    },
  };
}

function graph(...nodes: object[]) {
  return [{ "@context": "https://schema.org", "@graph": nodes }];
}

function structuredData(path: string) {
  const url = `${ORIGIN}${path}`;

  if (path === "/") {
    return graph(organization(), website(), softwareApplication());
  }

  if (path === "/faq") {
    return graph(organization(), website(), {
      "@type": "FAQPage",
      "@id": `${url}#webpage`,
      name: docs.faq.metaTitle,
      description: docs.faq.description,
      url,
      isPartOf: { "@id": SITE_ID },
      publisher: { "@id": ORG_ID },
      inLanguage: "en",
      mainEntity: (docs.faq.faqs ?? []).flatMap((group) => group.items).map(faqEntity),
    });
  }

  const doc = path === "/terms" ? docs.terms : docs.privacy;
  return graph(organization(), website(), {
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    name: doc.metaTitle,
    description: doc.description,
    url,
    isPartOf: { "@id": SITE_ID },
    publisher: { "@id": ORG_ID },
    inLanguage: "en",
  });
}

export interface RouteHead {
  title: string;
  description: string;
  url: string;
  /** Absolute social preview image and its accessible description. */
  image: string;
  imageAlt: string;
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
  const card = socialFor(meta.path);

  setPrerenderPath(path);
  const html = renderToString(<App />);

  return {
    html,
    head: {
      title: meta.title,
      description: meta.description,
      url: `${ORIGIN}${meta.path === "/" ? "/" : meta.path}`,
      image: `${ORIGIN}${card.image}`,
      imageAlt: card.alt,
      // Escape `<` so the payload can never close the script tag early.
      jsonLd: structuredData(path).map((block) =>
        JSON.stringify(block).replace(/</g, "\\u003c"),
      ),
    },
  };
}
