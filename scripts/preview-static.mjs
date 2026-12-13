/**
 * Static server for auditing dist/ locally.
 *
 * Same clean-URL mapping as the runtime audit, plus a stub for the Vercel
 * Analytics script, which does not exist outside Vercel and would otherwise
 * log a 404 in the console of every page.
 *
 * Usage: node scripts/preview-static.mjs [port]
 */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";

const dist = path.join(process.cwd(), "dist");
const port = Number(process.argv[2] ?? 4732);

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".xml": "application/xml",
  ".txt": "text/plain",
  ".webmanifest": "application/manifest+json",
};

createServer(async (request, response) => {
  const url = new URL(request.url, `http://127.0.0.1:${port}`);

  if (url.pathname.startsWith("/_vercel/")) {
    response.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" });
    response.end("/* analytics stub for local audits */");
    return;
  }

  let file = path.join(dist, decodeURIComponent(url.pathname));
  if (url.pathname === "/") file = path.join(dist, "index.html");
  else if (!path.extname(file)) file = `${file}.html`;

  try {
    const body = await readFile(file);
    response.writeHead(200, { "Content-Type": types[path.extname(file)] ?? "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain" });
    response.end("not found");
  }
}).listen(port, "127.0.0.1", () => console.log(`dist on http://127.0.0.1:${port}`));
