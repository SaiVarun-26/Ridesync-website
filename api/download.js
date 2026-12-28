/**
 * GET /download (rewritten here by vercel.json)
 *
 * Sends the visitor straight to the APK of the newest RideSync release, so the
 * Download buttons start a download instead of opening GitHub. The file is looked
 * up on every release, whatever it is called, so publishing a new release with an
 * APK attached is all it takes to update the site.
 */
const RELEASES = "https://api.github.com/repos/SaiVarun-26/Ridesync/releases?per_page=10";

/** Served only when GitHub's API cannot be reached. */
const FALLBACK = "https://github.com/SaiVarun-26/Ridesync/releases/download/v1.1.0/app-release.apk";

/** The newest public release that has an APK. One still being prepared is skipped. */
function pickApk(releases) {
  for (const release of releases) {
    if (release.draft || release.prerelease) continue;
    const apk = release.assets.find((a) => a.state === "uploaded" && /\.apk$/i.test(a.name));
    if (apk) return apk.browser_download_url;
  }
  throw new Error("No release has an APK attached");
}

async function latestApk() {
  const response = await fetch(RELEASES, {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "ridesync-website" },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  return pickApk(await response.json());
}

export default async function handler(_request, response) {
  let url = FALLBACK;
  // Cached at the edge for five minutes, which also keeps within GitHub's API limit.
  let cache = "public, max-age=0, s-maxage=300, stale-while-revalidate=86400";
  try {
    url = await latestApk();
  } catch (error) {
    console.error("Latest APK lookup failed:", error);
    cache = "no-store";
  }
  response.setHeader("Cache-Control", cache);
  response.setHeader("X-Robots-Tag", "noindex");
  response.setHeader("Location", url);
  response.statusCode = 302;
  response.end();
}
