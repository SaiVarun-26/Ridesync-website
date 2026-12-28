/**
 * Runtime audit of the built site.
 *
 * Serves dist/ on 127.0.0.1, drives headless Chrome over the DevTools protocol
 * and checks each route for: console errors and warnings (React hydration
 * warnings show up here), uncaught exceptions, failed requests, a hydrated
 * React tree, and horizontal overflow at mobile and desktop widths.
 *
 * Usage: node scripts/runtime-audit.mjs
 * Exit code 1 when an error is found.
 */
import { createServer } from "node:http";
import { readFile, rm, mkdtemp } from "node:fs/promises";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");
const PORT = 4731;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const CHROME =
  process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";

const routes = ["/", "/features", "/group-riding-guide", "/faq", "/privacy", "/terms"];
const viewports = [
  { name: "mobile", width: 390, height: 844, scale: 3, mobile: true },
  { name: "desktop", width: 1440, height: 900, scale: 1, mobile: false },
];

const errors = [];
const warnings = [];
const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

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

const server = createServer(async (request, response) => {
  const url = new URL(request.url, ORIGIN);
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
});

await new Promise((resolve) => server.listen(PORT, "127.0.0.1", resolve));

// Chrome writes its devtools port into this file when started with port 0.
const profile = await mkdtemp(path.join(tmpdir(), "ridesync-audit-"));
const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--disable-background-networking",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function devtoolsPort() {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      const text = await readFile(path.join(profile, "DevToolsActivePort"), "utf8");
      return Number(text.split("\n")[0]);
    } catch {
      await sleep(150);
    }
  }
  throw new Error("Chrome did not open a devtools port");
}

const port = await devtoolsPort();
const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
const socket = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});

let nextId = 0;
const pending = new Map();
/** Event listeners by `${sessionId}:${method}`. */
const listeners = new Map();

socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
    return;
  }
  const key = `${message.sessionId}:${message.method}`;
  for (const listener of listeners.get(key) ?? []) listener(message.params);
});

