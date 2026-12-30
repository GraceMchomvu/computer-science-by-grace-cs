#!/usr/bin/env node
/* Local check for the admin stats page and visit counter.
   Serves the site, records visits against a throwaway Abacus namespace,
   and opens the admin page. Does not write the live gracecs-site counters.
*/
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, join, normalize, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

function loadPlaywright() {
  try {
    return createRequire(import.meta.url)("playwright");
  } catch (e) {
    return createRequire("/tmp/pw/package.json")("playwright");
  }
}
const { chromium } = loadPlaywright();

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PREFIX = "/computer-science-by-grace-cs";
const USER = "stats-check";
const PASS = randomBytes(18).toString("hex");
const HASH = createHash("sha256").update(USER + ":" + PASS, "utf8").digest("hex");
const NS = "gracecs-t" + Date.now().toString(36);
const shots = "/opt/cursor/artifacts";
mkdirSync(shots, { recursive: true });

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function shaFile() {
  const src = readFileSync(join(root, "assets", "admin-config.js"), "utf8");
  assert(!src.includes(PASS) && !src.includes(USER), "admin-config.js must not contain a username or password");
  assert(/window\.GCS_ADMIN_HASH\s*=\s*"[a-f0-9]{64}"/.test(src), "hash must be a SHA-256 hex digest");
}

function runPassphrase(lines) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ["scripts/set-admin-passphrase.mjs"], { cwd: root });
    let err = "";
    child.stderr.on("data", (b) => { err += b; });
    child.stdout.on("data", () => {});
    child.on("close", (code) => resolve({ code, err }));
    child.stdin.write(lines);
    child.stdin.end();
  });
}

async function checkPassphraseScript() {
  const file = join(root, "assets", "admin-config.js");
  const orig = readFileSync(file, "utf8");
  try {
    const mismatch = await runPassphrase(USER + "\nabcdefghijk\ndifferent-one\n");
    assert(mismatch.code === 1, "mismatched password should fail");
    assert(readFileSync(file, "utf8") === orig, "failed run must not change the hash file");
    const short = await runPassphrase(USER + "\nshort\nshort\n");
    assert(short.code === 1, "short password should fail");
    const ok = await runPassphrase(USER + "\n" + PASS + "\n" + PASS + "\n");
    assert(ok.code === 0, "sign-in script failed: " + ok.err);
    const next = readFileSync(file, "utf8");
    assert(next.includes(HASH), "hash was not written");
    assert(!next.includes(PASS) && !next.includes(USER), "username or password leaked into admin-config.js");
  } finally {
    writeFileSync(file, orig);
  }
}

function configCases() {
  const src = readFileSync(join(root, "assets", "stats-namespace.js"), "utf8");
  const sandbox = { window: {}, location: { hostname: "", search: "", pathname: "" } };
  const fn = new Function("window", "globalThis", src + "\nreturn window;");
  const live = fn({ location: { hostname: "gracemchomvu.github.io", search: "", pathname: "/computer-science-by-grace-cs/" } }, {});
  assert(live.GCS_STATS.ns === "gracecs-site", "live host namespace");
  assert(live.GCS_STATS.live === true, "live flag");
  const apex = fn({ location: { hostname: "csbygrace.com", search: "", pathname: "/" } }, {});
  assert(apex.GCS_STATS.ns === "gracecs-site" && apex.GCS_STATS.live === true, "custom domain namespace");
  const www = fn({ location: { hostname: "www.csbygrace.com", search: "", pathname: "/" } }, {});
  assert(www.GCS_STATS.ns === "gracecs-site" && www.GCS_STATS.live === true, "www namespace");
  const local = fn({ location: { hostname: "127.0.0.1", search: "", pathname: PREFIX + "/" } }, {});
  assert(local.GCS_STATS.ns === "gracecs-site-preview", "preview namespace");
  const sneaky = fn({ location: { hostname: "127.0.0.1", search: "?counters=live", pathname: PREFIX + "/index.html" } }, {});
  assert(sneaky.GCS_STATS.ns === "gracecs-site-preview", "public pages must ignore counters=live");
  const adminLive = fn({ location: { hostname: "127.0.0.1", search: "?counters=live", pathname: PREFIX + "/admin/stats.html" } }, {});
  assert(adminLive.GCS_STATS.ns === "gracecs-site" && adminLive.GCS_STATS.readingLive && !adminLive.GCS_STATS.live, "admin may read live counters");
  const key = live.gcsDownloadKey("materials/Year13/Paper4_Week1_Evidence_Starter.docx");
  assert(key === "dl-Paper4_Week1_Evidence_Starter", "download key " + key);
  const meta = JSON.parse(readFileSync(join(root, "assets", "track-meta.json"), "utf8"));
  assert(!Object.prototype.hasOwnProperty.call(meta, "downloads"), "track-meta must not list a downloads section");
  assert(meta.pastPaperIds.includes("7e287ecedc11"), "past paper id");
  assert(!src.includes(PASS), "namespace file clean");
  void sandbox;
}

