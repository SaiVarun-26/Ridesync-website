/**
 * Technical SEO audit of the built site.
 *
 * Reads the prerendered HTML in dist/ and checks the things a crawler cares
 * about: one canonical per page that matches the URL, unique titles and
 * descriptions, a single H1, a valid JSON-LD graph, Open Graph and Twitter
 * tags with existing images, internal links that resolve, a sitemap that
 * matches the routes, and robots.txt that points at the sitemap.
 *
 * Usage: node scripts/seo-audit.mjs
 * Exit code 1 when an error is found, so CI or a pre-push step can fail on it.
 */
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");
const ORIGIN = "https://ridesync-live.vercel.app";

const routes = [
  { path: "/", file: "index.html" },
  { path: "/features", file: "features.html" },
  { path: "/group-riding-guide", file: "group-riding-guide.html" },
  { path: "/privacy", file: "privacy.html" },
  { path: "/terms", file: "terms.html" },
  { path: "/faq", file: "faq.html" },
];

/** Paths answered by a serverless function (vercel.json rewrites to /api/...). */
const { rewrites } = JSON.parse(await readFile(path.join(root, "vercel.json"), "utf8"));
const functions = new Map(
  rewrites
    .filter((rule) => rule.destination.startsWith("/api/"))
    .map((rule) => [rule.source, path.join(root, `${rule.destination.slice(1)}.js`)]),
);

const errors = [];
const warnings = [];
const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

const decode = (value) =>
  value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

const matches = (html, pattern) => [...html.matchAll(pattern)];

const first = (html, pattern) => {
  const match = html.match(pattern);
  return match ? decode(match[1].trim()) : null;
};

function meta(html, attr, key) {
  const pattern = new RegExp(`<meta\\s+${attr}="${key}"\\s+content="([^"]*)"`, "i");
  return first(html, pattern);
}

async function exists(file) {
  try {
    const info = await stat(file);
    return info.isFile();
  } catch {
    return false;
  }
}

/** "/privacy" -> dist/privacy.html or dist/privacy/index.html */
async function routeFile(urlPath) {
  if (functions.has(urlPath)) return exists(functions.get(urlPath));
  const clean = urlPath.replace(/\/+$/, "");
  if (clean === "") return exists(path.join(dist, "index.html"));
  if (await exists(path.join(dist, `${clean.slice(1)}.html`))) return true;
  if (await exists(path.join(dist, clean.slice(1), "index.html"))) return true;
  return false;
}

const seenTitles = new Map();
const seenDescriptions = new Map();
const linkedPaths = new Set();

