/**
 * Central place for links and brand values.
 * Every external link on the site comes from here.
 */
const repo = "https://github.com/SaiVarun-26/Ridesync";

export const site = {
  name: "RideSync",
  author: "Sai Varun",
  /** Full name, used by structured data. */
  founder: "Sai Varun Tej",
  /** Latest release, shown in structured data. */
  version: "1.1.0",
  /** Downloads the newest release's APK directly (see api/download.js). */
  apkUrl: "/download",
  githubUrl: "https://github.com/SaiVarun-26/Ridesync",
  /** The author's GitHub profile, used by the footer's Connect column. */
  profileUrl: "https://github.com/SaiVarun-26",
  linkedinUrl: "https://www.linkedin.com/in/saivaruntej/",
  email: "k.saivaruntej@gmail.com",
  /** Footer: real pages of the open source repository. */
  docsUrl: `${repo}#readme`,
  changelogUrl: `${repo}/releases`,
  /** Document pages rendered by this site. */
  featuresUrl: "/features",
  guideUrl: "/group-riding-guide",
  privacyUrl: "/privacy",
  termsUrl: "/terms",
  faqUrl: "/faq",
} as const;

/** 1200x630 social cards, one per public route. Absolute at render time. */
export const socialCards = {
  "/": {
    image: "/og-image.png",
    alt: "RideSync — Ride Together. Stay Connected.",
  },
  "/features": {
    image: "/og-features.png",
    alt: "RideSync — Motorcycle Group Ride Features",
  },
  "/group-riding-guide": {
    image: "/og-guide.png",
    alt: "RideSync — How to Plan a Motorcycle Group Ride",
  },
  "/faq": {
    image: "/og-faq.png",
    alt: "RideSync — Frequently Asked Questions",
  },
  "/privacy": {
    image: "/og-privacy.png",
    alt: "RideSync — Privacy Policy",
  },
  "/terms": {
    image: "/og-terms.png",
    alt: "RideSync — Terms of Service",
  },
} as const;

export function socialFor(path: string) {
  return socialCards[path as keyof typeof socialCards] ?? socialCards["/"];
}

export const colors = {
  brand: "#7c4dff",
  pink: "#ff4d9d",
  purple: "#b07cff",
  green: "#2ee59d",
  blue: "#3aa0ff",
  orange: "#ff9a3c",
} as const;
