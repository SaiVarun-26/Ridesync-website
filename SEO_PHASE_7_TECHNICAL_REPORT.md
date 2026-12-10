# SEO Phase 7 — Task 2: Technical Crawl Audit

Date: December 2026
Site: https://ridesync-live.vercel.app
Method: `node scripts/seo-audit.mjs` on the prerendered `dist/` build, plus `curl`
against the live deployment (status codes, redirects, headers).

## How the audit works

`scripts/seo-audit.mjs` reads every prerendered page in `dist/` and fails on any of these:

- missing or duplicate `<title>`; title longer than 65 characters (warning)
- missing or duplicate meta description; length outside 70–165 (warning)
- canonical count not exactly 1, or canonical not equal to the page URL
- `robots` meta that blocks indexing; `<h1>` count not exactly 1; missing `lang="en"`
- missing Open Graph or Twitter tags; `og:url` not equal to the page URL;
  `og:image` missing from the build; card size not 1200×630
- JSON-LD that does not parse, has no `@graph`, repeats an `@id`, points at an `@id`
  that does not exist, or whose main node URL does not match the page
- internal `href="/…"` that does not resolve to a built page; `#anchor` with no matching id
  (warning)
- a sitemap that misses a route, lists a URL twice, lists a non-route, or has a `lastmod`
  that is not a W3C date
- `robots.txt` without a `User-agent` group, blocking `/`, or missing the sitemap line
- a route with no internal link pointing at it (orphan page)

Run it with `npm run seo:audit`.

## Results

Final run: **PASS — 0 errors, 0 warnings** across 4 routes.

| Check | Result |
| --- | --- |
| Duplicate pages | 4 found, fixed (see below) |
| Duplicate metadata | none — every title and description is unique |
| Redirect chains | none — every redirect is one hop (308/301 straight to the final URL) |
| Broken internal links | none — all `href="/…"` targets exist in the build |
| Broken hash links | none |
| Orphan pages | none — `/faq`, `/privacy`, `/terms` are linked from every footer |
| Crawl depth | 1 — every page is one click from the home page |
| Canonical consistency | 4/4 self-referencing, absolute, `https`, no trailing slash |
| Sitemap consistency | 4 URLs, all prerendered, `lastmod` added |
| Robots consistency | allows all, names the sitemap, matches canonical origin |
| Structured data | all blocks parse; one `@graph` per page; all `@id` references resolve |
| H1 / lang / robots meta | 1 `<h1>` per page, `lang="en"`, indexable |
| Social tags | 4/4 have `og:*` and `twitter:*` with an existing 1200×630 image |

## Issues found and fixed

**1. Duplicate pages from the `.html` files (fixed).**
The prerenderer writes flat files (`dist/privacy.html`) and `vercel.json` rewrites
`/privacy` to them. Vercel also served `/privacy.html` and `/index.html` directly with
HTTP 200, so every page existed at two URLs with the same title, description and body.
That is classic duplicate content, and the canonical would have been ignored in part
because both copies are equally reachable.

Fix: permanent redirects in `vercel.json`, checked before the rewrites.

```
/index.html   -> /          308
/privacy.html -> /privacy   308
/terms.html   -> /terms     308
/faq.html     -> /faq       308
```

Vercel sends 308 (permanent redirect, method preserved). Confirmed live.

The rewrites still serve the files internally, so the app, the prerendered markup and the
animations are untouched.

**2. Sitemap had no `lastmod` (fixed).**
`lastmod` gives the crawler a change signal, and the four URLs now carry one W3C date
(`2026-12-10`). The order now follows priority: home, FAQ, privacy, terms. Every entry
still matches a built route.

**3. One description was too long (fixed).**
The Privacy description was 167 characters and would have been cut in search results.
It is now 159 characters. Surveyed again after the change: all four are 110–160.

**4. Audit was not repeatable (fixed).**
There was no way to check for regressions after a copy or metadata change. The audit is
now a script in the repo (`npm run seo:audit`), so the checks above run in seconds and
fail with a non-zero exit code.

## Verified, no change needed

- `https://` redirects in one hop from `http://` (308).
- `/privacy/` redirects to `/privacy` in one hop (308). No chains.
- Unknown paths return a real 404. No soft 404s.
- `robots.txt` and `sitemap.xml` both return 200 on the live site; the sitemap is served
  as `application/xml`.
- All four pages are in the sitemap and all four are linked from the footer, so crawlers
  reach every page from the home page in one step.
- Security headers (CSP, HSTS, `nosniff`, `Referrer-Policy`) are unchanged from Phase 4.
- Structured data uses one graph per page: `Organization`, `WebSite`, plus
  `SoftwareApplication` on home, `FAQPage` on FAQ and `WebPage` on the legal pages. No node
  is described twice and every `@id` reference resolves inside the same graph.

## Known limitations (not fixable here)

- The site is a single-page product site with four routes. Crawl depth, orphan count and
  internal-link volume are already at their minimum.
- `/FAQ` (capital letters) still returns 404. No page links to it, and Vercel paths are
  case sensitive by design.
- `www.ridesync-live.vercel.app` does not resolve; the canonical host is the one in the
  sitemap, so no host duplicate exists.