for (const route of routes) {
  const file = path.join(dist, route.file);
  if (!(await exists(file))) {
    fail(`${route.path}: missing built file dist/${route.file}`);
    continue;
  }
  const html = await readFile(file, "utf8");
  const url = `${ORIGIN}${route.path}`;

  // Title and description, unique across the site.
  const title = first(html, /<title>([^<]*)<\/title>/);
  if (!title) fail(`${route.path}: no <title>`);
  else if (title.length > 65) warn(`${route.path}: title is ${title.length} characters (aim for <= 65)`);
  if (title) {
    if (seenTitles.has(title)) fail(`${route.path}: duplicate title, also used by ${seenTitles.get(title)}`);
    else seenTitles.set(title, route.path);
  }

  const description = meta(html, "name", "description");
  if (!description) fail(`${route.path}: no meta description`);
  else if (description.length < 70 || description.length > 165)
    warn(`${route.path}: description is ${description.length} characters (aim for 70-165)`);
  if (description) {
    if (seenDescriptions.has(description))
      fail(`${route.path}: duplicate description, also used by ${seenDescriptions.get(description)}`);
    else seenDescriptions.set(description, route.path);
  }

  // Canonical, exactly one, absolute and self-referencing.
  const canonicals = matches(html, /<link\s+rel="canonical"\s+href="([^"]*)"/g).map((m) => decode(m[1]));
  if (canonicals.length !== 1) fail(`${route.path}: ${canonicals.length} canonical tags, want 1`);
  else if (canonicals[0] !== url) fail(`${route.path}: canonical is ${canonicals[0]}, want ${url}`);

  // Indexable, one H1, language set.
  const robots = meta(html, "name", "robots");
  if (!robots || /noindex|none/i.test(robots)) fail(`${route.path}: robots meta blocks indexing (${robots})`);
  const h1s = matches(html, /<h1[\s>]/g).length;
  if (h1s !== 1) fail(`${route.path}: ${h1s} <h1> elements, want 1`);
  if (!/<html\s+lang="en"/.test(html)) fail(`${route.path}: <html> has no lang="en"`);

  // Open Graph and Twitter card, with an image that exists in the build.
  const ogImage = meta(html, "property", "og:image");
  const ogUrl = meta(html, "property", "og:url");
  const ogTitle = meta(html, "property", "og:title");
  const twitterTitle = meta(html, "name", "twitter:title");
  if (!ogImage) fail(`${route.path}: no og:image`);
  if (!ogUrl) fail(`${route.path}: no og:url`);
  else if (ogUrl !== url) fail(`${route.path}: og:url is ${ogUrl}, want ${url}`);
  if (!ogTitle) fail(`${route.path}: no og:title`);
  if (!twitterTitle) fail(`${route.path}: no twitter:title`);
  if (meta(html, "name", "twitter:card") !== "summary_large_image")
    fail(`${route.path}: twitter:card is not summary_large_image`);
  for (const [key, value] of [
    ["og:image:width", "1200"],
    ["og:image:height", "630"],
  ]) {
    const found = meta(html, "property", key);
    if (found !== value) fail(`${route.path}: ${key} is ${found}, want ${value}`);
  }
  if (ogImage?.startsWith(ORIGIN)) {
    const local = path.join(dist, ogImage.slice(ORIGIN.length));
    if (!(await exists(local))) fail(`${route.path}: og:image ${ogImage} is not in the build`);
  }

  // JSON-LD: parses, uses a graph, has no duplicated @id, and points at real ids.
  const blocks = matches(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map((m) => m[1]);
  if (blocks.length !== 1) fail(`${route.path}: ${blocks.length} JSON-LD blocks, want 1`);
  for (const block of blocks) {
    let data;
    try {
      data = JSON.parse(block);
    } catch (error) {
      fail(`${route.path}: JSON-LD does not parse (${error.message})`);
      continue;
    }
    const graph = Array.isArray(data) ? data[0]["@graph"] : data["@graph"];
    if (!Array.isArray(graph)) {
      fail(`${route.path}: JSON-LD has no @graph`);
      continue;
    }
    const ids = graph.map((node) => node["@id"]).filter(Boolean);
    if (new Set(ids).size !== ids.length) fail(`${route.path}: JSON-LD has a duplicate @id`);
    const serialised = JSON.stringify(graph);
    for (const [, id] of serialised.matchAll(/"@id":"([^"]+)"/g)) {
      if (!ids.includes(id)) fail(`${route.path}: JSON-LD references unknown id ${id}`);
    }
    for (const type of ["Organization", "WebSite"]) {
      if (!graph.some((node) => node["@type"] === type)) fail(`${route.path}: JSON-LD has no ${type}`);
    }
    const webpage = graph.find((node) => ["WebPage", "FAQPage", "MobileApplication"].includes(node["@type"]));
    if (webpage && webpage.url && webpage.url !== url)
      fail(`${route.path}: JSON-LD url ${webpage.url} does not match ${url}`);
    if (webpage && !("name" in webpage) && !("description" in webpage))
      fail(`${route.path}: main JSON-LD node has no name or description`);
  }

  // Internal links: every href that starts with "/" must resolve in the build.
  for (const [, href] of matches(html, /<a\s[^>]*href="(\/[^"]*)"/g)) {
    const target = decode(href).split("#")[0].split("?")[0];
    if (target === "" || target.endsWith(".xml") || target.endsWith(".webmanifest")) continue;
    linkedPaths.add(target.replace(/\/+$/, "") || "/");
    if (!(await routeFile(target))) fail(`${route.path}: link ${href} does not exist in the build`);
  }

  // Images: in the build, sized up front, and described or marked decorative.
  for (const [tag] of matches(html, /<img\s[^>]*>/g)) {
    const src = decode(tag.match(/\ssrc="([^"]*)"/)?.[1] ?? "");
    if (!src.startsWith("/") || !(await exists(path.join(dist, src))))
      fail(`${route.path}: image ${src || tag} is not in the build`);
    if (!/\salt="/.test(tag)) fail(`${route.path}: image ${src} has no alt attribute`);
    if (!/\swidth="\d+"/.test(tag) || !/\sheight="\d+"/.test(tag))
      warn(`${route.path}: image ${src} has no width and height`);
  }

  // Resource hints must point at files that exist.
  for (const [, href] of matches(html, /<link rel="(?:modulepreload|preload|stylesheet)"[^>]*href="([^"]+)"/g)) {
    if (!href.startsWith("/") || !(await exists(path.join(dist, href))))
      fail(`${route.path}: hinted file ${href} is not in the build`);
  }

  // Hash links must point at an id on the same page.
  for (const [, href] of matches(html, /<a\s[^>]*href="#([^"]+)"/g)) {
    const id = decode(href);
    const pattern = new RegExp(`id="${id}"|id='${id}'`);
    if (!pattern.test(html)) warn(`${route.path}: anchor #${id} has no matching id on the page`);
  }
}

