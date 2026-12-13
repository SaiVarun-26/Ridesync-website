# RideSync — SEO Phase 8, Task 1: Metadata & Rich Preview Audit

Date: 2026-12-13
Scope: all public routes — `/`, `/faq`, `/privacy`, `/terms`
Origin: `https://ridesync-live.vercel.app`

## Summary

Every public page now ships the same complete metadata set, with page-specific
values. Two gaps were closed (English language alternates, `og:image:secure_url`)
and one icon link was added. A new `npm run seo:metadata` check audits this
automatically against the build.

Result: **PASS — 0 errors, 0 warnings on 4 routes.**

## Changes

| File | Change |
| --- | --- |
| `index.html` | Added self-referencing `hreflang="en"` and `hreflang="x-default"` alternates, `og:image:secure_url`, and the existing 48×48 favicon link. |
| `scripts/prerender.mjs` | Rewrites the language alternates and `og:image:secure_url` for each prerendered route so they match that route's URL and social card. |
| `src/lib/seo.ts` | Keeps canonical, alternates, `og:image` and `og:image:secure_url` in step when a document page is opened in the browser. |
| `scripts/metadata-audit.mjs` (new) | Validates every metadata tag and the files behind it. |
| `package.json` | Added `"seo:metadata": "node scripts/metadata-audit.mjs"`. |

No layout, typography, colour, animation, GSAP, Three.js or Lenis file was
touched. `git diff --stat -- src/components src/lib/timelines src/lib/phone
src/lib/gsap.ts src/lib/scroll.ts src/lib/experience.ts` is empty.

## Per-page metadata

| | `/` | `/faq` | `/privacy` | `/terms` |
| --- | --- | --- | --- | --- |
| Title | RideSync \| Motorcycle Group Ride Tracking & Navigation | FAQ \| RideSync Motorcycle Group Ride Tracking App | Privacy Policy \| RideSync Group Ride App | Terms of Service \| RideSync Group Ride App |
| Description | unique, 143 chars | unique, 143 chars | unique, 150 chars | unique, 136 chars |
| Canonical | self | self | self | self |
| `og:url` | self | self | self | self |
| Social card | `/og-image.png` | `/og-faq.png` | `/og-privacy.png` | `/og-terms.png` |

## Checks performed (all pass)

- **Titles**: present, unique, ≤ 65 characters, no duplicates across routes.
- **Descriptions**: present, unique, 70–165 characters.
- **Canonical**: exactly one per page, absolute, self-referencing, matches `og:url`.
- **Robots**: `index, follow, max-image-preview:large` on every page, none blocked.
- **Author**: `Sai Varun Tej` on every page.
- **Language**: `<html lang="en">`, `hreflang="en"` and `hreflang="x-default"` point
  at the page itself. `og:locale` is `en_US`.
- **Theme**: `theme-color` and `color-scheme: dark`; both match the manifest.
- **Favicons**: `/favicon.ico`, 16, 32 and 48 px PNGs, and a 180×180
  `apple-touch-icon`, all present in the build.
- **Manifest**: parses; has `id`, `name`, `short_name`, `description`, `start_url`,
  `scope`, `display`, `orientation`, `lang`, `dir`, `theme_color`,
  `background_color`, `categories` and two shortcuts. All four icons exist and
  their real PNG sizes match the declared `sizes`.
- **Open Graph**: `type`, `site_name`, `locale`, `url`, `title`, `description`,
  `image`, `image:secure_url`, `image:type`, `image:alt`, `image:width`,
  `image:height`. Every card is a real 1200×630 PNG in the build, one per route.
- **Twitter card**: `summary_large_image`, title, description, image and image alt
  match the Open Graph values.

## Rich preview readiness by platform

| Platform | Requirement | Status |
| --- | --- | --- |
| LinkedIn | 1200×630 image, title ≤ 200, description ≤ 200, `og:url` | Pass |
| WhatsApp | `og:title`, `og:description`, `og:image` ≥ 300 px, absolute https | Pass |
| Discord | `og:site_name`, `og:title`, `og:description`, `og:image` | Pass |
| Facebook | `og:type`, `og:url`, `og:title`, `og:description`, `og:image` | Pass |
| X (Twitter) | `twitter:card`, title, description, image, image alt | Pass |

All crawlers read these tags from the prerendered HTML, so no JavaScript is
needed to build the preview.

## Skipped on purpose

- **`twitter:site` / `twitter:creator`**: the project has no X account. Naming a
  handle that is not the project's would send readers to another account.
- **Extra `hreflang` languages / `og:locale:alternate`**: the site is
  English-only. Self-referencing `en` plus `x-default` is the correct signal.
- **Manifest `screenshots`**: would need new store-listing images. The install
  prompt is already complete without them, and adding images is not needed for
  search or sharing.

## Commands

```bash
npm run build        # tsc --noEmit && vite build && node scripts/prerender.mjs
npm run seo:audit    # crawl audit (Phase 7)
npm run seo:metadata # metadata audit (this task)
```

Both audits exit non-zero on an error, so they can gate a release.