function send(method, params = {}, sessionId) {
  const id = ++nextId;
  socket.send(JSON.stringify({ id, method, params, sessionId }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

function on(sessionId, method, handler) {
  const key = `${sessionId}:${method}`;
  listeners.set(key, [...(listeners.get(key) ?? []), handler]);
}

const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });

await send("Page.enable", {}, sessionId);
await send("Runtime.enable", {}, sessionId);
await send("Log.enable", {}, sessionId);
await send("Network.enable", {}, sessionId);

const consoleMessages = [];
const exceptions = [];
const failedRequests = [];

on(sessionId, "Runtime.consoleAPICalled", ({ type, args }) => {
  const text = args
    .map((arg) => arg.value ?? arg.description ?? arg.unserializableValue ?? "")
    .join(" ");
  consoleMessages.push({ type, text });
});
on(sessionId, "Runtime.exceptionThrown", ({ exceptionDetails }) => {
  exceptions.push(exceptionDetails.exception?.description ?? exceptionDetails.text);
});
on(sessionId, "Log.entryAdded", ({ entry }) => {
  if (entry.level === "error" || entry.level === "warning")
    consoleMessages.push({ type: `log:${entry.level}`, text: `${entry.text} ${entry.url ?? ""}`.trim() });
});
on(sessionId, "Network.loadingFailed", ({ errorText, blockedReason }) => {
  failedRequests.push(`${errorText}${blockedReason ? ` (${blockedReason})` : ""}`);
});

const evaluate = async (expression) => {
  const { result, exceptionDetails } = await send(
    "Runtime.evaluate",
    { expression, awaitPromise: true, returnByValue: true },
    sessionId,
  );
  if (exceptionDetails) throw new Error(exceptionDetails.text);
  return result.value;
};

const layoutProbe = `(() => {
  // SVG geometry (logo paths, icons) can sit outside the box without causing
  // a scrollbar, so only real HTML boxes are checked.
  const wide = [...document.querySelectorAll("body *")]
    .filter((el) => {
      if (!(el instanceof HTMLElement)) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && (rect.right > window.innerWidth + 1 || rect.left < -1);
    })
    .slice(0, 5)
    .map((el) => el.tagName.toLowerCase() + "." + (el.className || "").toString().slice(0, 60));
  const canvas = document.querySelector("canvas");
  const header = document.querySelector("header");
  return {
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    wide,
    h1: (document.querySelector("h1")?.innerText ?? "").replace(/\\s+/g, " ").trim(),
    canvas: document.querySelectorAll("canvas").length,
    canvasOpacity: canvas ? Number(getComputedStyle(canvas).opacity) : null,
    headerOpacity: header ? Number(getComputedStyle(header).opacity) : null,
    rooted: document.querySelector("#root")?.childElementCount ?? 0,
    hydrated: !!document.querySelector("#root")?.firstElementChild,
  };
})()`;

const results = [];
for (const route of routes) {
  for (const viewport of viewports) {
    consoleMessages.length = 0;
    exceptions.length = 0;
    failedRequests.length = 0;

    await send(
      "Emulation.setDeviceMetricsOverride",
      {
        width: viewport.width,
        height: viewport.height,
        deviceScaleFactor: viewport.scale,
        mobile: viewport.mobile,
      },
      sessionId,
    );
    const loaded = new Promise((resolve) => on(sessionId, "Page.loadEventFired", resolve));
    await send("Page.navigate", { url: `${ORIGIN}${route}` }, sessionId);
    await loaded;

    // Wait for the intro/reveal to bring the header in, and time how long it
    // took. A header stuck at 0 opacity means the animation never started.
    const started = Date.now();
    let headerOpacity = 0;
    while (Date.now() - started < 20000) {
      headerOpacity = await evaluate(
        `Number(getComputedStyle(document.querySelector("header")).opacity)`,
      ).catch(() => 0);
      if (headerOpacity > 0.5) break;
      await sleep(250);
    }
    const revealMs = Date.now() - started;
    // Time for the timeline to advance after it has started.
    await sleep(1200);
    const probe = await evaluate(layoutProbe);
    probe.revealMs = revealMs;

    const label = `${route} (${viewport.name} ${viewport.width}px)`;
    for (const message of exceptions) fail(`${label}: uncaught exception: ${message.split("\n")[0]}`);
    for (const message of consoleMessages) {
      // Vercel Analytics has no endpoint outside Vercel, so its script 404s here.
      if (message.text.includes("_vercel")) continue;
      if (message.type === "error" || message.type === "log:error")
        fail(`${label}: console error: ${message.text.slice(0, 200)}`);
      else if (message.type === "warning" || message.type === "warn" || message.type === "log:warning")
        warn(`${label}: console warning: ${message.text.slice(0, 200)}`);
    }
    for (const request of failedRequests) {
      // Vercel Analytics has no endpoint outside Vercel; the request 404s locally.
      if (request.includes("_vercel")) continue;
      warn(`${label}: request failed: ${request}`);
    }
    if (!probe.hydrated) fail(`${label}: #root is still empty after load`);
    if (!probe.h1) fail(`${label}: no <h1> text after render`);
    if (route === "/" && probe.canvas === 0) fail(`${label}: no canvas (Three.js scene) after load`);
    if (route === "/" && !(probe.canvasOpacity > 0))
      fail(`${label}: canvas opacity is still ${probe.canvasOpacity} (intro did not run)`);
    if (!(probe.headerOpacity > 0.5)) fail(`${label}: header opacity is ${probe.headerOpacity} (reveal did not run)`);
    // Decorative, absolutely positioned text may extend past the box; what
    // matters is that the document itself never scrolls sideways.
    if (probe.wide.length)
      warn(`${label}: ${probe.wide.length} wide element(s), clipped by an ancestor: ${probe.wide.join(", ")}`);
    if (probe.scrollWidth > probe.innerWidth + 1)
      fail(`${label}: page scrolls horizontally (${probe.scrollWidth} > ${probe.innerWidth})`);

    results.push({ route, viewport: viewport.name, ...probe });
    if (probe.revealMs > 15000) warn(`${label}: header reveal took ${probe.revealMs}ms`);
  }
}

socket.close();
chrome.kill();
server.close();
// Chrome can still hold files in its profile for a moment; cleanup is best effort.
await sleep(500);
await rm(profile, { recursive: true, force: true }).catch(() => {});

const line = (status, message) => console.log(`  ${status} ${message}`);
console.log(`Rendered ${routes.length} routes at ${viewports.length} viewports in headless Chrome\n`);
for (const result of results) {
  console.log(
    `  ${result.route.padEnd(9)} ${result.viewport.padEnd(8)} reveal ${String(result.revealMs).padStart(5)}ms header ${result.headerOpacity.toFixed(2)} canvas ${result.canvas}@${result.canvasOpacity} scroll ${result.scrollWidth}/${result.innerWidth}`,
  );
  console.log(`  ${"".padEnd(9)} ${"".padEnd(8)} h1 "${result.h1.slice(0, 60)}"`,
  );
}
console.log("");
for (const message of warnings) line("warn", message);
for (const message of errors) line("fail", message);
console.log(`\n${errors.length === 0 ? "PASS" : "FAIL"} — ${errors.length} error(s), ${warnings.length} warning(s)`);
process.exit(errors.length === 0 ? 0 : 1);