// The host serves 404.html for unknown addresses: it must exist and stay unindexed.
const notFoundFile = path.join(dist, "404.html");
if (!(await exists(notFoundFile))) fail("404.html is missing from the build");
else {
  const html = await readFile(notFoundFile, "utf8");
  if (!/noindex/.test(meta(html, "name", "robots") ?? "")) fail("404.html: robots meta must say noindex");
  if (/rel="canonical"/.test(html)) fail("404.html: must not have a canonical");
  if (matches(html, /<h1[\s>]/g).length !== 1) fail("404.html: want one <h1>");
}

// Clean addresses: every document page needs its rewrite and its .html redirect.
const { redirects } = JSON.parse(await readFile(path.join(root, "vercel.json"), "utf8"));
for (const route of routes.filter((entry) => entry.path !== "/")) {
  if (!rewrites.some((rule) => rule.source === route.path && rule.destination === `/${route.file}`))
    fail(`vercel.json: no rewrite for ${route.path}`);
  if (!redirects.some((rule) => rule.source === `/${route.file}` && rule.destination === route.path))
    fail(`vercel.json: no redirect from /${route.file}`);
}

// Sitemap must list every route, once, and only real routes.
const sitemap = await readFile(path.join(dist, "sitemap.xml"), "utf8");
const locs = matches(sitemap, /<loc>([^<]+)<\/loc>/g).map((m) => decode(m[1].trim()));
if (new Set(locs).size !== locs.length) fail("sitemap.xml lists a URL more than once");
for (const loc of locs) {
  const local = loc.startsWith(ORIGIN) ? loc.slice(ORIGIN.length) || "/" : null;
  if (!local) fail(`sitemap.xml: ${loc} is not on ${ORIGIN}`);
  else if (!routes.some((route) => route.path === local))
    fail(`sitemap.xml: ${loc} is not a prerendered route`);
  else if (!(await routeFile(local))) fail(`sitemap.xml: ${loc} has no built page`);
}
const sitemapDates = matches(sitemap, /<lastmod>([^<]+)<\/lastmod>/g).map((m) => m[1].trim());
for (const date of sitemapDates) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)))
    fail(`sitemap.xml: lastmod ${date} is not a W3C date`);
}
for (const route of routes) {
  if (!locs.includes(`${ORIGIN}${route.path}`)) fail(`sitemap.xml: missing ${ORIGIN}${route.path}`);
}

// robots.txt: allows crawling and names this sitemap.
const robotsTxt = await readFile(path.join(dist, "robots.txt"), "utf8");
if (!/User-agent:\s*\*/i.test(robotsTxt)) fail("robots.txt: missing a User-agent group");
if (/^Disallow:\s*\/\s*$/im.test(robotsTxt)) fail("robots.txt: blocks the whole site");
if (!robotsTxt.includes(`Sitemap: ${ORIGIN}/sitemap.xml`))
  fail(`robots.txt: missing "Sitemap: ${ORIGIN}/sitemap.xml"`);

// Orphan pages: every route must get at least one internal link.
for (const route of routes) {
  const key = route.path === "/" ? "/" : route.path;
  if (route.path !== "/" && !linkedPaths.has(key))
    fail(`${route.path}: no internal link points at this page (orphan)`);
}

// Vestigial build output should not be left in dist.
const files = await readdir(dist, { withFileTypes: true });
for (const file of files) {
  if (file.name === "dist-ssr" || file.name.endsWith(".map"))
    warn(`dist/${file.name}: file not needed in production`);
}

const line = (status, message) => console.log(`  ${status} ${message}`);
console.log(`Crawled ${routes.length} routes in dist/\n`);
for (const message of warnings) line("warn", message);
for (const message of errors) line("fail", message);
console.log(
  `\n${errors.length === 0 ? "PASS" : "FAIL"} — ${errors.length} error(s), ${warnings.length} warning(s)`,
);
process.exit(errors.length === 0 ? 0 : 1);
