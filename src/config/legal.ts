/**
 * Copy for the document pages. Kept as data so the page shell stays fixed and
 * every route shares the same layout and motion.
 */
import { features, guide } from "./guides";

export type InlineText = { t: string; href?: string };
/** A paragraph is either plain text or a run of fragments, some of which link. */
export type Paragraph = string | InlineText[];

export type DocBlock =
  | { kind: "text"; body: Paragraph }
  | { kind: "list"; intro?: Paragraph; items: string[] };

/** An app screenshot shown beside a section. */
export interface Figure {
  /** Full 738x1600 screenshot. */
  src: string;
  /** The same screenshot at 480 px wide. */
  small: string;
  alt: string;
}

export interface DocSection {
  heading: string;
  blocks: DocBlock[];
  figure?: Figure;
}

export interface FaqItem {
  q: string;
  a: Paragraph;
}

export interface FaqGroup {
  title: string;
  items: FaqItem[];
}

export interface Doc {
  eyebrow: string;
  title: string;
  /** Short label used in the cross-page navigation. */
  navLabel: string;
  subtitle: string;
  /** Browser title for this route. */
  metaTitle: string;
  description: string;
  path: string;
  /** Date of the last real content change. Feeds the sitemap and structured data. */
  updated: string;
  /** Marks a page that is described to search engines as an article. */
  article?: boolean;
  intro: Paragraph[];
  sections?: DocSection[];
  faqs?: FaqGroup[];
}

const email = "k.saivaruntej@gmail.com";
const repo = "https://github.com/SaiVarun-26/Ridesync";

const privacy: Doc = {
  eyebrow: "Legal",
  title: "Privacy Policy",
  navLabel: "Privacy",
  subtitle: "Last Updated: December 2026",
  metaTitle: "Privacy Policy | RideSync Group Ride App",
  description:
    "What the RideSync website and the open-source motorcycle group ride app store, who can see your live location, and how to delete your rides.",
  path: "/privacy",
  updated: "2026-12-28",
  intro: [
    "RideSync is an open-source Flutter app for motorcycle group rides, created by Sai Varun Tej. This page covers both this website and the Android app.",
  ],
  sections: [
    {
      heading: "This Website",
      blocks: [
        {
          kind: "text",
          body: "The website has no accounts and no forms. It never asks for your name, email or location.",
        },
        {
          kind: "list",
          items: [
            "Fonts, images and scripts are served by this site itself, not by other companies.",
            "Vercel hosts the site and counts visits through Vercel Analytics. The numbers are aggregated and are not used to identify you.",
            "Downloads come from GitHub.",
            "If you switch the winter effect on or off, your browser remembers the choice on your device.",
          ],
        },
      ],
    },
    {
      heading: "Your Account in the App",
      blocks: [
        {
          kind: "text",
          body: "You sign in to the app with Google. RideSync stores your email address, the link to your Google profile picture, the rider name you choose, your solo ride color and your fuel station setting. Other riders see your rider name, never your Google account name.",
        },
      ],
    },
    {
      heading: "Location and Rides",
      blocks: [
        {
          kind: "text",
          body: "The app uses your location to run a ride. While a ride is active it keeps recording with the screen off, and Android shows a notification.",
        },
        {
          kind: "list",
          items: [
            "In a group ride, your live position, direction and speed are shared with the riders in that ride. Your live position is removed when you finish, leave or lose connection.",
            "Each ride is saved with its route, times, distance and speeds, so you can open it again on any phone you sign in on.",
            "Everyone in a group ride can see that ride's routes and statistics.",
          ],
        },
      ],
    },
    {
      heading: "Services the App Uses",
      blocks: [
        {
          kind: "text",
          body: "Accounts and rides are stored with Google Firebase. The app also sends the locations it needs to these services:",
        },
        {
          kind: "list",
          items: [
            "OpenStreetMap, for the map area you are viewing.",
            "Photon, for destination search.",
            "OSRM, for the start and end of a guided route.",
            "Photon and Overpass, for fuel stations in your area.",
            "Nominatim, to name a ride after the place it ended.",
            "Open-Meteo, for the weather at the start of a ride.",
          ],
        },
        {
          kind: "text",
          body: "Each service has its own privacy policy. The app contains no ads and no analytics.",
        },
      ],
    },
    {
      heading: "Deleting Your Data",
      blocks: [
        {
          kind: "text",
          body: "You can delete any ride from your history in the app. Deleting a solo ride removes its saved records. Deleting a group ride removes it from your history, while the shared record stays available to the other riders.",
        },
        {
          kind: "text",
          body: [
            { t: "The app has no delete account button yet. To ask for your account to be removed, write to " },
            { t: email, href: `mailto:${email}` },
            { t: "." },
          ],
        },
      ],
    },
    {
      heading: "Open Source",
      blocks: [
        {
          kind: "text",
          body: [
            { t: "The app's source code is public, so you can check how it handles your data on " },
            { t: "GitHub", href: repo },
            { t: "." },
          ],
        },
      ],
    },
    {
      heading: "Contact",
      blocks: [
        {
          kind: "text",
          body: [
            { t: "Questions about privacy can be sent to " },
            { t: email, href: `mailto:${email}` },
            { t: "." },
          ],
        },
      ],
    },
  ],
};

