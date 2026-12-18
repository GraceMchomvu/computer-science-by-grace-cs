/* Admin dashboard for Computer Science By Grace.CS visitor stats.
   Reads the same Abacus counters that assets/visits.js writes. */
(function () {
  "use strict";

  var cfg = window.GCS_STATS || {};
  var BASE = cfg.base || "https://abacus.jasoncameron.dev";
  var NS = cfg.ns || "gracecs-site";
  var TZ = cfg.tz || "Africa/Dar_es_Salaam";
  var EXCLUDE_KEY = cfg.excludeKey || "gcs-exclude-counts";
  var SESSION_KEY = cfg.adminSessionKey || "gcs-admin-session";
  var HIDE_KEY = "gcs-stats-hide-tests";
  var CACHE_KEY = "gcs-stats-cache-" + NS;
  var MODE_KEY = "gcs-stats-chart-mode";
  function expectedHash() {
    return String(window.GCS_ADMIN_HASH || "").trim().toLowerCase();
  }
  var BATCH = 15;
  var BATCH_WAIT = 11000;
  var TEST_DAY = "2026-11-21";
  var ADJUST = {
    visits: 2,
    uniques: 2,
    "day-2026-11-21": 2,
    "page-home": 2,
    "page-igcse-0478": 1
  };
  var PAGES = [
    { key: "page-home", name: "Home" },
    { key: "page-igcse-0478", name: "IGCSE 0478" },
    { key: "page-as-9618", name: "AS Level 9618" },
    { key: "page-a-level-9618", name: "A Level 9618" },
    { key: "page-premium", name: "Premium" },
    { key: "page-reader", name: "Notes reader" },
    { key: "page-404", name: "Page not found" }
  ];

  var raw = {};
  var hideTests = true;
  var chartMode = "sessions";
  var docs = [];
  var downloads = [];
  var aliases = {};
  var useJsonp = false;
  var loading = false;
  var jsonpId = 0;
  var selectedDay = null;
  var metaReady = false;

  function $(id) { return document.getElementById(id); }

  function eatParts(date) {
    var map = {};
    var parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    }).formatToParts(date || new Date());
    for (var i = 0; i < parts.length; i++) map[parts[i].type] = parts[i].value;
    return map;
  }

  function todayYMD(date) {
    var p = eatParts(date);
    return p.year + "-" + p.month + "-" + p.day;
  }

  function addDays(ymd, delta) {
    var bits = ymd.split("-");
    var dt = new Date(Date.UTC(+bits[0], +bits[1] - 1, +bits[2] + delta, 9, 0, 0));
    return todayYMD(dt);
  }

  function weekdayIndex(ymd) {
    var bits = ymd.split("-");
    var dt = new Date(Date.UTC(+bits[0], +bits[1] - 1, +bits[2], 9, 0, 0));
    var wd = eatParts(dt).weekday;
    return { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 }[wd] || 0;
  }

  function prettyDate(ymd) {
    var bits = ymd.split("-");
    var dt = new Date(Date.UTC(+bits[0], +bits[1] - 1, +bits[2], 9, 0, 0));
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric"
    }).format(dt);
  }

  function prettyShort(ymd) {
    var bits = ymd.split("-");
    var dt = new Date(Date.UTC(+bits[0], +bits[1] - 1, +bits[2], 9, 0, 0));
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      day: "numeric",
      month: "short"
    }).format(dt);
  }

  function prettyDay(ymd) {
    var bits = ymd.split("-");
    var dt = new Date(Date.UTC(+bits[0], +bits[1] - 1, +bits[2], 9, 0, 0));
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      weekday: "short",
      day: "numeric",
      month: "short"
    }).format(dt);
  }

  function monthName(mm) {
    return { "01": "Jan", "02": "Feb", "03": "Mar", "04": "Apr", "05": "May", "06": "Jun", "07": "Jul", "08": "Aug", "09": "Sep", "10": "Oct", "11": "Nov", "12": "Dec" }[mm] || mm;
  }

  function formatStamp(date) {
    var p = eatParts(date);
    return String(parseInt(p.day, 10)) + " " + monthName(p.month) + " " + p.year + ", " + p.hour + ":" + p.minute + "\u00a0" + (p.dayPeriod || "").toUpperCase() + "\u00a0EAT";
  }

  function last30(today) {
    var days = [];
    for (var i = 29; i >= 0; i--) days.push(addDays(today, -i));
    return days;
  }

  function mondayOf(ymd) {
    return addDays(ymd, -weekdayIndex(ymd));
  }

  function loadPref(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      if (v === null) return fallback;
      return v !== "0";
    } catch (e) { return fallback; }
  }

  function savePref(key, on) {
    try { localStorage.setItem(key, on ? "1" : "0"); } catch (e) {}
  }

  function saveCache() {
    var copy = {};
    Object.keys(raw).forEach(function (k) {
      if (typeof raw[k] === "number") copy[k] = raw[k];
    });
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), raw: copy }));
    } catch (e) {}
  }

  function loadCache() {
    try {
      var v = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (v && v.raw && typeof v.raw === "object") return v;
    } catch (e) {}
    return null;
  }

  function known(key) {
    return typeof raw[key] === "number" && isFinite(raw[key]);
  }

  function val(key) {
    var n = known(key) ? raw[key] : 0;
    if (hideTests && cfg.readingLive && ADJUST[key]) n -= ADJUST[key];
    return n < 0 ? 0 : n;
  }

  function docVal(doc) {
    var n = val(doc.key);
    var aliasId = null;
    Object.keys(aliases).forEach(function (from) {
      if (aliases[from] === doc.id) aliasId = from;
    });
    if (aliasId) n += val("page-reader-" + aliasId);
    return n;
  }

  function fmt(n) {
    try { return Math.round(n).toLocaleString("en-US"); } catch (e) { return String(Math.round(n)); }
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function softBreak(s) {
    return escapeHtml(s).replace(/([/_])/g, "$1<wbr>");
  }

  function setStatus(kind, text) {
    $("statusDot").className = "admin-dot" + (kind ? " " + kind : "");
    $("updated").textContent = text;
  }

  function showBanner(text, isError) {
    var el = $("banner");
    if (!text) { el.className = "admin-banner"; el.textContent = ""; return; }
    el.className = "admin-banner show" + (isError ? " error" : "");
    el.textContent = text;
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function retryMs(res) {
    var ra = 0;
    try { ra = parseInt(res.headers.get("Retry-After") || "0", 10); } catch (e) {}
    if (!ra || ra < 0) return 10000;
    if (ra < 100) return ra * 1000;
    return Math.min(ra, 15000);
  }

  function readCount(data) {
    if (!data || data.exists === false) return 0;
    var n = data.value;
    if (typeof n !== "number" || !isFinite(n) || n < 0) return 0;
    return n;
  }

  function getViaFetch(key) {
    // /info returns 200 even when a counter was never created, so missing
    // days and documents do not show up as console 404s.
    var url = BASE + "/info/" + encodeURIComponent(NS) + "/" + encodeURIComponent(key);
    return fetch(url, { cache: "no-store", credentials: "omit", mode: "cors" }).then(function (res) {
      if (res.status === 404) return 0;
      if (res.status === 429) {
        var err = new Error("rate");
        err.code = 429;
        err.retry = retryMs(res);
        throw err;
      }
      if (!res.ok) throw new Error("http " + res.status);
      return res.json().then(readCount);
    });
  }

  function getViaJsonp(key) {
    return new Promise(function (resolve, reject) {
      var name = "abacusCb" + (++jsonpId) + "_" + Date.now();
      var script = document.createElement("script");
      var done = false;
      var finish = function (n, failed) {
        if (done) return;
        done = true;
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
        if (failed) reject(new Error("jsonp"));
        else resolve(typeof n === "number" && isFinite(n) ? n : 0);
      };
      var t = setTimeout(function () { finish(0, true); }, 8000);
      window[name] = function (data) {
        clearTimeout(t);
        finish(data && typeof data.value === "number" ? data.value : 0, false);
      };
      script.onerror = function () { clearTimeout(t); finish(0, true); };
      script.src = BASE + "/get/" + encodeURIComponent(NS) + "/" + encodeURIComponent(key) + "?callback=" + name;
      document.head.appendChild(script);
    });
  }

  function getOne(key, attempt) {
    var fn = useJsonp ? getViaJsonp : getViaFetch;
    return fn(key).then(function (n) {
      raw[key] = n;
      return n;
    }).catch(function (e) {
      if (e && e.code === 429 && attempt < 4) {
        return sleep(e.retry || 10000).then(function () { return getOne(key, attempt + 1); });
      }
      throw e;
    });
  }

  function getBatch(keys) {
    return Promise.all(keys.map(function (key) {
      return getOne(key, 0).catch(function () { return null; });
    }));
  }

  async function getAll(keys, onBatch) {
    for (var i = 0; i < keys.length; i += BATCH) {
      if (i > 0) await sleep(BATCH_WAIT);
      await getBatch(keys.slice(i, i + BATCH));
      if (onBatch) onBatch();
    }
  }

  async function detectTransport(attempt) {
    if (useJsonp) return "jsonp";
    try {
      var n = await getViaFetch("visits");
      raw.visits = n;
      useJsonp = false;
      return "fetch";
    } catch (e) {
      if (e && e.code === 429 && (attempt || 0) < 5) {
        await sleep(e.retry || 10000);
        return detectTransport((attempt || 0) + 1);
      }
      try {
        raw.visits = await getViaJsonp("visits");
        useJsonp = true;
        return "jsonp";
      } catch (e2) {
        throw new Error("offline");
      }
    }
  }

  function sumSeries(prefix, fromYmd, toYmd) {
    var total = 0;
    for (var d = fromYmd; d <= toYmd; d = addDays(d, 1)) total += val(prefix + d);
    return total;
  }

  function render() {
    var today = todayYMD();
    var days = last30(today);
    var mon = mondayOf(today);
    var sun = addDays(mon, 6);
    var weekTotal = sumSeries("day-", mon, today);
    var pvWeek = sumSeries("pvd-", mon, today);

    function fill(id, n) {
      var el = $(id);
      el.textContent = fmt(n);
      el.classList.remove("pending");
    }
    fill("nVisits", val("visits"));
    fill("nUniques", val("uniques"));
    fill("nToday", val("day-" + today));
    fill("nWeek", weekTotal);
    fill("nPvToday", val("pvd-" + today));
    fill("nPvWeek", pvWeek);

    var root = document.documentElement;
    root.setAttribute("data-visits", String(val("visits")));
    root.setAttribute("data-uniques", String(val("uniques")));
    root.setAttribute("data-today", String(val("day-" + today)));
    root.setAttribute("data-week", String(weekTotal));
    root.setAttribute("data-pv-today", String(val("pvd-" + today)));
    root.setAttribute("data-pv-week", String(pvWeek));
    root.setAttribute("data-pageviews", String(val("pageviews")));
    root.setAttribute("data-home", String(val("page-home")));
    root.setAttribute("data-igcse", String(val("page-igcse-0478")));
    root.setAttribute("data-hide", hideTests ? "1" : "0");
    root.setAttribute("data-ns", NS);
    if (downloads[0]) root.setAttribute("data-download", String(val(downloads[0].key)));
    var pastSample = docs.filter(function (d) { return d.past && d.id === "7e287ecedc11"; })[0];
    if (pastSample && known(pastSample.key)) root.setAttribute("data-pastpaper", String(docVal(pastSample)));

    $("todayHint").textContent = "Sessions · " + prettyDay(today);
    $("weekHint").textContent = "Sessions · " + prettyShort(mon) + " – " + prettyShort(sun);
    $("pvTodayHint").textContent = "From this update · " + prettyDay(today);
    $("pvWeekHint").textContent = "From this update · " + prettyShort(mon) + " – " + prettyShort(sun);

    if (!cfg.readingLive) {
      $("hideHint").textContent = "This adjustment applies to the live site counters only.";
    } else if (hideTests) {
      $("hideHint").textContent = "Hiding the first test visits from 21 Nov 2026 (2 visits, 2 unique browsers, 2 Home views and 1 IGCSE view).";
    } else {
      $("hideHint").textContent = "Showing every recorded visit, including the first tests from 21 Nov 2026.";
    }

    var summaryKeys = ["visits", "uniques", "pageviews", "day-" + today, "pvd-" + today, "page-home", "page-igcse-0478", "page-as-9618", "page-a-level-9618", "page-premium", "page-reader", "page-404"];
    downloads.forEach(function (d) { summaryKeys.push(d.key); });
    if (summaryKeys.every(known)) root.setAttribute("data-summary", "1");

    renderChart(days, today);
    renderPages();
    renderPast();
    renderDocs();
    renderDownloads();
  }

  function seriesPrefix() {
    return chartMode === "views" ? "pvd-" : "day-";
  }

  function renderChart(days, today) {
    var wrap = $("chartWrap");
    var prefix = seriesPrefix();
    var values = days.map(function (d) { return val(prefix + d); });
    var max = 0;
    for (var i = 0; i < values.length; i++) if (values[i] > max) max = values[i];
    var allKnown = days.every(function (d) { return known(prefix + d); });
    $("chartSub").textContent = chartMode === "views"
      ? "Page views by day, in East Africa Time. Every public page open is counted. This series starts with this update, so earlier days stay at 0. Tap a bar to see the date."
      : "Sessions by day, in East Africa Time. One session is counted the first time a browser opens the site. Tap a bar to see the date.";

    if (!allKnown && max === 0) {
      wrap.innerHTML = '<p class="admin-empty" id="chartEmpty">Loading the daily counts…</p>';
      $("chartCaption").textContent = "";
      return;
    }
    if (max === 0) {
      wrap.innerHTML = '<p class="admin-empty">No ' + (chartMode === "views" ? "page views" : "sessions") + " in the last 30 days yet.</p>";
      $("chartCaption").textContent = "";
      return;
    }

    var W = 330, H = 150, padL = 28, padR = 6, padT = 10, padB = 28;
    var innerW = W - padL - padR;
    var innerH = H - padT - padB;
    var gap = 2;
    var barW = (innerW - gap * (days.length - 1)) / days.length;
    var scaleMax = Math.max(1, max);
    var ticks = [0, Math.round(scaleMax / 2), scaleMax];
    if (ticks[1] === ticks[2] || ticks[1] === 0) ticks = [0, scaleMax];

    var parts = [];
    parts.push('<svg class="admin-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Counts for the last 30 days">');
    for (var t = 0; t < ticks.length; t++) {
      var y = padT + innerH - (ticks[t] / scaleMax) * innerH;
      parts.push('<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="currentColor" stroke-opacity="0.25" stroke-width="1"/>');
      parts.push('<text x="' + (padL - 4) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end" font-size="8" fill="currentColor">' + ticks[t] + "</text>");
    }
    for (var j = 0; j < days.length; j++) {
      var h = (values[j] / scaleMax) * innerH;
      if (h > 0 && h < 1.5) h = 1.5;
      var x = padL + j * (barW + gap);
      var yb = padT + innerH - h;
      var isToday = days[j] === today;
      var isSel = days[j] === selectedDay;
      var color = isToday || isSel ? "#f7b801" : (values[j] > 0 ? "#7678ed" : "#e4e0f2");
      if (isSel && !isToday) color = "#f18701";
      parts.push('<rect data-day="' + days[j] + '" data-count="' + values[j] + '" x="' + x.toFixed(2) + '" y="' + yb.toFixed(2) + '" width="' + Math.max(1, barW).toFixed(2) + '" height="' + h.toFixed(2) + '" rx="1.2" fill="' + color + '"><title>' + prettyDate(days[j]) + ": " + values[j] + "</title></rect>");
    }
    var labelIdx = [0, 9, 19, 29];
    for (var k = 0; k < labelIdx.length; k++) {
      var li = labelIdx[k];
      var lx = padL + li * (barW + gap) + barW / 2;
      parts.push('<text x="' + lx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="8" fill="currentColor">' + prettyShort(days[li]) + "</text>");
    }
    parts.push("</svg>");
    wrap.innerHTML = parts.join("");
    wrap.querySelector("svg").addEventListener("click", function (ev) {
      var day = ev.target && ev.target.getAttribute && ev.target.getAttribute("data-day");
      if (!day) return;
      selectedDay = day;
      renderChart(days, today);
    });
    var unit = chartMode === "views" ? "page view" : "session";
    if (selectedDay && days.indexOf(selectedDay) !== -1) {
      var c = val(prefix + selectedDay);
      $("chartCaption").textContent = prettyDate(selectedDay) + " · " + fmt(c) + " " + unit + (c === 1 ? "" : "s");
    } else {
      $("chartCaption").textContent = "Today is " + prettyShort(today) + ", shown in gold.";
    }
  }

  function renderBars(list, rows, emptyText) {
    if (!rows.length) {
      list.innerHTML = '<li class="admin-empty" style="display:block;border:0">' + escapeHtml(emptyText) + "</li>";
      return;
    }
    var max = 0;
    rows.forEach(function (r) { if (r.n > max) max = r.n; });
    list.innerHTML = rows.map(function (r) {
      var w = max > 0 ? (r.n / max) * 100 : 0;
      var detail = r.detail ? '<span class="detail">' + softBreak(r.detail) + "</span>" : "";
      return '<li><div><span class="name">' + escapeHtml(r.name) + "</span>" + detail + '<div class="admin-bar"><span style="width:' + w + '%"></span></div></div><span class="admin-count">' + fmt(r.n) + "</span></li>";
    }).join("");
  }

  function renderPages() {
    var max = 0;
    var rows = PAGES.map(function (p) {
      var n = val(p.key);
      if (n > max) max = n;
      return { name: p.name, n: n };
    });
    renderBars($("pageList"), rows, "No page views yet.");
  }

  function docRows(list) {
    return list.map(function (d) {
      return {
        doc: d,
        n: docVal(d),
        known: known(d.key)
      };
    });
  }

  function renderGroup(listEl, subEl, group, noun) {
    var rows = docRows(group);
    var knownCount = rows.filter(function (r) { return r.known; }).length;
    var opened = rows.filter(function (r) { return r.n > 0; }).sort(function (a, b) { return b.n - a.n; });
    if (!metaReady) {
      subEl.textContent = "Still loading the document list…";
      listEl.innerHTML = '<li class="admin-empty" style="display:block;border:0">Loading…</li>';
      return;
    }
    if (knownCount < group.length && opened.length === 0) {
      subEl.textContent = "Still checking " + group.length + " " + noun + "…";
      listEl.innerHTML = '<li class="admin-empty" style="display:block;border:0">Loading document views…</li>';
      return;
    }
    if (!opened.length) {
      subEl.textContent = group.length + " " + noun + " are tracked. None have been opened yet.";
      listEl.innerHTML = '<li class="admin-empty" style="display:block;border:0">None have been opened yet.</li>';
      return;
    }
    subEl.textContent = opened.length + " of " + group.length + " " + noun + " have been opened.";
    renderBars(listEl, opened.map(function (r) {
      return {
        name: r.doc.title,
        detail: r.doc.type + " · " + r.doc.level,
        n: r.n
      };
    }), "None have been opened yet.");
  }

  function renderPast() {
    renderGroup($("pastList"), $("pastSub"), docs.filter(function (d) { return d.past; }), "past-paper sets");
  }

  function renderDocs() {
    renderGroup($("docList"), $("docsSub"), docs.filter(function (d) { return !d.past; }), "notes and worksheets");
  }

  function renderDownloads() {
    if (!metaReady) {
      $("dlSub").textContent = "Loading download list…";
      return;
    }
    var rows = downloads.map(function (d) { return { name: d.name, detail: d.file, n: val(d.key), known: known(d.key) }; });
    var total = 0;
    rows.forEach(function (r) { total += r.n; });
    var ready = rows.every(function (r) { return r.known; });
    $("dlSub").textContent = ready
      ? fmt(total) + (total === 1 ? " download" : " downloads") + " across " + rows.length + " starter files."
      : "Checking " + rows.length + " starter files…";
    document.documentElement.setAttribute("data-downloads", String(total));
    if (ready) document.documentElement.setAttribute("data-downloads-ready", "1");
    renderBars($("dlList"), rows.map(function (r) { return { name: r.name, detail: r.detail, n: r.n }; }), "No starter files are listed.");
  }

  function keysPriority() {
    var today = todayYMD();
    var days = last30(today);
    var keys = ["visits", "uniques", "pageviews", "day-" + today, "pvd-" + today];
    PAGES.forEach(function (p) { keys.push(p.key); });
    downloads.forEach(function (d) { keys.push(d.key); });
    for (var i = days.length - 1; i >= 0; i--) {
      keys.push("day-" + days[i]);
      keys.push("pvd-" + days[i]);
    }
    docs.forEach(function (d) { keys.push(d.key); });
    Object.keys(aliases).forEach(function (from) { keys.push("page-reader-" + from); });
    var seen = {};
    return keys.filter(function (k) {
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    });
  }

  async function load(reason) {
    if (loading) return;
    loading = true;
    $("refreshBtn").disabled = true;
    setStatus(reason === "auto" ? "live" : "warn", reason === "auto" ? "Refreshing…" : "Loading stats…");
    showBanner("");
    try {
      if (!metaReady) await loadMeta();
      var transport = await detectTransport();
      document.documentElement.setAttribute("data-transport", transport);
      var painted = false;
      await getAll(keysPriority(), function () {
        render();
        if (!painted) {
          painted = true;
          setStatus("live", "Last updated " + formatStamp(new Date()));
        }
      });
      saveCache();
      render();
      setStatus("live", "Last updated " + formatStamp(new Date()));
      document.documentElement.setAttribute("data-ready", "1");
    } catch (e) {
      var cache = loadCache();
      if (cache) {
        raw = cache.raw || raw;
        render();
        setStatus("warn", "Showing saved numbers from " + formatStamp(new Date(cache.at)));
        showBanner("Can't reach the stats just now. You're seeing the last numbers saved on this device. Check your internet and tap Refresh.", true);
      } else {
        setStatus("err", "Can't load stats right now");
        showBanner("Can't reach the stats just now. Check your internet and tap Refresh.", true);
      }
      document.documentElement.setAttribute("data-ready", "error");
    } finally {
      loading = false;
      $("refreshBtn").disabled = false;
    }
  }

  function sameHex(a, b) {
    if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length || a.length === 0) return false;
    var out = 0;
    for (var i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return out === 0;
  }

  function sha256Hex(text) {
    var data = new TextEncoder().encode(text);
    return crypto.subtle.digest("SHA-256", data).then(function (buf) {
      var bytes = new Uint8Array(buf);
      var hex = "";
      for (var i = 0; i < bytes.length; i++) hex += (bytes[i] < 16 ? "0" : "") + bytes[i].toString(16);
      return hex;
    });
  }

  function showDash() {
    try {
      if (localStorage.getItem(EXCLUDE_KEY) === null) localStorage.setItem(EXCLUDE_KEY, $("excludeMe").checked ? "1" : "0");
    } catch (e) {}
    $("gate").hidden = true;
    $("dash").hidden = false;
    var note = $("sourceNote");
    if (!cfg.live && cfg.readingLive) {
      note.textContent = "This preview is reading the live site counters. Clicks on this computer are still stored separately, so they do not change these numbers.";
    } else if (!cfg.live) {
      note.textContent = "This preview uses a separate counter, so these numbers are not the live site. Open the page on GitHub Pages for the real totals, or add ?counters=live to read them here.";
    } else {
      note.textContent = "Live counters for csbygrace.com.";
    }
    var cached = loadCache();
    if (cached && cached.raw) {
      raw = cached.raw;
      render();
      setStatus("warn", "Showing saved numbers while fresh ones load…");
    }
    load("manual");
  }

  function wireDash() {
    hideTests = loadPref(HIDE_KEY, true);
    $("hideTests").checked = hideTests;
    $("hideTests").addEventListener("change", function () {
      hideTests = $("hideTests").checked;
      savePref(HIDE_KEY, hideTests);
      render();
    });
    var excludeOn = loadPref(EXCLUDE_KEY, true);
    $("excludeMe").checked = excludeOn;
    $("excludeHint").textContent = excludeOn
      ? "Pages you open in this browser are not added to the totals. Turn this off if you want to count a test visit."
      : "This browser is being counted, like any other visitor.";
    $("excludeMe").addEventListener("change", function () {
      var on = $("excludeMe").checked;
      savePref(EXCLUDE_KEY, on);
      $("excludeHint").textContent = on
        ? "Pages you open in this browser are not added to the totals. Turn this off if you want to count a test visit."
        : "This browser is being counted, like any other visitor. The next page you open will count.";
    });
    try { chartMode = localStorage.getItem(MODE_KEY) === "views" ? "views" : "sessions"; } catch (e) {}
    function setMode(mode) {
      chartMode = mode;
      try { localStorage.setItem(MODE_KEY, mode); } catch (e) {}
      $("modeSessions").setAttribute("aria-pressed", mode === "sessions" ? "true" : "false");
      $("modeViews").setAttribute("aria-pressed", mode === "views" ? "true" : "false");
      selectedDay = null;
      render();
    }
    setMode(chartMode);
    $("modeSessions").addEventListener("click", function () { setMode("sessions"); });
    $("modeViews").addEventListener("click", function () { setMode("views"); });
    $("refreshBtn").addEventListener("click", function () { load("manual"); });
    $("lockBtn").addEventListener("click", function () {
      try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
      location.reload();
    });
  }

  async function loadMeta() {
    var catUrl = "../assets/reader/catalog.json";
    var metaUrl = "../assets/track-meta.json";
    var cat = { docs: {} };
    var meta = { pastPaperIds: [], downloads: [], docAliases: {} };
    try {
      var responses = await Promise.all([
        fetch(catUrl, { cache: "no-cache" }),
        fetch(metaUrl, { cache: "no-cache" })
      ]);
      if (responses[0].ok) cat = await responses[0].json();
      if (responses[1].ok) meta = await responses[1].json();
    } catch (e) {}
    var past = {};
    (meta.pastPaperIds || []).forEach(function (id) { past[id] = true; });
    aliases = meta.docAliases || {};
    var hidden = {};
    Object.keys(aliases).forEach(function (from) { hidden[from] = true; });
    docs = [];
    var map = cat.docs || {};
    Object.keys(map).forEach(function (id) {
      if (!/^[a-f0-9]{12}$/.test(id) || hidden[id]) return;
      var d = map[id] || {};
      docs.push({
        id: id,
        key: "page-reader-" + id,
        title: d.topic || d.title || id,
        type: past[id] ? "Past-paper practice" : (d.type || "Notes"),
        level: d.levelLabel || "",
        past: !!past[id]
      });
    });
    docs.sort(function (a, b) {
      return (a.level + " " + a.title).localeCompare(b.level + " " + b.title);
    });
    downloads = (meta.downloads || []).map(function (d) {
      return { key: d.key, name: d.name || d.key, file: d.file || "" };
    });
    metaReady = true;
  }

  function unlock() {
    try { sessionStorage.setItem(SESSION_KEY, "1"); } catch (e) {}
    if (loadPref(EXCLUDE_KEY, true)) savePref(EXCLUDE_KEY, true);
    showDash();
  }

  async function onSubmit(ev) {
    ev.preventDefault();
    var user = $("user");
    var pass = $("pass");
    var err = $("gateError");
    err.textContent = "";
    if (!window.crypto || !crypto.subtle) {
      err.textContent = "This browser can't check the sign-in. Open the page over HTTPS.";
      return;
    }
    var username = user.value;
    var password = pass.value;
    pass.value = "";
    try {
      var digest = await sha256Hex(username + ":" + password);
      var expected = expectedHash();
      if (!/^[a-f0-9]{64}$/.test(expected) || !sameHex(digest, expected)) {
        err.textContent = "Incorrect username or password";
        pass.focus();
        return;
      }
    } catch (e) {
      err.textContent = "Incorrect username or password";
      return;
    }
    unlock();
  }

  wireDash();

  var authed = false;
  try { authed = sessionStorage.getItem(SESSION_KEY) === "1"; } catch (e) {}

  document.documentElement.setAttribute("data-gate", authed ? "open" : "locked");
  $("gateForm").addEventListener("submit", onSubmit);

  if (authed) showDash();
  else $("user").focus();
})();
