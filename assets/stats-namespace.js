/* Shared counter settings for Computer Science By Grace.CS.
   csbygrace.com and the GitHub Pages host write to gracecs-site. Any other host
   (local preview) writes to gracecs-site-preview so test clicks do not inflate the live totals.
   The admin page may read the live counters with ?counters=live. Public pages ignore that. */
(function (root) {
  "use strict";

  function safeKey(s, n) {
    return String(s || "")
      .replace(/[^a-zA-Z0-9._-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, n || 50) || "unknown";
  }

  function downloadKey(href) {
    var file = String(href || "").split("?")[0].split("#")[0].split("/").pop();
    var base = file.replace(/\.[A-Za-z0-9]+$/, "");
    return "dl-" + safeKey(base, 50);
  }

  function config(hostname, search, pathname) {
    var host = hostname || "";
    var path = pathname || "";
    var live = host === "csbygrace.com" || host === "www.csbygrace.com" || host === "gracemchomvu.github.io";
    var onAdmin = /\/admin(\/|$)/.test(path);
    var previewLive = onAdmin && !live && /(?:^|[?&])counters=live(?:&|$)/.test(search || "");
    return {
      base: "https://abacus.jasoncameron.dev",
      ns: (live || previewLive) ? "gracecs-site" : "gracecs-site-preview",
      live: live,
      readingLive: live || previewLive,
      tz: "Africa/Dar_es_Salaam",
      excludeKey: "gcs-exclude-counts",
      adminSessionKey: "gcs-admin-session",
      downloadKey: downloadKey,
      safeKey: safeKey
    };
  }

  var host = "";
  var search = "";
  var path = "";
  try {
    host = (root.location && root.location.hostname) || "";
    search = (root.location && root.location.search) || "";
    path = (root.location && root.location.pathname) || "";
  } catch (e) {}

  root.gcsStatsConfig = config;
  root.gcsDownloadKey = downloadKey;
  root.GCS_STATS = config(host, search, path);
})(typeof window !== "undefined" ? window : globalThis);
