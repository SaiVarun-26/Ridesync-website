/**
 * Static prerendering. Runs after `vite build`.
 *
 * 1. Bundles src/entry-server.tsx for Node with the same aliases the app uses.
 * 2. Renders each public route with react-dom/server.
 * 3. Writes real HTML per route into dist, with that route's title, description,
 *    canonical, Open Graph tags, JSON-LD and resource hints.
 * 4. Writes 404.html, which the host serves for unknown addresses, and
 *    sitemap.xml, so the sitemap always lists exactly the pages that exist.
 *
 * The client bundle is untouched: the same `main.tsx` hydrates the markup in
 * place, so the intro, GSAP timelines, ScrollTrigger, Lenis and Three.js all run
 * exactly as they do in the plain SPA build.
 */
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const dist = path.join(root, "dist");
const ssrDir = path.join(root, "dist-ssr");

await build({
  configFile: false,
  root,
  logLevel: "warn",
  resolve: { alias: { "@": path.join(root, "src") } },
  plugins: [react()],
  build: {
    ssr: "src/entry-server.tsx",
    outDir: "dist-ssr",
    emptyOutDir: true,
    minify: false,
    sourcemap: false,
    rollupOptions: {
      output: { entryFileNames: "entry-server.js", chunkFileNames: "chunks/[name]-[hash].js" },
    },
  },
});

const { PAGES, NOT_FOUND, renderRoute } = await import(
  pathToFileURL(path.join(ssrDir, "entry-server.js")).href
);

const template = await readFile(path.join(dist, "index.html"), "utf8");
if (!template.includes('<div id="root"></div>')) {
  throw new Error("dist/index.html has no empty #root to prerender into.");
}

const ORIGIN = "https://ridesync-live.vercel.app";

// The page's own script, found through main.tsx's dynamic imports. Hinting it in
// the HTML saves the round trip of discovering it only after main.tsx has run.
const manifestDir = path.join(dist, ".vite");
const manifest = JSON.parse(await readFile(path.join(manifestDir, "manifest.json"), "utf8"));
await rm(manifestDir, { recursive: true, force: true });

function pageScripts(source) {
  const files = new Set();
  const visit = (key) => {
    const chunk = manifest[key];
    if (!chunk) throw new Error(`The build has no chunk for ${key}.`);
    if (chunk.isEntry || files.has(chunk.file)) return;
    files.add(chunk.file);
    chunk.imports?.forEach(visit);
  };
  visit(source);
  return [...files];
}

const escapeHtml = (value) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const attrEscape = (key) => key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Replaces one meta/link tag in the built template, failing loudly if it moved. */
function replaceTag(html, pattern, replacement, label) {
  if (!pattern.test(html)) throw new Error(`index.html is missing the ${label} tag.`);
  return html.replace(pattern, replacement);
}

