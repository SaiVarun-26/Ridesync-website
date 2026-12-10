# SEO Phase 7 — Task 1: Content Quality & Keyword Optimization

Date: December 2026
Scope: the four public pages (`/`, `/faq`, `/privacy`, `/terms`) and their metadata.

Goal: give every page clear search intent, natural keywords and readable copy, without
new sections, new layouts or a visible change to the design.

Keywords targeted: RideSync, motorcycle group ride, ride tracking, group navigation,
Flutter app, open source.

## 1. Home page metadata

| Item | Before | After |
| --- | --- | --- |
| Title | RideSync \| Ride Together. Stay Together. | RideSync \| Motorcycle Group Ride Tracking & Navigation |
| Description | "RideSync is an open-source Flutter application for motorcycle group rides with live location sharing, intelligent route tracking, and ride summaries." | "RideSync is an open-source Flutter app for motorcycle group rides. Track riders live on one map, follow group navigation and review every ride." |
| Keywords | mixed list (motorcycle, GPS tracking, biking …) | RideSync, motorcycle group ride app, group ride tracking, group navigation, Flutter app, open source ride app, live location sharing |

Why: the title now states what the site is and what it does, in the words people search.
The description is shorter (160 characters), starts with the category and lists three
benefits. The brand line "Ride Together. Stay Connected." still leads the page and every
social card.

## 2. Home page copy

- Hero sentence: "Real-time rider tracking built for solo riders and riding groups."
  → "Open-source Flutter app for motorcycle group rides: live rider tracking, shared routes
  and ride summaries."
  It names the platform, the audience and the three core features. Length stays inside the
  existing two-line slot, so nothing moves.
- Group chapter line: "Share a code. Everyone is in." → "Share a code. Riders tracked live."
  Puts "tracked" next to the only heading that talks about group rides.
- Ride history line: "Rename it anytime." → "Route history, saved per ride."
  Supports "ride tracking" with a real feature, and reads better for a visitor who does not
  yet have the app.

No chapter title, eyebrow or heading text was added, removed or reordered. The split-text
reveal and the phone timeline read the same strings, so the animation is unchanged.

## 3. FAQ page

New one-paragraph intro (uses the existing body component, so the type, spacing and reveal
timeline are the same):

> RideSync is an open-source Flutter app for motorcycle group rides. It shares live rider
> locations, gives the group one navigation view and keeps the record of every ride.

New questions, both real features and both written from the search phrase:

- "How does motorcycle group ride tracking work?" — answers with the room code, the shared
  live map and the duration of sharing.
- "Can I use RideSync for solo rides?" — answers with guided navigation, free roam and the
  saved route.

Rewritten answers:

- "What is RideSync?" — now names "live rider tracking, group navigation and a summary of
  every ride" instead of "intelligent route sharing".
- "Is RideSync free?" — adds that the code is public on GitHub ("open source" as a fact).
- "Which platforms are supported?" — "Android today; an iOS build is not available yet."
  Removes the one-word answer and the dead end for searchers on iOS.
- "Does RideSync collect ride data?" — adds when a ride room shares location.

Meta title: "FAQ | RideSync Motorcycle Group Ride Tracking App".
Meta description: names group ride tracking, live location sharing, platforms, ride data and
licensing.

The FAQPage JSON-LD is generated from the same data, so the rich-result answers match the
visible answers. Seven questions became nine.

## 4. Privacy page

- Meta title: "Privacy Policy | RideSync Group Ride App".
- Meta description: rewritten to say the page is about the website, and to name the
  open-source motorcycle group ride tracking app.
- Intro: "open-source Flutter app for motorcycle group rides" replaces "open-source project";
  second line now says the page is "for that app".
- External links section: tighter sentence, same meaning.

No legal meaning changed. Only wording quality and keyword placement changed.

## 5. Terms page

- Meta title: "Terms of Service | RideSync Group Ride App".
- Meta description: names the Flutter app, group ride tracking and navigation.
- "Website Usage": the sentence now names the group ride app.
- All legal terms, warranty and liability text are unchanged.

## 6. Checked, not changed

- **Keyword stuffing**: each page keeps at most one keyword phrase per paragraph. No lists of
  keywords in body text, no repeated city or "best app" phrases, no hidden text.
- **Readability**: sentences stay under ~25 words, active voice, no jargon. The home page keeps
  its short cinematic lines instead of turning into an article.
- **Search intent**: home = product discovery, FAQ = "how does it work / is it free / which
  platform", privacy and terms = trust and legal checks.
- **Length**: no page gained more than the FAQ additions; the home page body is within 30
  characters of its old length.
- **Visual identity**: no colour, type, spacing, section or asset changed. No new heading
  level was added. The intro, GSAP timelines, Three.js scene and Lenis scrolling were not
  touched.

## 7. Verification

- `npm run build` passes (typecheck, Vite build, prerender of all four routes).
- Built HTML confirmed per route: unique title and description, correct canonical, FAQ intro
  and new questions present.
- `src/components/intro/*`, `src/lib/timelines/*`, `src/lib/experience.ts` and the phone scene
  are not in the commit.
