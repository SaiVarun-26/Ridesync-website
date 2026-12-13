/**
 * Per-route head updates. index.html carries the home page metadata; document
 * pages rewrite the same tags on mount so each URL has its own title,
 * description, canonical and social card.
 */
import { socialFor } from "@/config/site";

const ORIGIN = "https://ridesync-live.vercel.app";

function setMeta(attr: "name" | "property", key: string, content: string) {
  const el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (el) el.content = content;
}

export function applySeo({ title, description, path }: { title: string; description: string; path: string }) {
  const url = `${ORIGIN}${path}`;

  document.title = title;
  setMeta("name", "description", description);
  setMeta("property", "og:title", title);
  setMeta("property", "og:description", description);
  setMeta("property", "og:url", url);
  setMeta("name", "twitter:title", title);
  setMeta("name", "twitter:description", description);

  const card = socialFor(path);
  setMeta("property", "og:image", `${ORIGIN}${card.image}`);
  setMeta("property", "og:image:secure_url", `${ORIGIN}${card.image}`);
  setMeta("property", "og:image:alt", card.alt);
  setMeta("name", "twitter:image", `${ORIGIN}${card.image}`);
  setMeta("name", "twitter:image:alt", card.alt);

  const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (canonical) canonical.href = url;

  for (const link of document.head.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]')) {
    link.href = url;
  }
}
