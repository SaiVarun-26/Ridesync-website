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
import { docs, getDoc, type Doc, type FaqItem, type Paragraph } from "./config/legal";
import { site, socialFor } from "./config/site";

primeExperience(Experience);
primeDocumentPage(DocumentPage);

const ORIGIN = "https://ridesync-live.vercel.app";

/** Stable ids so every entity is described once and referenced elsewhere. */
const ORG_ID = `${ORIGIN}/#organization`;
const SITE_ID = `${ORIGIN}/#website`;
const APP_ID = `${ORIGIN}/#software`;

const home = {
  title: "RideSync: Motorcycle Group Ride App with Live Tracking",
  description:
    "Free, open-source Android app for motorcycle group rides. See every rider live on one map, follow a shared route and replay each ride.",
  path: "/",
  /** Date of the last real content change. Feeds the sitemap. */
  updated: "2026-12-28",
};

const publicDocs: Doc[] = Object.values(docs);

/** Indexable pages. The sitemap is written from this list. */
export const PAGES = [home, ...publicDocs].map(({ path, updated }) => ({ path, updated }));

/** Rendered to 404.html, which the host serves for unknown addresses. */
export const NOT_FOUND = "/404";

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
    alternateName: "RideSync Motorcycle Group Ride App",
    url: `${ORIGIN}/`,
    description: home.description,
    inLanguage: "en",
    publisher: { "@id": ORG_ID },
  };
}

const author = { "@type": "Person", name: site.founder, url: site.profileUrl };

/** The Android app this site presents: free, open source, Android only. */
function mobileApplication() {
  const screenshots = (docs.features.sections ?? []).flatMap((section) => section.figure ?? []);

  return {
    "@type": "MobileApplication",
    "@id": APP_ID,
    name: "RideSync",
    description:
      "RideSync is a free, open-source Android app for motorcycle group rides with live rider tracking, group navigation and ride summaries.",
    applicationCategory: "TravelApplication",
    applicationSubCategory: "Maps & Navigation",
    operatingSystem: "Android",
    softwareVersion: site.version,
    url: `${ORIGIN}/`,
    downloadUrl: `${ORIGIN}${site.apkUrl}`,
    installUrl: `${ORIGIN}${site.apkUrl}`,
    releaseNotes: site.changelogUrl,
    softwareHelp: { "@type": "CreativeWork", url: `${ORIGIN}${docs.faq.path}` },
    license: `${site.githubUrl}/blob/main/LICENSE`,
    isAccessibleForFree: true,
    featureList: (docs.features.sections ?? []).slice(0, 6).map((section) => section.heading),
    screenshot: screenshots.map((figure) => ({
      "@type": "ImageObject",
      url: `${ORIGIN}${figure.src}`,
      width: 738,
      height: 1600,
      caption: figure.alt,
    })),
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

/** Home > page, matching the "Back to RideSync" link on every document page. */
function breadcrumbs(doc: Doc) {
  return {
    "@type": "BreadcrumbList",
    "@id": `${ORIGIN}${doc.path}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "RideSync", item: `${ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: doc.navLabel, item: `${ORIGIN}${doc.path}` },
    ],
  };
}

/** The document page itself, with the extra properties its kind allows. */
function webPage(doc: Doc) {
  const url = `${ORIGIN}${doc.path}`;
  return {
    "@type": doc.faqs ? "FAQPage" : "WebPage",
    "@id": `${url}#webpage`,
    name: doc.metaTitle,
    description: doc.description,
    url,
    isPartOf: { "@id": SITE_ID },
    publisher: { "@id": ORG_ID },
    breadcrumb: { "@id": `${url}#breadcrumb` },
    primaryImageOfPage: { "@type": "ImageObject", url: `${ORIGIN}${socialFor(doc.path).image}` },
    dateModified: doc.updated,
    inLanguage: "en",
    ...(doc === docs.features ? { about: { "@id": APP_ID } } : {}),
    ...(doc.faqs
      ? { mainEntity: doc.faqs.flatMap((group) => group.items).map(faqEntity) }
      : {}),
  };
}

/** Article details for the guide: who wrote it, and when it last changed. */
function article(doc: Doc) {
  const url = `${ORIGIN}${doc.path}`;
  return {
    "@type": "Article",
    "@id": `${url}#article`,
    headline: doc.title,
    description: doc.description,
    image: [`${ORIGIN}${socialFor(doc.path).image}`],
    datePublished: "2026-12-28",
    dateModified: doc.updated,
    author,
    publisher: { "@id": ORG_ID },
    mainEntityOfPage: { "@id": `${url}#webpage` },
    inLanguage: "en",
  };
}

function structuredData(path: string) {
  const nodes: object[] = [organization(), website()];
  const doc = publicDocs.find((entry) => entry.path === path);

  if (doc) nodes.push(webPage(doc), breadcrumbs(doc));
  if (doc?.article) nodes.push(article(doc));
  if (path === home.path || doc === docs.features) nodes.push(mobileApplication());

  return [{ "@context": "https://schema.org", "@graph": nodes }];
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
  const doc = publicDocs.find((entry) => entry.path === path) ?? getDoc("notFound");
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
      url: `${ORIGIN}${meta.path}`,
      image: `${ORIGIN}${card.image}`,
      imageAlt: card.alt,
      // Escape `<` so the payload can never close the script tag early.
      jsonLd: structuredData(path).map((block) =>
        JSON.stringify(block).replace(/</g, "\\u003c"),
      ),
    },
  };
}
