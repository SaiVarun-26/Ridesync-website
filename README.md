# RideSync Website

The official website for **RideSync**, a free and open-source Android app for motorcycle group rides. Riders see each other live on one map, follow a shared route and replay each ride.

Live site: https://ridesync-live.vercel.app

## Tech stack

- **React 19** and **TypeScript** with **Vite 7**
- **Tailwind CSS 4** for styling
- **GSAP** and **Lenis** for the intro animation, pinned sections and smooth scrolling
- **Three.js** for the 3D phone scene on the home page
- **Vercel** for hosting, edge headers and the `/download` function

The site is prerendered to static HTML at build time. Each page has its own metadata, canonical URL and Open Graph tags.

## Pages

| Path | Content |
| --- | --- |
| `/` | Home page with the animated phone story |
| `/features` | Feature details |
| `/group-riding-guide` | Guide to riding in a group |
| `/faq` | Frequently asked questions |
| `/privacy` | Privacy policy |
| `/terms` | Terms of use |

`/download` is a Vercel function (`api/download.js`). It finds the newest published GitHub release that has an APK attached and redirects the visitor to it. If GitHub cannot be reached, it falls back to a fixed release URL.

## Getting started

Use Node.js 20 or newer.

```bash
npm install
npm run dev
```

The dev server starts on `http://localhost:5173`.

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Typecheck, build the app, then prerender every route to HTML |
| `npm run preview` | Preview the built site from `dist/` |
| `npm run typecheck` | Run TypeScript with no output |
| `npm run seo:audit` | Check page metadata, sitemap and structured data |
| `npm run seo:metadata` | Check metadata and social tags on the built pages |
| `npm run audit:runtime` | Check the built site for runtime errors and warnings |
| `npm run audit:preview` | Serve `dist/` with a small static server for audits |

## Project structure

```
api/                 Vercel function for /download
public/              Static assets: icons, images, robots.txt, manifest, GSC file
scripts/             Build helpers and audits (prerender, SEO, runtime)
src/
  App.tsx            Route switch and page layout
  main.tsx           Browser entry point
  entry-server.tsx   Prerender entry point
  components/        Page sections, intro, phone scene, layout and UI
  config/            Site details, chapters, guides and legal text
  lib/               Routing, animation and chunk helpers
  pages/             Document page shell (features, guide, FAQ, legal)
  winter/            Optional seasonal snowfall overlay, loaded on demand
```

## Seasonal overlay

The home page has an optional winter overlay: soft snowfall and light snow on cards and buttons. It is a separate chunk, loaded after the page is ready, and it does not change the intro animation or the phone scene.

- It is on by default from December 1 to January 5.
- Outside that period it is off by default. The **Winter** button in the header turns it on or off and saves the choice in `localStorage` under `ridesync:winter`.
- It respects `prefers-reduced-motion`, pauses when the tab is hidden and lowers the particle count on small screens.

## Deployment

The site deploys on Vercel from the `main` branch. `vercel.json` sets:

- clean URLs and permanent redirects from old `.html` paths
- rewrites from clean paths to the prerendered HTML files
- the `/download` rewrite to `api/download.js`
- security headers, including the Content-Security-Policy
- cache headers for hashed assets, pages and images

`dist/` holds the prerendered output and is committed with each change so the deployed files can be checked against the repository.
