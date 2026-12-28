/**
 * Metadata and rich-preview audit of the built site.
 *
 * Reads the prerendered HTML in dist/ and checks the tags a social crawler and
 * a browser tab use: title, description, canonical, robots, author, language,
 * theme colour, icons, manifest, Open Graph and Twitter card, plus the image
 * files those tags point at (present, PNG, 1200x630).
 *
 * Usage: node scripts/metadata-audit.mjs
 * Exit code 1 when an error is found.
 */
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");
const ORIGIN = "https://ridesync-live.vercel.app";

const routes = [
  { path: "/", file: "index.html" },
  { path: "/features", file: "features.html" },
  { path: "/group-riding-guide", file: "group-riding-guide.html" },
  { path: "/faq", file: "faq.html" },
  { path: "/privacy", file: "privacy.html" },
  { path: "/terms", file: "terms.html" },
];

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
const meta = (html, attr, key) =>
  first(html, new RegExp(`<meta\\s+${attr}="${key}"[^>]*content="([^"]*)"`, "i"));

/** Width and height from a PNG's IHDR chunk. */
async function pngSize(file) {
  const buffer = await readFile(file);
  if (buffer.toString("ascii", 12, 16) !== "IHDR") return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

const exists = (file) =>
  stat(file).then(
    (info) => info.isFile(),
    () => false,
  );

const seenTitles = new Map();
const seenDescriptions = new Map();
const seenCards = new Map();
const rows = [];

for (const route of routes) {
  const file = path.join(dist, route.file);
  if (!(await exists(file))) {
    fail(`${route.path}: missing built file dist/${route.file}`);
    continue;
  }
  const html = await readFile(file, "utf8");
  const url = `${ORIGIN}${route.path}`;
  const row = { route: route.path, title: false, description: false, social: false };

  // Document basics: charset, viewport, language, author, robots, theme colour.
  if (!/<meta\s+charset="utf-8"/i.test(html)) fail(`${route.path}: no <meta charset>`);
  const viewport = meta(html, "name", "viewport");
  if (!viewport || !/width=device-width/.test(viewport))
    fail(`${route.path}: viewport is ${viewport}`);
  if (!/<html\s+lang="en"/.test(html)) fail(`${route.path}: <html> has no lang="en"`);
  if (!meta(html, "name", "author")) fail(`${route.path}: no author meta`);
  const robots = meta(html, "name", "robots");
  if (!robots) fail(`${route.path}: no robots meta`);
  else if (/noindex|none/i.test(robots)) fail(`${route.path}: robots blocks indexing (${robots})`);
  else if (!/index/.test(robots)) warn(`${route.path}: robots meta does not say index (${robots})`);
  if (meta(html, "name", "theme-color") !== "#000000")
    fail(`${route.path}: theme-color is ${meta(html, "name", "theme-color")}`);
  if (meta(html, "name", "color-scheme") !== "dark")
    fail(`${route.path}: color-scheme is ${meta(html, "name", "color-scheme")}`);

  // Title and description: present, unique, inside the usable length.
  const title = first(html, /<title>([^<]*)<\/title>/);
  if (!title) fail(`${route.path}: no <title>`);
  else {
    row.title = title;
    if (title.length > 65) warn(`${route.path}: title is ${title.length} characters (aim for <= 65)`);
    if (seenTitles.has(title)) fail(`${route.path}: duplicate title, also used by ${seenTitles.get(title)}`);
    else seenTitles.set(title, route.path);
  }
  const description = meta(html, "name", "description");
  if (!description) fail(`${route.path}: no meta description`);
  else {
    row.description = description;
    if (description.length < 70 || description.length > 165)
      warn(`${route.path}: description is ${description.length} characters (aim for 70-165)`);
    if (seenDescriptions.has(description))
      fail(`${route.path}: duplicate description, also used by ${seenDescriptions.get(description)}`);
    else seenDescriptions.set(description, route.path);
  }

  // Canonical and the language alternates.
  const canonicals = matches(html, /<link\s+rel="canonical"\s+href="([^"]*)"/g).map((m) => decode(m[1]));
  if (canonicals.length !== 1) fail(`${route.path}: ${canonicals.length} canonical tags, want 1`);
  else if (canonicals[0] !== url) fail(`${route.path}: canonical is ${canonicals[0]}, want ${url}`);
  for (const lang of ["en", "x-default"]) {
    const href = first(html, new RegExp(`<link\\s+rel="alternate"\\s+hreflang="${lang}"\\s+href="([^"]*)"`));
    if (!href) fail(`${route.path}: no hreflang="${lang}" alternate`);
    else if (href !== url) fail(`${route.path}: hreflang="${lang}" points at ${href}, want ${url}`);
  }

  // Icons, apple touch icon and manifest, with the files they name.
  const icons = [
    ...matches(html, /<link\s+rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]*)"/g).map((m) => decode(m[1])),
  ];
  if (!icons.includes("/favicon.ico")) fail(`${route.path}: no /favicon.ico icon link`);
  if (!/<link\s+rel="apple-touch-icon"[^>]*href="\/apple-touch-icon\.png"/.test(html))
    fail(`${route.path}: no apple-touch-icon`);
  for (const icon of new Set(icons)) {
    if (!(await exists(path.join(dist, icon)))) fail(`${route.path}: icon ${icon} is not in the build`);
  }
  const manifestHref = first(html, /<link\s+rel="manifest"\s+href="([^"]*)"/);
  if (!manifestHref) fail(`${route.path}: no manifest link`);

  // Open Graph.
  const og = {
    type: meta(html, "property", "og:type"),
    site: meta(html, "property", "og:site_name"),
    locale: meta(html, "property", "og:locale"),
    url: meta(html, "property", "og:url"),
    title: meta(html, "property", "og:title"),
    description: meta(html, "property", "og:description"),
    image: meta(html, "property", "og:image"),
    secure: meta(html, "property", "og:image:secure_url"),
    type239: meta(html, "property", "og:image:type"),
    alt: meta(html, "property", "og:image:alt"),
    width: meta(html, "property", "og:image:width"),
    height: meta(html, "property", "og:image:height"),
  };
  for (const [key, value] of Object.entries(og)) {
    if (!value) fail(`${route.path}: no og:${key.replace("image239", "image:type")}`);
  }
  if (og.url && og.url !== url) fail(`${route.path}: og:url is ${og.url}, want ${url}`);
  if (og.title && title && og.title !== title) fail(`${route.path}: og:title differs from <title>`);
  if (og.description && description && og.description !== description)
    fail(`${route.path}: og:description differs from meta description`);
  if (og.type && og.type !== "website") fail(`${route.path}: og:type is ${og.type}`);
  if (og.site && og.site !== "RideSync") fail(`${route.path}: og:site_name is ${og.site}`);
  if (og.locale && og.locale !== "en_US") fail(`${route.path}: og:locale is ${og.locale}`);
  if (og.width !== "1200" || og.height !== "630")
    fail(`${route.path}: og:image size is ${og.width}x${og.height}, want 1200x630`);

  // Twitter card.
  const twitter = {
    card: meta(html, "name", "twitter:card"),
    title: meta(html, "name", "twitter:title"),
    description: meta(html, "name", "twitter:description"),
    image: meta(html, "name", "twitter:image"),
    alt: meta(html, "name", "twitter:image:alt"),
  };
  for (const [key, value] of Object.entries(twitter)) {
    if (!value) fail(`${route.path}: no twitter:${key}`);
  }
  if (twitter.card && twitter.card !== "summary_large_image")
    fail(`${route.path}: twitter:card is ${twitter.card}`);
  if (twitter.title && title && twitter.title !== title) fail(`${route.path}: twitter:title differs from <title>`);
  if (twitter.description && description && twitter.description !== description)
    fail(`${route.path}: twitter:description differs from meta description`);
  if (twitter.image && og.image && twitter.image !== og.image)
    fail(`${route.path}: twitter:image differs from og:image`);

  // Social card: absolute, in the build, a real 1200x630 PNG, unique per route.
  if (og.image) {
    row.social = og.image;
    if (!og.image.startsWith(`https://`)) fail(`${route.path}: og:image is not absolute https`);
    if (og.secure && og.secure !== og.image) fail(`${route.path}: og:image:secure_url differs from og:image`);
    if (og.image.startsWith(ORIGIN)) {
      const local = path.join(dist, og.image.slice(ORIGIN.length));
      if (!(await exists(local))) fail(`${route.path}: og:image ${og.image} is not in the build`);
      else {
        const size = await pngSize(local);
        if (!size) fail(`${route.path}: og:image ${og.image} is not a PNG`);
        else if (size.width !== 1200 || size.height !== 630)
          fail(`${route.path}: og:image ${og.image} is ${size.width}x${size.height}, want 1200x630`);
      }
    }
    if (seenCards.has(og.image)) fail(`${route.path}: og:image repeats ${seenCards.get(og.image)}`);
    else seenCards.set(og.image, route.path);
  }

  rows.push(row);
}

