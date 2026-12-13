/**
 * Static prerendering. Runs after `vite build`.
 *
 * 1. Bundles src/entry-server.tsx for Node with the same aliases the app uses.
 * 2. Renders each public route with react-dom/server.
 * 3. Writes real HTML per route into dist, with that route's title, description,
 *    canonical, Open Graph tags and JSON-LD.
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

const { ROUTES, renderRoute } = await import(
  pathToFileURL(path.join(ssrDir, "entry-server.js")).href
);

const template = await readFile(path.join(dist, "index.html"), "utf8");
if (!template.includes('<div id="root"></div>')) {
  throw new Error("dist/index.html has no empty #root to prerender into.");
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

function renderPage(template, { html, head }) {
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

  const jsonLd = head.jsonLd
    .map((block) => `    <script type="application/ld+json">${block}</script>`)
    .join("\n");
  page = replaceTag(page, /<\/head>/, `${jsonLd}\n  </head>`, "head end");

  return replaceTag(page, /<div id="root"><\/div>/, `<div id="root">${html}</div>`, "#root");
}

for (const route of ROUTES) {
  const page = renderPage(template, renderRoute(route));
  // Flat files (/privacy -> dist/privacy.html) are resolved by Vercel and by
  // vite preview without a catch-all fallback, so no route is ever served the
  // wrong page.
  const out =
    route === "/" ? path.join(dist, "index.html") : path.join(dist, `${route.slice(1)}.html`);
  await writeFile(out, page);
  console.log(`  prerendered ${route} -> ${path.relative(root, out)}`);
}

await rm(ssrDir, { recursive: true, force: true });
