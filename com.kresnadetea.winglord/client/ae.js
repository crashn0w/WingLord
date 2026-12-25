(function () {
  "use strict";
  var http = require("http");
  var fs = require("fs");
  var os = require("os");
  var path = require("path");
  var cp = require("child_process");

  var PORT = 8099;
  var HOST = "127.0.0.1";
  var VERSION = "1.3.0";
  var LANG_KEY = "winglord_lang";
  var ACCENT_KEY = "winglord_accent";
  var ASSET_KEY = "winglord_asset_path";
  var GIF_KEY = "winglord_gif_overlay";
  var COMP_FPS_KEY = "winglord_comp_fps";
  var COMP_DUR_KEY = "winglord_comp_dur";
  var DEFAULT_LABEL = "[Project AE]/WingLord";

  var ACCENTS = {
    lime:   { color: "#B5F247", ink: "#0F120A", tint: "rgba(181, 242, 71, 0.14)" },
    violet: { color: "#B79CFF", ink: "#120E1F", tint: "rgba(183, 156, 255, 0.15)" },
    amber:  { color: "#FBBF24", ink: "#181204", tint: "rgba(251, 191, 36, 0.15)" },
    white:  { color: "#F4F4F5", ink: "#121215", tint: "rgba(244, 244, 245, 0.14)" }
  };

  var I18N = {
    en: {
      sendAi: "Send to Ai",
      settingsTitle: "Settings",
      languageLabel: "Language",
      accentLabel: "Accent",
      compFpsLabel: "Comp FPS",
      compDurLabel: "Comp Duration",
      assetsFolderLabel: "Assets Folder",
      hubServerLabel: "Local Hub",
      restartHubBtn: "Restart Hub",
      browseTitle: "Select WingLord Assets Folder",
      gifBrowseTitle: "Select Custom GIF (.gif)",
      browseBtn: "Browse",
      defaultBtn: "Default",
      defaultPrefix: "Default: ",
      customPrefix: "Custom: ",
      fallbackHint: "If .aep is unsaved: Documents/WingLord",
      advGifToggle: "Transfer GIF Overlay",
      gifTransferBtn: "Transfer GIF",
      gifErrorBtn: "Error GIF",
      resetBtn: "Reset",
      copyPath: "Copy Path",
      copied: "Copied",
      advGifNote: "Shared single bundle: replacing a GIF updates both AI and AE immediately.",
      aboutAeMeta: "After Effects Local Hub | kresnadetea (MIT)",
      aeCompEmpty: "No active Comp",
      restartRecovery: "Hub Offline. Click to Restart",
      assetSaved: "Assets folder saved.",
      assetReset: "Reset to default folder.",
      assetErr: "Could not open folder picker.",
      gifSaved: "Custom GIF updated.",
      gifReset: "Default GIFs restored.",
      gifInvalid: "Select a valid .gif file.",
      idleOk: "Live",
      idleNoComp: "No Comp",
      idleOff: "Offline",
      hover: {
        sendAi: "Send selected AE shapes to Illustrator",
        refresh: "Refresh Comp status",
        assets: "Open Assets folder",
        hub: "Check Local Hub",
        settings: "Settings & About"
      },
      fb: {
        updated: "Comp synced",
        folder: "Folder opened",
        saved: "Assets updated",
        reset: "Default assets",
        live: "Hub is live",
        restarting: "Restarting...",
        sendingAi: "Sending to Ai...",
        sentAi: "Sent to Ai",
        aiNotOpen: "Open WingLord in Illustrator",
        lang: "Language: EN",
        errPort: "Local hub port unavailable",
        pngCreated: function (n) { return n > 1 ? (n + " PNGs created") : "PNG created"; },
        layersCreated: function (n, pre) {
          if (pre) return "Pre-comp created (" + n + ")";
          return n === 1 ? "1 layer created" : (n + " layers created");
        },
        layersUpdated: function (n) { return n === 1 ? "1 layer updated" : (n + " layers updated"); },
        compCreated: function (w, h) { return "Comp created (" + w + "x" + h + ")"; }
      }
    },
    id: {
      sendAi: "Kirim ke Ai",
      settingsTitle: "Pengaturan",
      languageLabel: "Bahasa",
      accentLabel: "Aksen",
      compFpsLabel: "FPS Comp",
      compDurLabel: "Durasi Comp",
      assetsFolderLabel: "Folder Aset",
      hubServerLabel: "Hub Lokal",
      restartHubBtn: "Restart Hub",
      browseTitle: "Pilih Folder Aset WingLord",
      gifBrowseTitle: "Pilih File GIF Kustom (.gif)",
      browseBtn: "Pilih",
      defaultBtn: "Default",
      defaultPrefix: "Default: ",
      customPrefix: "Custom: ",
      fallbackHint: "Jika .aep belum disimpan: Documents/WingLord",
      advGifToggle: "Overlay GIF Transfer",
      gifTransferBtn: "Transfer GIF",
      gifErrorBtn: "Error GIF",
      resetBtn: "Reset",
      copyPath: "Salin Path",
      copied: "Tersalin",
      advGifNote: "Single bundle bersama: mengganti GIF langsung berlaku untuk AI dan AE.",
      aboutAeMeta: "Hub Lokal After Effects | kresnadetea (MIT)",
      aeCompEmpty: "Comp kosong",
      restartRecovery: "Hub Mati. Klik untuk Restart",
      assetSaved: "Lokasi aset disimpan.",
      assetReset: "Kembali ke folder default.",
      assetErr: "Gagal membuka jendela folder.",
      gifSaved: "GIF kustom diperbarui.",
      gifReset: "GIF bawaan dikembalikan.",
      gifInvalid: "Pilih file .gif yang valid.",
      idleOk: "Live",
      idleNoComp: "Comp kosong",
      idleOff: "Offline",
      hover: {
        sendAi: "Kirim Shape Layer terpilih ke Illustrator",
        refresh: "Muat ulang status Comp",
        assets: "Buka folder Aset",
        hub: "Cek Hub Lokal",
        settings: "Pengaturan & Tentang"
      },
      fb: {
        updated: "Comp diperbarui",
        folder: "Folder dibuka",
        saved: "Folder diperbarui",
        reset: "Folder default",
        live: "Hub kembali live",
        restarting: "Restart hub...",
        sendingAi: "Mengirim ke Ai...",
        sentAi: "Terkirim ke Ai",
        aiNotOpen: "Buka WingLord di Illustrator",
        lang: "Bahasa: ID",
        errPort: "Port hub lokal sedang dipakai",
        pngCreated: function (n) { return n > 1 ? (n + " PNG dibuat") : "PNG dibuat"; },
        layersCreated: function (n, pre) {
          if (pre) return "Pre-comp dibuat (" + n + ")";
          return n + " layer dibuat";
        },
        layersUpdated: function (n) { return n + " layer diperbarui"; },
        compCreated: function (w, h) { return "Comp dibuat (" + w + "x" + h + ")"; }
      }
    }
  };

  function resolveClientAssetsDir() {
    try {
      var loc = decodeURIComponent(window.location.pathname || "");
      if (process.platform === "win32" && /^\/[A-Za-z]:/.test(loc)) loc = loc.slice(1);
      return path.join(path.dirname(loc), "assets");
    } catch (e) {
      return "";
    }
  }

  var assetsDir = resolveClientAssetsDir();
  var localGifPath = assetsDir ? path.join(assetsDir, "transfer.gif") : "com.kresnadetea.winglord/client/assets/transfer.gif";

  var state = {
    lang: (localStorage.getItem(LANG_KEY) === "id") ? "id" : "en",
    accent: ACCENTS[localStorage.getItem(ACCENT_KEY)] ? localStorage.getItem(ACCENT_KEY) : "lime",
    gifOverlayEnabled: localStorage.getItem(GIF_KEY) !== "0",
    compFps: (function () { var f = Number(localStorage.getItem(COMP_FPS_KEY)); return (f === 24 || f === 25 || f === 30 || f === 60) ? f : 30; })(),
    compDuration: (function () { var d = Number(localStorage.getItem(COMP_DUR_KEY)); return (d === 5 || d === 10 || d === 15 || d === 30) ? d : 10; })(),
    customAssetPath: (localStorage.getItem(ASSET_KEY) || "").trim(),
    resolvedAssetDir: "",
    serverLive: false,
    hasComp: false,
    compName: "",
    compWidth: 0,
    compHeight: 0,
    busy: false,
    drawerOpen: false,
    hoverBtn: null,
    statusTone: "wait",
    statusText: "",
    bannerMode: null,
    overlayTimer: null
  };

  var server = null;
  var activeSockets = [];
  var serverStarting = false;
  var evalQueue = Promise.resolve();
  var gifVer = 1;
  var lastFocusRefresh = 0;
  var pendingEvents = [];
  var pendingWaiters = {};

  var btnSettings = document.getElementById("btn-ae-settings");
  var btnHub = document.getElementById("btn-ae-hub");
  var drawerSettings = document.getElementById("ae-drawer-settings");
  var btnCloseSettings = document.getElementById("btn-close-settings");
  var langBtns = document.querySelectorAll(".lang-btn");
  var accentBtns = document.querySelectorAll(".accent-swatch-btn");
  var fpsBtns = document.querySelectorAll(".fps-btn");
  var durBtns = document.querySelectorAll(".dur-btn");
  var elAeStack = document.querySelector(".ae-stack");
  var elTelemetrySlot = document.getElementById("ae-telemetry-slot");
  var btnSendAi = document.getElementById("btn-ae-send-ai");
  var btnRefresh = document.getElementById("btn-ae-refresh");
  var btnAssets = document.getElementById("btn-ae-assets");
  var btnRestart = document.getElementById("btn-ae-restart");
  var elAssetMode = document.getElementById("ae-asset-mode");
  var elPathBtn = document.getElementById("ae-btn-path-input");
  var elAssetMsg = document.getElementById("ae-asset-msg");
  var elAssetBrowse = document.getElementById("btn-asset-browse");
  var elAssetReset = document.getElementById("btn-asset-reset");
  var elAssetFallback = document.getElementById("ae-asset-fallback");
  var btnGifToggle = document.getElementById("btn-gif-toggle");
  var btnGifTransfer = document.getElementById("btn-gif-browse-transfer");
  var btnGifError = document.getElementById("btn-gif-browse-error");
  var btnGifReset = document.getElementById("btn-gif-reset");
  var elGifMsg = document.getElementById("ae-gif-msg");
  var elAdvPath = document.getElementById("ae-adv-path");
  var btnCopyGifPath = document.getElementById("btn-copy-gif-path");
  var elOverlay = document.getElementById("ae-transfer-overlay");
  var elOverlayGif = document.getElementById("ae-overlay-gif");
  var elStripToast = document.getElementById("ae-strip-toast");
  var elMicroBar = document.getElementById("ae-micro-bar");
  var elMarker = document.getElementById("ae-strip-marker");
  var elText = document.getElementById("ae-strip-text");
  var hintBtns = [btnSettings, btnHub, btnSendAi, btnRefresh, btnAssets];

  function t() { return I18N[state.lang] || I18N.en; }
  function escapeForJsxString(str) { return JSON.stringify(String(str || "")); }

  function evalHost(expr) {
    var run = function () {
      return new Promise(function (resolve) {
        if (!window.__adobe_cep__) {
          resolve({ ok: false, error: "CEP runtime unavailable" });
          return;
        }
        window.__adobe_cep__.evalScript(expr, function (raw) {
          if (!raw || raw === "EvalScript error.") {
            resolve({ ok: false, error: "EvalScript error in ae.jsx" });
            return;
          }
          try { resolve(JSON.parse(raw)); }
          catch (err) { resolve({ ok: false, error: "Host error: " + String(raw).slice(0, 80) }); }
        });
      });
    };
    var p = evalQueue.then(run, run);
    evalQueue = p.then(function () {}, function () {});
    return p;
  }

  function resolveGifUrl(filename) {
    var ver = String(gifVer);
    try {
      if (assetsDir) {
        var st = fs.statSync(path.join(assetsDir, filename));
        if (st && st.mtimeMs) ver = String(Math.floor(st.mtimeMs));
      }
    } catch (e) {}
    return "./assets/" + filename + "?v=" + ver;
  }

  function copyTextSafe(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }

  function applyAccent(key) {
    var a = ACCENTS[key] || ACCENTS.lime;
    state.accent = ACCENTS[key] ? key : "lime";
    localStorage.setItem(ACCENT_KEY, state.accent);
    document.documentElement.style.setProperty("--accent", a.color);
    document.documentElement.style.setProperty("--accent-ink", a.ink);
    document.documentElement.style.setProperty("--accent-tint", a.tint);
    for (var i = 0; i < accentBtns.length; i++) {
      accentBtns[i].setAttribute("aria-pressed", accentBtns[i].getAttribute("data-accent") === state.accent ? "true" : "false");
    }
  }

  function applyCompPrefs(fps, dur) {
    if (fps === 24 || fps === 25 || fps === 30 || fps === 60) {
      state.compFps = fps;
      localStorage.setItem(COMP_FPS_KEY, String(fps));
    }
    if (dur === 5 || dur === 10 || dur === 15 || dur === 30) {
      state.compDuration = dur;
      localStorage.setItem(COMP_DUR_KEY, String(dur));
    }
    for (var fi = 0; fi < fpsBtns.length; fi++) {
      fpsBtns[fi].setAttribute("aria-pressed", Number(fpsBtns[fi].getAttribute("data-fps")) === state.compFps ? "true" : "false");
    }
    for (var di = 0; di < durBtns.length; di++) {
      durBtns[di].setAttribute("aria-pressed", Number(durBtns[di].getAttribute("data-dur")) === state.compDuration ? "true" : "false");
    }
  }

  function applyGifToggle(on) {
    state.gifOverlayEnabled = Boolean(on);
    localStorage.setItem(GIF_KEY, state.gifOverlayEnabled ? "1" : "0");
    btnGifToggle.setAttribute("aria-pressed", state.gifOverlayEnabled ? "true" : "false");
    btnGifToggle.textContent = state.gifOverlayEnabled ? "ON" : "OFF";
    if (!state.gifOverlayEnabled) dismissOverlay();
  }

  function renderStrip() {
    elMicroBar.classList.remove("is-banner-accent", "is-banner-err");
    if (state.bannerMode) {
      elMicroBar.classList.add(state.bannerMode === "err" ? "is-banner-err" : "is-banner-accent");
      elText.className = "micro-text tabular";
      elText.textContent = state.statusText;
      elText.title = state.statusText;
      return;
    }
    if (state.hoverBtn) {
      var key = state.hoverBtn.getAttribute("data-hint-key");
      var msg = (t().hover && t().hover[key]) ? t().hover[key] : "";
      elMarker.style.display = "none";
      elText.className = "micro-text is-hint tabular";
      elText.textContent = msg;
      elText.title = msg;
      return;
    }
    elMarker.style.display = "inline-block";
    elMarker.className = "micro-dot is-" + state.statusTone;
    elText.className = "micro-text tabular is-" + state.statusTone;
    elText.textContent = state.statusText;
    elText.title = state.statusText;
  }

  function setStatus(tone, text, bannerMode) {
    state.statusTone = tone;
    state.statusText = text;
    state.bannerMode = bannerMode || null;
    renderStrip();
  }

  function setIdleStatus() {
    if (!state.serverLive) { setStatus("err", t().idleOff, null); return; }
    if (!state.hasComp) { setStatus("wait", t().idleNoComp, null); return; }
    setStatus("ok", t().idleOk, null);
  }

  function showOverlay(kind, bannerText, autoDismissMs) {
    if (state.overlayTimer) { clearTimeout(state.overlayTimer); state.overlayTimer = null; }
    var isErr = kind === "error";
    setStatus(isErr ? "err" : "ok", bannerText, isErr ? "err" : "accent");
    if (isErr) {
      elMicroBar.classList.remove("is-shaking");
      void elMicroBar.offsetWidth;
      elMicroBar.classList.add("is-shaking");
      setTimeout(function () { elMicroBar.classList.remove("is-shaking"); }, 200);
    }
    if (state.gifOverlayEnabled) {
      var targetUrl = resolveGifUrl(isErr ? "error.gif" : "transfer.gif");
      if (elOverlayGif.getAttribute("data-src") !== targetUrl) {
        elOverlayGif.setAttribute("data-src", targetUrl);
        elOverlayGif.src = targetUrl;
      }
      elStripToast.textContent = bannerText;
      elOverlay.classList.toggle("is-error", isErr);
      elOverlay.classList.add("is-visible");
      elOverlay.setAttribute("aria-hidden", "false");
      elOverlay.setAttribute("tabindex", "0");
    }
    if (autoDismissMs && autoDismissMs > 0) {
      state.overlayTimer = setTimeout(dismissOverlay, autoDismissMs);
    }
  }

  function dismissOverlay() {
    if (state.overlayTimer) { clearTimeout(state.overlayTimer); state.overlayTimer = null; }
    elOverlay.classList.remove("is-visible", "is-error");
    elOverlay.setAttribute("aria-hidden", "true");
    elOverlay.setAttribute("tabindex", "-1");
    setIdleStatus();
  }

  function setHubIconState(tone) {
    btnHub.classList.remove("state-ok", "state-wait", "state-err");
    btnHub.classList.add("state-" + tone);
  }

  function renderTelemetryAndAssets() {
    while (elTelemetrySlot.firstChild) elTelemetrySlot.removeChild(elTelemetrySlot.firstChild);
    var isOffline = !state.serverLive;
    elTelemetrySlot.classList.toggle("is-offline", isOffline);
    if (elAeStack) elAeStack.classList.toggle("is-hub-offline", isOffline);

    if (isOffline) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-restart-pill";
      btn.textContent = t().restartRecovery;
      btn.addEventListener("click", function () {
        setStatus("wait", t().fb.restarting, null);
        startServer();
      });
      elTelemetrySlot.appendChild(btn);
    } else {
      var pill = document.createElement("div");
      pill.className = "telemetry-pill";
      if (!state.hasComp) {
        var waitSpan = document.createElement("span");
        waitSpan.className = "comp-warn";
        waitSpan.textContent = t().aeCompEmpty;
        pill.appendChild(waitSpan);
      } else {
        var n = document.createElement("span");
        n.className = "comp-name";
        n.textContent = state.compName;
        n.title = state.compName;
        var d = document.createElement("span");
        d.className = "comp-dim tabular";
        d.textContent = state.compWidth + " x " + state.compHeight;
        pill.appendChild(n);
        pill.appendChild(d);
      }
      elTelemetrySlot.appendChild(pill);
    }

    var isCustom = Boolean(state.customAssetPath);
    var displayPath = state.customAssetPath || state.resolvedAssetDir || DEFAULT_LABEL;
    elAssetMode.className = isCustom ? "asset-status-line is-custom" : "asset-status-line is-default";
    elAssetMode.textContent = (isCustom ? t().customPrefix : t().defaultPrefix) + (isCustom ? state.customAssetPath : DEFAULT_LABEL);
    elAssetMode.title = displayPath;
    elPathBtn.textContent = displayPath;
    elPathBtn.title = displayPath;
    elAssetReset.disabled = !isCustom;
  }

  function setDrawer(open) {
    state.drawerOpen = Boolean(open);
    drawerSettings.classList.toggle("is-open", state.drawerOpen);
    drawerSettings.setAttribute("aria-hidden", state.drawerOpen ? "false" : "true");
    btnSettings.setAttribute("aria-expanded", state.drawerOpen ? "true" : "false");
    if (!state.drawerOpen) {
      elAssetMsg.textContent = "";
      elGifMsg.textContent = "";
    }
    var items = drawerSettings.querySelectorAll("button, input");
    for (var i = 0; i < items.length; i++) {
      if (state.drawerOpen) items[i].removeAttribute("tabindex");
      else items[i].setAttribute("tabindex", "-1");
    }
  }

  function applyLanguage(lang, announce) {
    state.lang = lang === "id" ? "id" : "en";
    localStorage.setItem(LANG_KEY, state.lang);
    document.documentElement.lang = state.lang;
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute("data-i18n");
      if (t()[k]) nodes[i].textContent = t()[k];
    }
    elAssetBrowse.textContent = t().browseBtn;
    elAssetReset.textContent = t().defaultBtn;
    elAssetFallback.textContent = t().fallbackHint;
    for (var b = 0; b < langBtns.length; b++) {
      langBtns[b].setAttribute("aria-pressed", langBtns[b].getAttribute("data-lang") === state.lang ? "true" : "false");
    }
    for (var h = 0; h < hintBtns.length; h++) {
      var hk = hintBtns[h].getAttribute("data-hint-key");
      if (t().hover[hk]) hintBtns[h].setAttribute("aria-label", t().hover[hk]);
    }
    renderTelemetryAndAssets();
    if (announce) setStatus("ok", t().fb.lang, null); else if (!state.bannerMode) setIdleStatus();
  }

  async function refreshStatus(silent) {
    var res = await evalHost("winglordGetStatus(" + escapeForJsxString(state.customAssetPath) + ")");
    if (!res || !res.ok) {
      state.hasComp = false;
      renderTelemetryAndAssets();
      if (!silent) setStatus("err", (res && res.error) ? res.error : "Host error", null);
      return res;
    }
    state.hasComp = Boolean(res.hasComp);
    state.compName = res.compName || "";
    state.compWidth = res.compWidth || 0;
    state.compHeight = res.compHeight || 0;
    state.resolvedAssetDir = res.assetDir || "";
    renderTelemetryAndAssets();
    setHubIconState(state.serverLive ? (state.hasComp ? "ok" : "wait") : "err");
    if (!silent) setStatus(state.hasComp ? "ok" : "wait", t().fb.updated, null);
    else if (!state.bannerMode) setIdleStatus();
    return res;
  }

  function sendJson(res, statusCode, payload) {
    var body = JSON.stringify(payload);
    res.writeHead(statusCode, {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end(body);
  }

  function readBody(req) {
    return new Promise(function (resolve, reject) {
      var chunks = [];
      req.on("data", function (c) { chunks.push(c); });
      req.on("end", function () { resolve(Buffer.concat(chunks).toString("utf8")); });
      req.on("error", reject);
    });
  }

  function closeServerCleanly(done) {
    if (!server) { done(); return; }
    var oldServer = server;
    server = null;
    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      done();
    }
    for (var si = 0; si < activeSockets.length; si++) {
      try { activeSockets[si].destroy(); } catch (se) {}
    }
    activeSockets = [];
    var guard = setTimeout(finish, 350);
    try {
      oldServer.close(function () {
        clearTimeout(guard);
        finish();
      });
    } catch (e) {
      clearTimeout(guard);
      finish();
    }
  }

  function startServer() {
    if (serverStarting) return;
    serverStarting = true;
    closeServerCleanly(function () {
      bindServer();
    });
  }

  function bindServer() {
    var srv = http.createServer(async function (req, res) {
      if (req.method === "OPTIONS") { sendJson(res, 200, { ok: true }); return; }
      var urlPath = (req.url || "/").split("?")[0];
      try {
        if (req.method === "GET" && urlPath === "/health") {
          var wantFresh = (req.url || "").indexOf("fresh=1") >= 0 || !state.resolvedAssetDir;
          var st = wantFresh ? await refreshStatus(true) : null;
          sendJson(res, 200, {
            ok: true, version: VERSION,
            hasComp: wantFresh ? Boolean(st && st.hasComp) : state.hasComp,
            compName: wantFresh ? ((st && st.compName) || "") : state.compName,
            compWidth: wantFresh ? ((st && st.compWidth) || 0) : state.compWidth,
            compHeight: wantFresh ? ((st && st.compHeight) || 0) : state.compHeight,
            assetDir: wantFresh ? ((st && st.assetDir) || state.resolvedAssetDir || "") : (state.resolvedAssetDir || ""),
            customAssetPath: state.customAssetPath,
            lang: state.lang,
            accent: state.accent,
            compFps: state.compFps,
            compDuration: state.compDuration
          });
          return;
        }
        if (req.method === "GET" && urlPath === "/events") {
          var nextEvt = pendingEvents.length > 0 ? pendingEvents.shift() : null;
          if (nextEvt && pendingWaiters[nextEvt.id]) {
            var w = pendingWaiters[nextEvt.id];
            if (w.timer) clearTimeout(w.timer);
            w.pickedUp = true;
            w.timer = setTimeout(function () {
              if (pendingWaiters[nextEvt.id]) {
                var exp = pendingWaiters[nextEvt.id];
                delete pendingWaiters[nextEvt.id];
                exp.resolve({ ok: false, error: "Illustrator import timed out" });
              }
            }, 20000);
          }
          sendJson(res, 200, { ok: true, event: nextEvt });
          return;
        }
        if (req.method === "POST" && urlPath === "/events/ack") {
          var rawAck = await readBody(req);
          var parsedAck = JSON.parse(rawAck || "{}");
          var waiter = pendingWaiters[parsedAck.id];
          if (waiter) {
            if (waiter.timer) clearTimeout(waiter.timer);
            delete pendingWaiters[parsedAck.id];
            waiter.resolve(parsedAck);
          }
          sendJson(res, 200, { ok: true });
          return;
        }
        if (req.method === "POST" && urlPath === "/lang") {
          var rawLang = await readBody(req);
          var parsedLang = JSON.parse(rawLang || "{}");
          if (parsedLang.lang === "en" || parsedLang.lang === "id") applyLanguage(parsedLang.lang, false);
          sendJson(res, 200, { ok: true, lang: state.lang });
          return;
        }
        if (req.method === "POST" && urlPath === "/accent") {
          var rawAcc = await readBody(req);
          var parsedAcc = JSON.parse(rawAcc || "{}");
          if (parsedAcc.accent && ACCENTS[parsedAcc.accent]) applyAccent(parsedAcc.accent);
          sendJson(res, 200, { ok: true, accent: state.accent });
          return;
        }
        if (req.method === "POST" && urlPath === "/comp-prefs") {
          var rawCp = await readBody(req);
          var parsedCp = JSON.parse(rawCp || "{}");
          applyCompPrefs(Number(parsedCp.compFps), Number(parsedCp.compDuration));
          sendJson(res, 200, { ok: true, compFps: state.compFps, compDuration: state.compDuration });
          return;
        }
        if (req.method === "POST" && urlPath === "/create-comp") {
          var rawNew = await readBody(req);
          var parsedNew = JSON.parse(rawNew || "{}");
          var compOpts = {
            name: parsedNew.name || "WingLord_Comp",
            width: Number(parsedNew.width) || 1920,
            height: Number(parsedNew.height) || 1080,
            fps: Number(parsedNew.fps) || state.compFps,
            duration: Number(parsedNew.duration) || state.compDuration
          };
          var crRes = await evalHost("winglordCreateComp(" + escapeForJsxString(JSON.stringify(compOpts)) + ")");
          if (crRes && crRes.ok) {
            await refreshStatus(true);
            showOverlay("transfer", t().fb.compCreated(crRes.compWidth, crRes.compHeight), 1500);
            sendJson(res, 200, crRes);
          } else {
            var crErr = (crRes && crRes.error) ? crRes.error : "Create comp failed";
            showOverlay("error", crErr, 1900);
            sendJson(res, 400, { ok: false, error: crErr });
          }
          return;
        }
        if (req.method === "POST" && urlPath === "/push") {
          var bodyStr = await readBody(req);
          var tmpFile = path.join(os.tmpdir(), "winglord_push_" + Date.now() + "_" + Math.floor(Math.random() * 10000) + ".json");
          var buildRes = null;
          try {
            fs.writeFileSync(tmpFile, bodyStr, "utf8");
            buildRes = await evalHost("winglordBuildFromFile(" + escapeForJsxString(tmpFile) + "," + escapeForJsxString(state.customAssetPath) + ")");
          } finally {
            try { fs.unlinkSync(tmpFile); } catch (e) {}
          }
          if (buildRes && buildRes.ok) {
            var bannerTxt = "";
            if (buildRes.mode === "update") {
              bannerTxt = t().fb.layersUpdated(buildRes.updated || 1);
            } else {
              var cnt = buildRes.created || 0;
              var isImg = buildRes.mode === "image";
              bannerTxt = isImg ? t().fb.pngCreated(cnt) : t().fb.layersCreated(cnt, Boolean(buildRes.precomposed));
            }
            showOverlay("transfer", bannerTxt, 1500);
            sendJson(res, 200, buildRes);
          } else {
            var errTxt = (buildRes && buildRes.error) ? buildRes.error : "Push failed";
            showOverlay("error", errTxt, 1900);
            sendJson(res, 400, { ok: false, error: errTxt });
          }
          return;
        }
        if (req.method === "GET" && urlPath === "/pull") {
          var pullRes = await evalHost("winglordPullSelected()");
          if (pullRes && pullRes.ok) {
            showOverlay("transfer", t().fb.sentAi, 1400);
            sendJson(res, 200, pullRes);
          } else {
            var pullErr = (pullRes && pullRes.error) ? pullRes.error : "Select an AE Shape Layer";
            showOverlay("error", pullErr, 1800);
            sendJson(res, 400, { ok: false, error: pullErr });
          }
          return;
        }
        sendJson(res, 404, { ok: false, error: "Endpoint not found" });
      } catch (err) {
        sendJson(res, 500, { ok: false, error: String(err.message || err) });
      }
    });

    srv.on("connection", function (sock) {
      activeSockets.push(sock);
      sock.on("close", function () {
        var idx = activeSockets.indexOf(sock);
        if (idx >= 0) activeSockets.splice(idx, 1);
      });
    });

    srv.on("error", function (err) {
      serverStarting = false;
      if (server === srv) server = null;
      state.serverLive = false;
      setHubIconState("err");
      renderTelemetryAndAssets();
      setStatus("err", err.code === "EADDRINUSE" ? t().fb.errPort : String(err.message || err), null);
    });

    server = srv;
    srv.listen(PORT, HOST, function () {
      serverStarting = false;
      state.serverLive = true;
      refreshStatus(true);
    });
  }

  async function handleSendToAi() {
    if (state.busy) return;
    if (!state.serverLive) {
      showOverlay("error", t().idleOff, 1700);
      return;
    }
    state.busy = true;
    btnSendAi.disabled = true;
    btnSendAi.classList.remove("is-transferring"); void btnSendAi.offsetWidth; btnSendAi.classList.add("is-transferring");
    showOverlay("transfer", t().fb.sendingAi, 0);
    try {
      var pullRes = await evalHost("winglordPullSelected()");
      if (!pullRes || !pullRes.ok) {
        showOverlay("error", (pullRes && pullRes.error) ? pullRes.error : "Select an AE Shape Layer", 1800);
        return;
      }
      var evtId = String(Date.now()) + "_" + Math.floor(Math.random() * 10000);
      var ackPromise = new Promise(function (resolve) {
        var pickupTimer = setTimeout(function () {
          if (pendingWaiters[evtId] && !pendingWaiters[evtId].pickedUp) {
            delete pendingWaiters[evtId];
            pendingEvents = pendingEvents.filter(function (ev) { return ev.id !== evtId; });
            resolve({ ok: false, timeout: true });
          }
        }, 4000);
        pendingWaiters[evtId] = {
          resolve: resolve,
          timer: pickupTimer,
          pickedUp: false
        };
      });
      pendingEvents.push({ id: evtId, type: "send_to_ai", data: pullRes });
      if (pendingEvents.length > 5) pendingEvents.shift();

      var ack = await ackPromise;
      if (ack && ack.ok) {
        showOverlay("transfer", t().fb.sentAi, 1500);
      } else if (ack && ack.timeout) {
        showOverlay("error", t().fb.aiNotOpen, 2000);
      } else {
        showOverlay("error", (ack && ack.error) ? ack.error : "Import failed in Illustrator", 1900);
      }
    } finally {
      setTimeout(function () { btnSendAi.classList.remove("is-transferring"); }, 300);
      state.busy = false;
      btnSendAi.disabled = false;
    }
  }

  var pickingFolder = false;
  async function pickCustomAssetFolder() {
    if (pickingFolder) return;
    pickingFolder = true;
    try {
      var startDir = state.customAssetPath || state.resolvedAssetDir || path.join(os.homedir(), "Documents");
      var safeStart = (startDir && fs.existsSync(startDir)) ? startDir : "";
      var pickedPath = "";
      var usedCep = false;
      if (window.cep && window.cep.fs && typeof window.cep.fs.showOpenDialogEx === "function") {
        try {
          var dlg = window.cep.fs.showOpenDialogEx(false, true, t().browseTitle, safeStart);
          if (dlg && dlg.err === 0) {
            usedCep = true;
            if (dlg.data && dlg.data.length > 0) pickedPath = String(dlg.data[0] || "").trim();
          }
        } catch (e) {}
      }
      if (!usedCep) {
        var res = await evalHost("winglordSelectFolder(" + escapeForJsxString(safeStart) + "," + escapeForJsxString(t().browseTitle) + ")");
        if (res && res.ok && !res.cancelled && res.path) pickedPath = String(res.path).trim();
        else if (res && !res.ok) { elAssetMsg.className = "asset-msg is-err"; elAssetMsg.textContent = t().assetErr; return; }
      }
      if (!pickedPath) return;
      state.customAssetPath = pickedPath;
      localStorage.setItem(ASSET_KEY, pickedPath);
      elAssetMsg.className = "asset-msg is-ok"; elAssetMsg.textContent = t().assetSaved;
      renderTelemetryAndAssets();
      setStatus("ok", t().fb.saved, null);
    } finally {
      pickingFolder = false;
    }
  }

  async function pickAndReplaceGif(targetFilename) {
    if (!assetsDir) return;
    var pickedFile = "";
    var usedCep = false;
    if (window.cep && window.cep.fs && typeof window.cep.fs.showOpenDialogEx === "function") {
      try {
        var dlg = window.cep.fs.showOpenDialogEx(false, false, t().gifBrowseTitle, os.homedir(), ["gif"]);
        if (dlg && dlg.err === 0) {
          usedCep = true;
          if (dlg.data && dlg.data.length > 0) pickedFile = String(dlg.data[0] || "").trim();
        }
      } catch (e) {}
    }
    if (!usedCep) {
      var res = await evalHost("winglordSelectGif(" + escapeForJsxString(t().gifBrowseTitle) + ")");
      if (res && res.ok && !res.cancelled && res.path) pickedFile = String(res.path).trim();
    }
    if (!pickedFile) return;
    var fd = null;
    try {
      var head = Buffer.alloc(6);
      fd = fs.openSync(pickedFile, "r");
      fs.readSync(fd, head, 0, 6, 0);
      fs.closeSync(fd);
      fd = null;
      var sig = head.toString("ascii");
      if (sig !== "GIF89a" && sig !== "GIF87a") {
        elGifMsg.className = "asset-msg is-err"; elGifMsg.textContent = t().gifInvalid;
        return;
      }
      fs.copyFileSync(pickedFile, path.join(assetsDir, targetFilename));
      gifVer++;
      elOverlayGif.removeAttribute("data-src");
      elGifMsg.className = "asset-msg is-ok"; elGifMsg.textContent = t().gifSaved;
    } catch (err) {
      elGifMsg.className = "asset-msg is-err"; elGifMsg.textContent = String(err.message || err);
    } finally {
      if (fd !== null) {
        try { fs.closeSync(fd); } catch (ce) {}
      }
    }
  }

  function resetDefaultGifs() {
    if (!assetsDir) return;
    try {
      var defDir = path.join(assetsDir, "defaults");
      if (fs.existsSync(path.join(defDir, "transfer.gif"))) {
        fs.copyFileSync(path.join(defDir, "transfer.gif"), path.join(assetsDir, "transfer.gif"));
      }
      if (fs.existsSync(path.join(defDir, "error.gif"))) {
        fs.copyFileSync(path.join(defDir, "error.gif"), path.join(assetsDir, "error.gif"));
      }
      gifVer++;
      elOverlayGif.removeAttribute("data-src");
      elGifMsg.className = "asset-msg is-ok"; elGifMsg.textContent = t().gifReset;
    } catch (err) {
      elGifMsg.className = "asset-msg is-err"; elGifMsg.textContent = String(err.message || err);
    }
  }

  async function openAssetsFolder() {
    var st = await refreshStatus(true);
    var target = state.customAssetPath || (st && st.assetDir) || state.resolvedAssetDir || path.join(os.homedir(), "Documents", "WingLord");
    try { fs.mkdirSync(target, { recursive: true }); } catch (e) {}
    if (process.platform === "win32") {
      cp.execFile("explorer.exe", [target.replace(/\//g, "\\")], function () {});
    } else {
      cp.execFile("open", [target], function () {});
    }
    setStatus("ok", t().fb.folder, null);
  }

  // Event Bindings
  btnSettings.addEventListener("click", function () { setDrawer(!state.drawerOpen); });
  btnCloseSettings.addEventListener("click", function () { setDrawer(false); btnSettings.focus(); });
  btnHub.addEventListener("click", function () { refreshStatus(false); });
  btnSendAi.addEventListener("click", handleSendToAi);
  btnRefresh.addEventListener("click", function () {
    btnRefresh.classList.remove("is-spinning"); void btnRefresh.offsetWidth; btnRefresh.classList.add("is-spinning");
    refreshStatus(false);
    setTimeout(function () { btnRefresh.classList.remove("is-spinning"); }, 380);
  });
  btnAssets.addEventListener("click", openAssetsFolder);
  btnRestart.addEventListener("click", function () {
    setDrawer(false);
    setStatus("wait", t().fb.restarting, null);
    startServer();
  });
  elAssetBrowse.addEventListener("click", pickCustomAssetFolder);
  elPathBtn.addEventListener("click", pickCustomAssetFolder);
  elAssetReset.addEventListener("click", function () {
    state.customAssetPath = "";
    localStorage.removeItem(ASSET_KEY);
    elAssetMsg.className = "asset-msg is-ok"; elAssetMsg.textContent = t().assetReset;
    refreshStatus(true);
    setStatus("ok", t().fb.reset, null);
  });
  btnGifToggle.addEventListener("click", function () { applyGifToggle(!state.gifOverlayEnabled); });
  btnGifTransfer.addEventListener("click", function () { pickAndReplaceGif("transfer.gif"); });
  btnGifError.addEventListener("click", function () { pickAndReplaceGif("error.gif"); });
  btnGifReset.addEventListener("click", resetDefaultGifs);
  btnCopyGifPath.addEventListener("click", function () {
    copyTextSafe(localGifPath);
    btnCopyGifPath.classList.add("is-copied");
    btnCopyGifPath.textContent = t().copied;
    setTimeout(function () {
      btnCopyGifPath.classList.remove("is-copied");
      btnCopyGifPath.textContent = t().copyPath;
    }, 1200);
  });
  elOverlay.addEventListener("click", dismissOverlay);

  for (var l = 0; l < langBtns.length; l++) {
    langBtns[l].addEventListener("click", function () { applyLanguage(this.getAttribute("data-lang"), true); });
  }
  for (var a = 0; a < accentBtns.length; a++) {
    accentBtns[a].addEventListener("click", function () { applyAccent(this.getAttribute("data-accent")); });
  }
  for (var fi = 0; fi < fpsBtns.length; fi++) {
    fpsBtns[fi].addEventListener("click", function () { applyCompPrefs(Number(this.getAttribute("data-fps")), null); });
  }
  for (var di = 0; di < durBtns.length; di++) {
    durBtns[di].addEventListener("click", function () { applyCompPrefs(null, Number(this.getAttribute("data-dur"))); });
  }
  for (var h = 0; h < hintBtns.length; h++) {
    (function (b) {
      b.addEventListener("mouseenter", function () { state.hoverBtn = b; renderStrip(); });
      b.addEventListener("focus", function () { state.hoverBtn = b; renderStrip(); });
      b.addEventListener("mouseleave", function () { if (state.hoverBtn === b) state.hoverBtn = null; renderStrip(); });
      b.addEventListener("blur", function () { if (state.hoverBtn === b) state.hoverBtn = null; renderStrip(); });
    })(hintBtns[h]);
  }
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (elOverlay.classList.contains("is-visible")) { dismissOverlay(); return; }
    if (state.drawerOpen) { setDrawer(false); btnSettings.focus(); }
  });
  window.addEventListener("focus", function () {
    var now = Date.now();
    if (state.serverLive && (now - lastFocusRefresh) > 1500) {
      lastFocusRefresh = now;
      refreshStatus(true);
    }
  });
  window.addEventListener("resize", function () {
    if (state.drawerOpen && window.innerHeight <= 88) setDrawer(false);
  });
  window.addEventListener("beforeunload", function () {
    for (var si = 0; si < activeSockets.length; si++) {
      try { activeSockets[si].destroy(); } catch (se) {}
    }
    activeSockets = [];
    if (server) { try { server.close(); } catch (e) {} server = null; }
  });

  elAdvPath.textContent = localGifPath;
  elAdvPath.title = localGifPath;
  applyAccent(state.accent);
  applyCompPrefs(state.compFps, state.compDuration);
  applyGifToggle(state.gifOverlayEnabled);
  applyLanguage(state.lang, false);
  startServer();
})();
