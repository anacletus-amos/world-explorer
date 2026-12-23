/**
 * Responsive audit using headless Chrome and the DevTools Protocol.
 * Reports horizontal overflow and the elements that cause it at each width.
 *
 * Usage: node scripts/audit-viewport.mjs [baseUrl] [chromePath]
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const base = (process.argv[2] || "http://127.0.0.1:3100").replace(/\/$/, "");
const chromePath = process.argv[3] || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const widths = (process.env.AUDIT_WIDTHS || "360,390,768,1024,1366,1920").split(",").map(Number);
const pages = (process.env.AUDIT_PAGES || "/,/countries/tanzania,/countries/tanzania/culture,/gallery,/tourism-resources,/admin/login").split(",");
const showRects = process.env.AUDIT_RECTS === "1";
const screenshotDir = process.env.AUDIT_SCREENSHOT_DIR || "";

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "we-chrome-audit-"));
const chrome = spawn(chromePath, [
  "--headless=new", "--disable-gpu", "--disable-extensions", "--no-first-run", "--no-default-browser-check",
  "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank",
], { stdio: "ignore" });

function waitForPort() {
  const file = path.join(profile, "DevToolsActivePort");
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const timer = setInterval(() => {
      if (fs.existsSync(file)) {
        clearInterval(timer);
        resolve(Number(fs.readFileSync(file, "utf8").split("\n")[0]));
      } else if (Date.now() - started > 15000) {
        clearInterval(timer);
        reject(new Error("Chrome did not expose a debugging port."));
      }
    }, 120);
  });
}

const port = await waitForPort();
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const pageTarget = targets.find((t) => t.type === "page");
if (!pageTarget) throw new Error("No page target found.");

const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });

let id = 0;
const pending = new Map();
const listeners = new Map();
let consoleErrors = [];
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
  } else if (msg.method && listeners.has(msg.method)) {
    for (const fn of listeners.get(msg.method)) fn(msg.params);
  } else if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
    consoleErrors.push((msg.params.args || []).map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
  } else if (msg.method === "Runtime.exceptionThrown") {
    consoleErrors.push((msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text || "Uncaught exception").slice(0, 300));
  } else if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
    consoleErrors.push(`${msg.params.entry.text} ${msg.params.entry.url || ""}`.trim().slice(0, 300));
  }
};
function send(method, params = {}) {
  const messageId = ++id;
  ws.send(JSON.stringify({ id: messageId, method, params }));
  return new Promise((resolve, reject) => pending.set(messageId, { resolve, reject }));
}
function once(method) {
  return new Promise((resolve) => {
    const fn = (params) => { listeners.get(method).delete(fn); resolve(params); };
    if (!listeners.has(method)) listeners.set(method, new Set());
    listeners.get(method).add(fn);
  });
}

await send("Page.enable");
await send("Runtime.enable");
await send("Log.enable");

const expression = `(() => {
  const vw = document.documentElement.clientWidth;
  const scrollable = (el) => {
    for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
      const ox = getComputedStyle(node).overflowX;
      if (ox === "auto" || ox === "scroll" || ox === "hidden") return true;
    }
    return false;
  };
  const offenders = [];
  for (const el of document.querySelectorAll("body *")) {
    const r = el.getBoundingClientRect();
    if (!r.width || r.right <= vw + 1) continue;
    const s = getComputedStyle(el);
    if (s.position === "fixed" || scrollable(el)) continue;
    offenders.push({
      tag: el.tagName.toLowerCase(),
      cls: String(el.className || "").slice(0, 90),
      right: Math.round(r.right),
      width: Math.round(r.width),
    });
  }
  return JSON.stringify({ vw, scrollWidth: document.documentElement.scrollWidth, offenders: offenders.slice(0, 12),
    rects: Object.fromEntries([".hero", ".hero__content-wrap", ".hero__content", ".hero h1", ".country-nav", "main", ".container"].map((sel) => {
      const el = document.querySelector(sel);
      if (!el) return [sel, null];
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return [sel, { left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, whiteSpace: s.whiteSpace, fontSize: s.fontSize }];
    })) });
})()`;

let failures = 0;
for (const width of widths) {
  await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
  for (const page of pages) {
    consoleErrors = [];
    const loaded = once("Page.loadEventFired");
    await send("Page.navigate", { url: `${base}${page}` });
    await Promise.race([loaded, new Promise((r) => setTimeout(r, 12000))]);
    // Let streamed Server Component content replace any loading skeleton.
    await new Promise((r) => setTimeout(r, Number(process.env.AUDIT_SETTLE_MS || 600)));
    const result = await send("Runtime.evaluate", { expression, returnByValue: true });
    const data = JSON.parse(result.result.value || "{}");
    const overflow = data.scrollWidth > data.vw + 1 || data.offenders.length > 0;
    if (overflow) failures += 1;
    console.log(`${overflow ? "OVERFLOW" : "OK      "} ${String(width).padStart(4)}px ${page}  (viewport ${data.vw}, scrollWidth ${data.scrollWidth})`);
    for (const o of data.offenders) console.log(`           ${o.tag}.${o.cls} width=${o.width} right=${o.right}`);
    if (showRects) for (const [sel, r] of Object.entries(data.rects)) console.log(`           ${sel}: ${r ? `left=${r.left} right=${r.right} width=${r.width} scroll=${r.scrollWidth}/${r.clientWidth} whiteSpace=${r.whiteSpace} font=${r.fontSize}` : "not found"}`);
    if (consoleErrors.length) {
      console.log(`           console errors (${consoleErrors.length}):`);
      for (const message of [...new Set(consoleErrors)].slice(0, 5)) console.log(`             - ${message}`);
    }
    if (screenshotDir) {
      const shot = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
      fs.mkdirSync(screenshotDir, { recursive: true });
      const name = `${(page.replace(/[^a-z0-9]+/gi, "_") || "home").replace(/^_|_$/g, "") || "home"}-${width}.png`;
      fs.writeFileSync(path.join(screenshotDir, name), Buffer.from(shot.data, "base64"));
    }
  }
}

ws.close();
chrome.kill();
setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* Windows lock */ } }, 500);
console.log(failures ? `\n${failures} overflowing page/width combinations.` : "\nNo horizontal overflow detected.");
if (failures) process.exitCode = 1;
