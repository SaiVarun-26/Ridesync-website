/**
 * Copy for the document pages. Kept as data so the page shell stays fixed and
 * every route shares the same layout and motion.
 */

export type InlineText = { t: string; href?: string };
/** A paragraph is either plain text or a run of fragments, some of which link. */
export type Paragraph = string | InlineText[];

export type DocBlock =
  | { kind: "text"; body: Paragraph }
  | { kind: "list"; intro?: Paragraph; items: string[] };

export interface DocSection {
  heading: string;
  blocks: DocBlock[];
}

export interface FaqItem {
  q: string;
  a: Paragraph;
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
  intro: Paragraph[];
  sections?: DocSection[];
  faqs?: FaqItem[];
}

const email = "k.saivaruntej@gmail.com";
const repo = "https://github.com/SaiVarun-26/Ridesync";

const privacy: Doc = {
  eyebrow: "Legal",
  title: "Privacy Policy",
  navLabel: "Privacy",
  subtitle: "Last Updated: November 2026",
  metaTitle: "Privacy Policy | RideSync Group Ride App",
  description:
    "How the RideSync website handles information. It is an informational landing page for the open-source motorcycle group ride tracking app and collects no personal data.",
  path: "/privacy",
  intro: [
    "RideSync is an open-source Flutter app for motorcycle group rides, created by Sai Varun Tej.",
    "The RideSync website is an informational landing page for that app. It does not require user accounts or collect personal information.",
  ],
  sections: [
    {
      heading: "Information Collection",
      blocks: [
        { kind: "text", body: "The website does not collect:" },
        {
          kind: "list",
          items: [
            "Names",
            "Email addresses",
            "Passwords",
            "GPS locations",
            "Ride history",
            "Personal identifiers",
          ],
        },
        {
          kind: "text",
          body: "Anonymous website traffic statistics may be collected through Vercel Analytics to understand overall visitor activity. This information is aggregated and is not used to identify individual users.",
        },
      ],
    },
    {
      heading: "External Links",
      blocks: [
        {
          kind: "text",
          body: "The website links to GitHub, LinkedIn and email. Those services are governed by their own privacy policies.",
        },
      ],
    },
    {
      heading: "Open Source",
      blocks: [
        {
          kind: "text",
          body: "RideSync is fully open source. The complete source code is publicly available on GitHub.",
        },
      ],
    },
    {
      heading: "Contact",
      blocks: [
        { kind: "text", body: "Questions regarding this website may be directed to:" },
        { kind: "text", body: [{ t: email, href: `mailto:${email}` }] },
      ],
    },
  ],
};

const terms: Doc = {
  eyebrow: "Legal",
  title: "Terms of Service",
  navLabel: "Terms",
  subtitle: "Last Updated: November 2026",
  metaTitle: "Terms of Service | RideSync Group Ride App",
  description:
    "The terms that apply to the RideSync website and the open-source RideSync Flutter app for motorcycle group ride tracking and navigation.",
  path: "/terms",
  intro: [],
  sections: [
    {
      heading: "Website Usage",
      blocks: [
        {
          kind: "text",
          body: "RideSync exists to showcase the open-source motorcycle group ride app, provide documentation and distribute releases.",
        },
      ],
    },
    {
      heading: "Open Source",
      blocks: [
        {
          kind: "text",
          body: [
            { t: "The RideSync application is open source. Licensing information is available in the " },
            { t: "GitHub repository", href: repo },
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
        { kind: "text", body: "These terms may change as RideSync evolves." },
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
    "Answers about RideSync: motorcycle group ride tracking, live location sharing, supported platforms, ride data, licensing and how to contribute.",
  path: "/faq",
  intro: [
    "RideSync is an open-source Flutter app for motorcycle group rides. It shares live rider locations, gives the group one navigation view and keeps the record of every ride.",
  ],
  faqs: [
    {
      q: "What is RideSync?",
      a: "RideSync is an open-source Flutter app for motorcycle group rides. It gives live rider tracking, group navigation and a summary of every ride.",
    },
    {
      q: "How does motorcycle group ride tracking work?",
      a: "One rider hosts a ride room and shares its join code. Every rider who joins appears on the same live map, so the whole group sees where the others are while the ride runs.",
    },
    {
      q: "Can I use RideSync for solo rides?",
      a: "Yes. A solo ride needs no room or code. Choose guided navigation along a route or free roam, then track the ride as it happens.",
    },
    {
      q: "Is RideSync free?",
      a: "Yes. RideSync is completely free and open source. The code is public on GitHub.",
    },
    {
      q: "Which platforms are supported?",
      a: "RideSync runs on Android today. An iOS build is not available yet.",
    },
    {
      q: "Does RideSync collect ride data?",
      a: "The website does not collect ride data. A ride room shares location only while the group rides. Any future in-app data collection will be clearly documented inside the app.",
    },
    {
      q: "Can I contribute?",
      a: [
        { t: "Yes. Contributions, bug reports and feature requests are welcome through " },
        { t: "GitHub", href: repo },
        { t: "." },
      ],
    },
    {
      q: "Who built RideSync?",
      a: "RideSync was created by Sai Varun Tej.",
    },
    {
      q: "Where can I download it?",
      a: [
        { t: "The latest release is available on " },
        { t: "GitHub Releases", href: `${repo}/releases` },
        { t: "." },
      ],
    },
  ],
};

export const docs = { privacy, terms, faq } as const;

export type DocKey = keyof typeof docs;