const terms: Doc = {
  eyebrow: "Legal",
  title: "Terms of Service",
  navLabel: "Terms",
  subtitle: "Last Updated: December 2026",
  metaTitle: "Terms of Service | RideSync Group Ride App",
  description:
    "The terms that apply to the RideSync website and the open-source RideSync Flutter app for motorcycle group ride tracking and navigation.",
  path: "/terms",
  updated: "2026-12-28",
  intro: ["These terms apply to this website and to the RideSync Android app."],
  sections: [
    {
      heading: "Using RideSync",
      blocks: [
        {
          kind: "text",
          body: "RideSync is free. This website presents the app and offers its latest release as a download. The app is under active development, so features can change between releases.",
        },
      ],
    },
    {
      heading: "Ride Safely",
      blocks: [
        {
          kind: "text",
          body: "You are responsible for how you ride. Follow traffic laws and road signs, set up your ride before you move, and stop before you use your phone.",
        },
        {
          kind: "text",
          body: "Routes, turns, rider positions and fuel stations can be wrong, late or missing. Trust the road over the screen. RideSync is not an emergency service.",
        },
      ],
    },
    {
      heading: "Accounts and Ride Codes",
      blocks: [
        {
          kind: "text",
          body: "The app needs a Google account. Anyone with your ride code can join your ride and see the group's live positions, so share it only with people you want to ride with.",
        },
      ],
    },
    {
      heading: "Maps and Other Services",
      blocks: [
        {
          kind: "text",
          body: [
            { t: "Map data comes from " },
            { t: "OpenStreetMap contributors", href: "https://www.openstreetmap.org/copyright" },
            { t: ". Search, routes, fuel stations and weather come from other providers, which have their own terms and can be unavailable." },
          ],
        },
      ],
    },
    {
      heading: "Open Source",
      blocks: [
        {
          kind: "text",
          body: [
            { t: "The RideSync app is open source under the " },
            { t: "MIT License", href: `${repo}/blob/main/LICENSE` },
            { t: "." },
          ],
        },
      ],
    },
    {
      heading: "Ownership",
      blocks: [
        {
          kind: "text",
          body: "The RideSync branding, website design, animations and visual assets belong to the RideSync project unless otherwise stated.",
        },
      ],
    },
    {
      heading: "No Warranty",
      blocks: [
        {
          kind: "text",
          body: 'RideSync is provided "as is" without warranties of any kind.',
        },
      ],
    },
    {
      heading: "Limitation of Liability",
      blocks: [
        {
          kind: "text",
          body: "The creator shall not be held responsible for damages resulting from the use of the website or application.",
        },
      ],
    },
    {
      heading: "Updates",
      blocks: [
        {
          kind: "text",
          body: "These terms may change as RideSync evolves. The date at the top shows the latest version.",
        },
      ],
    },
    {
      heading: "Contact",
      blocks: [
        {
          kind: "text",
          body: [
            { t: "Questions about these terms can be sent to " },
            { t: email, href: `mailto:${email}` },
            { t: "." },
          ],
        },
      ],
    },
  ],
};