function siteFiles() {
  const pages = ["index.html", "igcse-0478.html", "as-9618.html", "a-level-9618.html", "premium.html", "reader.html"];
  for (const page of pages) {
    const html = readFileSync(join(root, page), "utf8");
    assert(html.includes('src="assets/stats-namespace.js?v=csbygrace"'), page + " missing namespace script");
    assert(html.includes('src="assets/visits.js?v=csbygrace"'), page + " missing visits.js");
    assert(!html.includes("admin/stats"), page + " links to admin");
  }
  const missing = readFileSync(join(root, "404.html"), "utf8");
  assert(missing.includes("/assets/stats-namespace.js?v=csbygrace"), "404 namespace");
  assert(missing.includes("/assets/visits.js?v=csbygrace"), "404 visits");
  const admin = readFileSync(join(root, "admin", "stats.html"), "utf8");
  assert(/noindex,\s*nofollow/.test(admin), "admin noindex");
  assert(!admin.includes("visits.js"), "admin page must not record its own visit");
  const robots = readFileSync(join(root, "robots.txt"), "utf8");
  assert(robots.includes("Disallow: /admin/"), "robots admin");
  const map = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert(!map.includes("/admin"), "sitemap must not list admin");
}

function serve() {
  const types = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json",
    ".webp": "image/webp",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".txt": "text/plain; charset=utf-8",
    ".xml": "application/xml"
  };
  return createServer((req, res) => {
    let url = decodeURIComponent((req.url || "/").split("?")[0]);
    if (url === PREFIX || url.startsWith(PREFIX + "/")) url = url.slice(PREFIX.length) || "/";
    if (url.endsWith("/")) url += "index.html";
    const file = normalize(join(root, url));
    if (!file.startsWith(root)) {
      res.writeHead(403);
      res.end("no");
      return;
    }
    try {
      const data = readFileSync(file);
      res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream", "cache-control": "no-store" });
      res.end(data);
    } catch (e) {
      const page = readFileSync(join(root, "404.html"));
      res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
      res.end(page);
    }
  });
}

async function abacusGet(key) {
  for (let i = 0; i < 6; i++) {
    const res = await fetch("https://abacus.jasoncameron.dev/get/" + NS + "/" + encodeURIComponent(key));
    if (res.status === 404) return 0;
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 3000));
      continue;
    }
    if (!res.ok) throw new Error("abacus " + res.status + " " + key);
    const data = await res.json();
    return data.value;
  }
  throw new Error("abacus rate limit " + key);
}

