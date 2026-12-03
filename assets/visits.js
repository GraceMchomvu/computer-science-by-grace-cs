/* Records visits for Computer Science By Grace.CS.
   Counters live on Abacus (https://abacus.jasoncameron.dev), namespace gracecs-site.
   Nothing is shown to visitors.

   Each public page records:
   - page-<name> on every view (reader notes use page-reader-<doc id>)
   - pageviews and pvd-YYYY-MM-DD on every view (page views per day, East Africa Time)
   - visits and day-YYYY-MM-DD once per browser session (the daily "sessions" series)
   - uniques once per browser (localStorage, so it is unique-ish, not a person)
   - dl-<file> when a download link is clicked

   Admin pages are not counted. After Grace signs in, this browser is skipped too
   (localStorage gcs-exclude-counts=1) until she turns that switch off. */
(function () {
  "use strict";

  var cfg = window.GCS_STATS || (window.gcsStatsConfig && window.gcsStatsConfig(
    (location && location.hostname) || "",
    "",
    (location && location.pathname) || ""
  )) || {
    base: "https://abacus.jasoncameron.dev",
    ns: "gracecs-site",
    excludeKey: "gcs-exclude-counts",
    downloadKey: null,
    safeKey: null
  };

  var NS = cfg.ns;
  var BASE = cfg.base;
  var EXCLUDE = cfg.excludeKey || "gcs-exclude-counts";
  var SESSION = "gcs-visit-session";
  var UNIQUE = "gcs-visit-unique";
  var DOC_ALIASES = { dfe75ce5d568: "f7b82d40fbd4" };

  function storeGet(store, key) {
    try { return store.getItem(key); } catch (e) { return null; }
  }
  function storeSet(store, key, val) {
    try { store.setItem(key, val); } catch (e) {}
  }

  function safe(s, n) {
    if (cfg.safeKey) return cfg.safeKey(s, n);
    return String(s || "")
      .replace(/[^a-zA-Z0-9._-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, n || 50) || "unknown";
  }

  function excluded() {
    try {
      var path = (location.pathname || "");
      if (/\/admin(\/|$)/.test(path)) return true;
    } catch (e) { return true; }
    return storeGet(localStorage, EXCLUDE) === "1";
  }

  function hit(key) {
    if (!key) return;
    try {
      var url = BASE + "/hit/" + encodeURIComponent(NS) + "/" + encodeURIComponent(key);
      if (typeof fetch === "function") {
        fetch(url, {
          method: "GET",
          mode: "no-cors",
          cache: "no-store",
          keepalive: true,
          credentials: "omit"
        }).catch(function () {});
      } else {
        var img = new Image();
        img.src = url;
      }
    } catch (e) {}
  }

  function todayEAT() {
    try {
      var parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Africa/Dar_es_Salaam",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).formatToParts(new Date());
      var map = {};
      for (var i = 0; i < parts.length; i++) map[parts[i].type] = parts[i].value;
      return map.year + "-" + map.month + "-" + map.day;
    } catch (e) {
      var d = new Date();
      var pad = function (n) { return (n < 10 ? "0" : "") + n; };
      return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    }
  }

  function pageKey() {
    try {
      if (document.querySelector && document.querySelector("main.notfound")) return "page-404";
      // The custom domain serves the site at /. Strip the old project-site folder
      // so a hit on either address still uses the same page counter.
      var path = (location.pathname || "/").replace(/\/computer-science-by-grace-cs(?=\/|$)/, "");
      path = path.replace(/\/+$/, "") || "/";
      var name;
      if (path === "/" || path === "/index.html") name = "home";
      else name = path.replace(/^\//, "").replace(/\.html$/, "");
      if (name === "admin" || name.indexOf("admin/") === 0) return "";
      name = safe(name, 48);
      if (name === "reader") {
        var doc = "";
        try { doc = new URLSearchParams(location.search).get("doc") || ""; } catch (e) {}
        doc = String(doc).replace(/[^a-f0-9]/gi, "").slice(0, 12).toLowerCase();
        if (DOC_ALIASES[doc]) doc = DOC_ALIASES[doc];
        if (doc) name = "reader-" + doc;
      }
      return "page-" + name;
    } catch (e) {
      return "page-unknown";
    }
  }

  function downloadKey(href) {
    if (cfg.downloadKey) return cfg.downloadKey(href);
    var file = String(href || "").split("?")[0].split("#")[0].split("/").pop();
    var base = file.replace(/\.[A-Za-z0-9]+$/, "");
    return "dl-" + safe(base, 50);
  }

  function isDownloadLink(a) {
    if (!a || a.nodeType !== 1) return false;
    if (a.hasAttribute("download")) return true;
    var href = a.getAttribute("href") || "";
    return /(?:^|\/)materials\/.+\.(?:docx|pdf|zip|pptx|xlsx)(?:$|[?#])/i.test(href);
  }

  function record() {
    if (excluded()) return;

    var today = todayEAT();
    var page = pageKey();

    try {
      if (!storeGet(sessionStorage, SESSION)) {
        storeSet(sessionStorage, SESSION, "1");
        hit("visits");
        hit("day-" + today);
      }
    } catch (e) {}

    try {
      if (!storeGet(localStorage, UNIQUE)) {
        storeSet(localStorage, UNIQUE, "1");
        hit("uniques");
      }
    } catch (e) {}

    hit("pageviews");
    hit("pvd-" + today);
    if (page) hit(page);

    document.addEventListener("click", function (ev) {
      if (excluded()) return;
      var node = ev.target;
      var a = null;
      if (node && node.closest) a = node.closest("a");
      else {
        while (node && node !== document) {
          if (node.tagName === "A") { a = node; break; }
          node = node.parentNode;
        }
      }
      if (!isDownloadLink(a)) return;
      hit(downloadKey(a.getAttribute("href") || ""));
    }, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", record);
  } else {
    record();
  }
})();