const faq: Doc = {
  eyebrow: "Support",
  title: "Frequently Asked Questions",
  navLabel: "FAQ",
  subtitle: "Answers about RideSync",
  metaTitle: "FAQ | RideSync Motorcycle Group Ride Tracking App",
  description:
    "Answers about RideSync: installing the Android app, motorcycle group ride tracking, live location sharing, ride data, offline rides and updates.",
  path: "/faq",
  updated: "2026-12-28",
  intro: [],
  faqs: [
    {
      title: "Getting started",
      items: [
        {
          q: "What is RideSync?",
          a: [
            { t: "RideSync is an open-source Android app for motorcycle group rides, created by Sai Varun Tej. It shows every rider on one live map, guides the group along a shared route and saves a summary of each ride. See " },
            { t: "all features", href: "/features" },
            { t: "." },
          ],
        },
        {
          q: "Is it free?",
          a: [
            { t: "Yes, completely. The code is public on " },
            { t: "GitHub", href: repo },
            { t: " under the MIT License." },
          ],
        },
        {
          q: "Which phones does it work on?",
          a: "Android phones. There is no iOS version yet.",
        },
        {
          q: "How do I install it?",
          a: [
            { t: "Download", href: "/download" },
            { t: " the latest APK and open it on your phone. RideSync is not on Google Play, so Android asks you to allow the install. Then sign in with Google and allow location and notifications." },
          ],
        },
        {
          q: "How do I update it?",
          a: [
            { t: "Download the latest APK and install it over your current version. If you still have version 1.0.0, uninstall it first. Its rides cannot be carried over. The " },
            { t: "release notes", href: `${repo}/releases` },
            { t: " list what changed." },
          ],
        },
        {
          q: "Do I need an account?",
          a: "Yes. You sign in with Google, which restores your rides on any phone. You choose the rider name that others see.",
        },
      ],
    },
    {
      title: "Riding",
      items: [
        {
          q: "How does motorcycle group ride tracking work?",
          a: "One rider hosts a ride and shares its six-character code. Everyone who joins appears on the same live map, so the group can see where each rider is.",
        },
        {
          q: "How many riders can join?",
          a: "Up to 16 can start together, each with their own color. More can join once the ride is under way, and they show in a neutral color.",
        },
        {
          q: "Can friends join after the ride starts?",
          a: "Yes. They enter the code and appear on everyone's map straight away. Joining closes when the host ends the ride.",
        },
        {
          q: "Can I ride solo?",
          a: "Yes. Choose a guided route or free roam and start riding. There is no code to share.",
        },
        {
          q: "What if I forget to end a ride?",
          a: "After five minutes without moving, RideSync asks if the ride is over. With no answer in 15 seconds, it ends and saves the ride. For longer breaks, tap Pause.",
        },
        {
          q: "Does it work offline?",
          a: "Partly. Maps, search, routes and group tracking need a connection. A ride finished offline is saved on your phone and uploads when you are back online.",
        },
      ],
    },
    {
      title: "Your data",
      items: [
        {
          q: "Who can see my location?",
          a: "Only the riders in your group ride, and only while you are riding in it. Your live position is removed when you finish, leave or lose connection. The route you rode stays in the group's ride summary.",
        },
        {
          q: "Why does it ask for location all the time?",
          a: "So your ride keeps recording when the screen is off or another app is open. RideSync records your route only during a ride.",
        },
        {
          q: "What data does RideSync store?",
          a: [
            { t: "Your account details and your rides, including routes and speeds. The " },
            { t: "Privacy Policy", href: "/privacy" },
            { t: " has the full list." },
          ],
        },
        {
          q: "Can I delete my rides or account?",
          a: [
            { t: "You can delete any ride from your history in the app. A deleted group ride stays available to the other riders. To have your account removed, write to " },
            { t: email, href: `mailto:${email}` },
            { t: "." },
          ],
        },
      ],
    },
    {
      title: "Help",
      items: [
        {
          q: "How do I report a bug or ask a question?",
          a: [
            { t: "Open an issue on " },
            { t: "GitHub", href: `${repo}/issues` },
            { t: " or write to " },
            { t: email, href: `mailto:${email}` },
            { t: "." },
          ],
        },
        {
          q: "Can I contribute?",
          a: [
            { t: "Yes. Code, bug reports and ideas are all welcome. The " },
            { t: "contributing guide", href: `${repo}/blob/main/CONTRIBUTING.md` },
            { t: " explains how to start." },
          ],
        },
      ],
    },
  ],
};

/** Every public document page, in the order the pages link to each other. */
export const docs = { features, guide, faq, privacy, terms } as const;

/** Served with a 404 status for unknown addresses. Never listed or indexed. */
const notFound: Doc = {
  eyebrow: "404",
  title: "Page Not Found",
  navLabel: "Not found",
  subtitle: "There is nothing at this address",
  metaTitle: "Page Not Found | RideSync",
  description: "This page does not exist or has moved.",
  path: "/404",
  updated: "2026-12-28",
  intro: [
    [
      { t: "The page may have moved, or the link may be mistyped. Start again from the " },
      { t: "home page", href: "/" },
      { t: ", see " },
      { t: "what RideSync does", href: "/features" },
      { t: " or " },
      { t: "download the app", href: "/download" },
      { t: "." },
    ],
  ],
};

export type DocKey = keyof typeof docs | "notFound";

export function getDoc(key: DocKey): Doc {
  return key === "notFound" ? notFound : docs[key];
}