async function main() {
  shaFile();
  configCases();
  siteFiles();
  await checkPassphraseScript();
  shaFile();
  console.log("static checks ok, namespace", NS);

  const server = serve();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const base = "http://127.0.0.1:" + port + PREFIX;
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"]
  });

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await context.route(/admin-config\.js/, (route) => {
      route.fulfill({
        status: 200,
        contentType: "text/javascript",
        body: 'window.GCS_ADMIN_HASH = "' + HASH + '";\n'
      });
    });
    await context.addInitScript((ns) => {
      let stored;
      Object.defineProperty(window, "GCS_STATS", {
        configurable: true,
        get() { return stored; },
        set(v) {
          if (v && v.ns === "gracecs-site-preview") v.ns = ns;
          stored = v;
        }
      });
    }, NS);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (err) => errors.push(String(err)));
    page.on("response", (res) => {
      if (res.status() >= 400) errors.push(res.status() + " " + res.url());
    });
    const hits = [];
    page.on("request", (req) => {
      const url = req.url();
      if (url.includes("abacus.jasoncameron.dev/hit/")) hits.push(url);
    });

    async function open(path, needle) {
      const before = hits.length;
      const seen = needle
        ? page.waitForResponse((res) => res.url().includes("/hit/") && res.url().includes(needle), { timeout: 15000 })
        : null;
      await page.goto(base + path, { waitUntil: "domcontentloaded" });
      if (seen) await seen;
      await page.waitForTimeout(200);
      const fresh = hits.slice(before);
      assert(fresh.every((u) => u.includes("/hit/" + NS + "/")), "hit left the test namespace: " + fresh.join(" "));
      return fresh;
    }

    let batch = await open("/", "/page-home");
    assert(batch.some((u) => u.endsWith("/visits")), "home should count a session");
    assert(batch.some((u) => u.includes("/page-home")), "home page view");
    assert(batch.some((u) => u.includes("/pageviews")), "pageviews total");
    assert(batch.some((u) => /\/pvd-\d{4}-\d{2}-\d{2}/.test(u)), "page views per day");
    assert(batch.some((u) => /\/day-\d{4}-\d{2}-\d{2}/.test(u)), "session day");
    assert(batch.some((u) => u.endsWith("/uniques")), "unique visitor");

    batch = await open("/igcse-0478.html", "/page-igcse-0478");
    assert(batch.some((u) => u.includes("/page-igcse-0478")), "igcse page view");
    assert(!batch.some((u) => u.endsWith("/visits")), "second page is the same session");
    assert(!batch.some((u) => u.endsWith("/uniques")), "unique is once per browser");

    batch = await open("/reader.html?doc=7e287ecedc11", "/page-reader-7e287ecedc11");
    assert(batch.some((u) => u.includes("/page-reader-7e287ecedc11")), "past-paper reader view");

    batch = await open("/a-level-9618.html", "/page-a-level-9618");
    assert(batch.some((u) => u.includes("/page-a-level-9618")), "a level page view");
    const link = page.locator('a[href*="Paper4_Week1_Evidence_Starter.docx"]');
    await link.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.waitForFunction(() => {
      const el = document.querySelector('a[href*="Paper4_Week1_Evidence_Starter.docx"]');
      if (!el) return false;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return cs.visibility !== "hidden" && parseFloat(cs.opacity) > 0.4 && r.width > 2 && r.bottom > 0 && r.top < window.innerHeight;
    }, null, { timeout: 8000 });
    const downloadPromise = page.waitForEvent("download");
    const dlHit = page.waitForResponse((res) => res.url().includes("/dl-Paper4_Week1_Evidence_Starter"), { timeout: 15000 });
    await link.click();
    const download = await downloadPromise;
    await download.cancel().catch(() => {});
    await dlHit;
    assert(hits.some((u) => u.includes("/dl-Paper4_Week1_Evidence_Starter")), "download click counted");

    batch = await open("/this-page-does-not-exist", "/page-404");
    assert(batch.some((u) => u.includes("/page-404")), "404 counted, got " + batch.join(" "));

    await open("/as-9618.html", "/page-as-9618");
    await open("/premium.html", "/page-premium");
    assert(hits.some((u) => u.includes("/page-as-9618")), "as page");
    assert(hits.some((u) => u.includes("/page-premium")), "premium page");

    const home = await abacusGet("page-home");
    const past = await abacusGet("page-reader-7e287ecedc11");
    const dl = await abacusGet("dl-Paper4_Week1_Evidence_Starter");
    const visits = await abacusGet("visits");
    const uniques = await abacusGet("uniques");
    assert(home >= 1 && past >= 1 && dl >= 1 && visits >= 1 && uniques >= 1, "abacus did not store hits " + JSON.stringify({ home, past, dl, visits, uniques }));

    const adminHitsBefore = hits.length;
    await page.waitForTimeout(11000);
    await page.goto(base + "/admin/stats.html", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(500);
    assert(hits.length === adminHitsBefore, "admin page must not record a visit");
    await page.waitForSelector("[data-gate=locked]");
    await page.screenshot({ path: join(shots, "admin-login.png"), fullPage: true });
    await page.fill("#user", "nope");
    await page.fill("#pass", "not-the-password");
    await page.click("#gateForm button[type=submit]");
    await page.waitForSelector("#gateError");
    const gateError = await page.textContent("#gateError");
    assert(gateError === "Incorrect username or password", "wrong sign-in message: " + gateError);
    assert(await page.getAttribute("html", "data-gate") === "locked", "still locked");
    assert(!(await page.locator("body").innerText()).includes("No passphrase is set yet"), "setup instructions must stay off the page");

    await page.fill("#user", USER);
    await page.fill("#pass", PASS);
    await page.click("#gateForm button[type=submit]");
    await page.waitForSelector("#dash:not([hidden])");
    await page.waitForFunction(() => document.documentElement.getAttribute("data-summary") === "1", null, { timeout: 150000 });
    const shown = await page.evaluate(() => {
      const el = document.documentElement;
      return {
        visits: el.getAttribute("data-visits"),
        uniques: el.getAttribute("data-uniques"),
        home: el.getAttribute("data-home"),
        igcse: el.getAttribute("data-igcse"),
        pv: el.getAttribute("data-pv-today"),
        ns: el.getAttribute("data-ns")
      };
    });
    assert(shown.ns === NS, "dashboard namespace " + shown.ns);
    assert(shown.visits === String(visits), "visits UI " + shown.visits + " vs " + visits);
    assert(shown.uniques === String(uniques), "uniques UI " + shown.uniques);
    assert(shown.home === String(home), "home UI " + shown.home);
    assert(Number(shown.igcse) >= 1, "igcse UI");
    assert(Number(shown.pv) >= 5, "page views today " + shown.pv);
    const dashText = await page.locator("#dash").innerText();
    assert(!/\bDownloads\b/.test(dashText), "downloads section must be gone");
    assert(await page.locator("#dlList, #dlSub").count() === 0, "download list markup removed");
    assert(await page.locator("h2", { hasText: "Notes people opened" }).count() === 1, "notes section still present");
    assert(await page.locator("h2", { hasText: "Past-paper practice" }).count() === 1, "past-paper section still present");
    await page.waitForFunction(() => document.documentElement.getAttribute("data-pastpaper") === "1" || Number(document.documentElement.getAttribute("data-pastpaper")) >= 1, null, { timeout: 150000 });

    await page.click("#modeViews");
    await page.waitForSelector("svg.admin-chart, #chartWrap .admin-empty");
    const exclude = await page.evaluate(() => localStorage.getItem("gcs-exclude-counts"));
    assert(exclude === "1", "signing in should exclude this browser");

    const afterExclude = hits.length;
    await page.goto(base + "/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(600);
    assert(hits.length === afterExclude, "excluded browser must not count");

    const realErrors = errors.filter((e) => !/favicon/i.test(e) && !/this-page-does-not-exist/.test(e));
    assert(realErrors.length === 0, "console errors:\n" + realErrors.join("\n"));
    console.log("click-through ok", shown);
    await context.close();

    const shot = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
    await shot.route(/admin-config\.js/, (route) => {
      route.fulfill({
        status: 200,
        contentType: "text/javascript",
        body: 'window.GCS_ADMIN_HASH = "' + HASH + '";\n'
      });
    });
    const liveErrors = [];
    const live = await shot.newPage();
    live.on("pageerror", (err) => liveErrors.push(String(err)));
    live.on("response", (res) => {
      if (res.status() >= 400) liveErrors.push(res.status() + " " + res.url());
    });
    await live.goto(base + "/admin/stats.html?counters=live", { waitUntil: "domcontentloaded" });
    await live.fill("#user", USER);
    await live.fill("#pass", PASS);
    await live.click("#gateForm button[type=submit]");
    await live.waitForFunction(() => document.documentElement.getAttribute("data-ready") === "1", null, { timeout: 180000 });
    await live.waitForSelector("svg.admin-chart");
    const noisy = liveErrors.filter((e) => !/favicon/i.test(e));
    assert(noisy.length === 0, "admin console errors:\n" + noisy.join("\n"));
    await live.screenshot({ path: join(shots, "admin-stats-desktop.png"), fullPage: true });
    console.log("desktop screenshot saved");

    await live.setViewportSize({ width: 390, height: 844 });
    await live.waitForTimeout(300);
    await live.screenshot({ path: join(shots, "admin-stats-mobile.png"), fullPage: true });
    console.log("mobile screenshot saved");
    await shot.close();

    const setup = await browser.newContext({ viewport: { width: 1100, height: 900 } });
    const setupPage = await setup.newPage();
    await setupPage.goto(base + "/admin/stats.html", { waitUntil: "domcontentloaded" });
    await setupPage.waitForSelector("#user");
    await setupPage.waitForSelector("#pass");
    await setupPage.waitForSelector("#gateForm button[type=submit]");
    const bodyText = await setupPage.locator("body").innerText();
    assert(!bodyText.includes("No passphrase is set yet"), "setup instructions must stay off the page");
    assert((await setupPage.locator("#gateForm button[type=submit]").innerText()).includes("Sign in"), "sign-in button");
    await setupPage.screenshot({ path: join(shots, "admin-login.png"), fullPage: true });
    await setup.close();
    console.log("all checks passed");
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