// Manifest: parses, names the app, and every icon it lists is in the build.
const manifestFile = path.join(dist, "manifest.webmanifest");
if (!(await exists(manifestFile))) fail("manifest.webmanifest is not in the build");
else {
  let manifest;
  try {
    manifest = JSON.parse(await readFile(manifestFile, "utf8"));
  } catch (error) {
    fail(`manifest.webmanifest does not parse (${error.message})`);
  }
  if (manifest) {
    for (const key of ["name", "short_name", "description", "start_url", "scope", "display", "theme_color", "background_color", "lang", "id"]) {
      if (!manifest[key]) fail(`manifest.webmanifest: no ${key}`);
    }
    if (manifest.start_url !== "/") fail(`manifest.webmanifest: start_url is ${manifest.start_url}`);
    if (!Array.isArray(manifest.icons) || manifest.icons.length === 0)
      fail("manifest.webmanifest: no icons");
    for (const icon of manifest.icons ?? []) {
      const file = path.join(dist, icon.src ?? "");
      if (!(await exists(file))) {
        fail(`manifest.webmanifest: icon ${icon.src} is not in the build`);
        continue;
      }
      const size = await pngSize(file);
      if (!size) fail(`manifest.webmanifest: icon ${icon.src} is not a PNG`);
      else if (`${size.width}x${size.height}` !== icon.sizes)
        fail(`manifest.webmanifest: icon ${icon.src} is ${size.width}x${size.height}, declares ${icon.sizes}`);
    }
  }
}

const line = (status, message) => console.log(`  ${status} ${message}`);
console.log(`Checked metadata on ${rows.length} routes in dist/\n`);
for (const row of rows) {
  console.log(`  ${row.route.padEnd(9)} ${row.title}`);
  console.log(`  ${"".padEnd(9)} card ${row.social}`);
}
console.log("");
for (const message of warnings) line("warn", message);
for (const message of errors) line("fail", message);
console.log(`\n${errors.length === 0 ? "PASS" : "FAIL"} — ${errors.length} error(s), ${warnings.length} warning(s)`);
process.exit(errors.length === 0 ? 0 : 1);