function renderPage(template, { html, head }, { hints, noindex = false }) {
  let page = template;

  page = replaceTag(page, /<title>[^<]*<\/title>/, `<title>${escapeHtml(head.title)}</title>`, "title");

  const canonical = `<link rel="canonical" href="${escapeHtml(head.url)}" />`;
  page = replaceTag(
    page,
    /<link rel="canonical" href="[^"]*"\s*\/>/,
    canonical,
    "canonical",
  );

  const metas = [
    ["name", "description", head.description],
    ["property", "og:title", head.title],
    ["property", "og:description", head.description],
    ["property", "og:url", head.url],
    ["property", "og:image", head.image],
    ["property", "og:image:secure_url", head.image],
    ["property", "og:image:alt", head.imageAlt],
    ["name", "twitter:title", head.title],
    ["name", "twitter:description", head.description],
    ["name", "twitter:image", head.image],
    ["name", "twitter:image:alt", head.imageAlt],
  ];

  for (const [attr, key, content] of metas) {
    const pattern = new RegExp(`<meta\\s+${attr}="${attrEscape(key)}"[^>]*>`);
    page = replaceTag(
      page,
      pattern,
      `<meta ${attr}="${key}" content="${escapeHtml(content)}" />`,
      `${attr}="${key}"`,
    );
  }

  // Language alternates point at the page itself: the site ships one language.
  page = page.replace(
    /<link\s+rel="alternate"\s+hreflang="(en|x-default)"\s+href="[^"]*"\s*\/>/g,
    (_match, lang) => `<link rel="alternate" hreflang="${lang}" href="${escapeHtml(head.url)}" />`,
  );

  // Hints go right after the viewport tag. Scripts the template already loads are
  // skipped, so nothing is requested or listed twice.
  const fresh = hints.filter((hint) => !page.includes(hint));
  page = replaceTag(
    page,
    /(<meta name="viewport"[^>]*>)/,
    `$1${fresh.map((hint) => `\n    ${hint}`).join("")}`,
    "viewport",
  );

  // The 404 page describes no address, so it claims no canonical, language
  // alternate or structured data, and asks not to be indexed.
  if (noindex) {
    page = replaceTag(
      page,
      /<meta name="robots"[^>]*>/,
      '<meta name="robots" content="noindex, follow" />',
      "robots",
    );
    page = page
      .replace(/\s*<link rel="canonical"[^>]*>/, "")
      .replace(/\s*<!-- English-only site[\s\S]*?-->/, "")
      .replace(/\s*<link rel="alternate" hreflang="[^"]*"[^>]*>/g, "")
      .replace(/\s*<meta property="og:url"[^>]*>/, "");
    return replaceTag(page, /<div id="root"><\/div>/, () => `<div id="root">${html}</div>`, "#root");
  }

  const jsonLd = head.jsonLd
    .map((block) => `    <script type="application/ld+json">${block}</script>`)
    .join("\n");
  page = replaceTag(page, /<\/head>/, `${jsonLd}\n  </head>`, "head end");

  return replaceTag(page, /<div id="root"><\/div>/, () => `<div id="root">${html}</div>`, "#root");
}

const modulePreload = (file) => `<link rel="modulepreload" crossorigin href="/${file}">`;
const documentHints = pageScripts("src/pages/DocumentPage.tsx").map(modulePreload);
const homeHints = [
  '<link rel="preload" as="image" href="/ridesync_logo.webp" type="image/webp" fetchpriority="high" />',
  ...pageScripts("src/components/Experience.tsx").map(modulePreload),
];

const sitemap = [];

for (const { path: route, updated } of PAGES) {
  const page = renderPage(template, renderRoute(route), {
    hints: route === "/" ? homeHints : documentHints,
  });
  // Flat files (/privacy -> dist/privacy.html) are resolved by Vercel and by
  // vite preview without a catch-all fallback, so no route is ever served the
  // wrong page.
  const out =
    route === "/" ? path.join(dist, "index.html") : path.join(dist, `${route.slice(1)}.html`);
  await writeFile(out, page);
  console.log(`  prerendered ${route} -> ${path.relative(root, out)}`);

  // Screenshots are listed with their page, so image search can find them.
  const images = [...page.matchAll(/<img[^>]*\ssrc="(\/assets\/[^"]+)"/g)].map((match) => match[1]);
  sitemap.push(
    [
      "  <url>",
      `    <loc>${ORIGIN}${route}</loc>`,
      `    <lastmod>${updated}</lastmod>`,
      ...[...new Set(images)].map(
        (src) => `    <image:image><image:loc>${ORIGIN}${src}</image:loc></image:image>`,
      ),
      "  </url>",
    ].join("\n"),
  );
}

await writeFile(
  path.join(dist, "404.html"),
  renderPage(template, renderRoute(NOT_FOUND), { hints: documentHints, noindex: true }),
);
console.log("  prerendered 404 -> dist/404.html");

await writeFile(
  path.join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${sitemap.join("\n")}
</urlset>
`,
);
console.log(`  wrote sitemap.xml (${sitemap.length} pages)`);

await rm(ssrDir, { recursive: true, force: true });
