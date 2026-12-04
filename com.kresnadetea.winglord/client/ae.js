(function () {
  "use strict";
  var http = require("http");
  var fs = require("fs");
  var os = require("os");
  var path = require("path");
  var cp = require("child_process");

  var PORT = 8099;
  var HOST = "127.0.0.1";
  var VERSION = "1.1.1";
  var LANG_KEY = "winglord_lang";
  var ACCENT_KEY = "winglord_accent";
  var ASSET_KEY = "winglord_asset_path";
  var GIF_KEY = "winglord_gif_overlay";
  var DEFAULT_LABEL = "[Project AE]/WingLord";

  var ACCENTS = {
    lime:   { color: "#B5F247", ink: "#11130D", tint: "rgba(181, 242, 71, 0.14)" },
    violet: { color: "#B79CFF", ink: "#141021", tint: "rgba(183, 156, 255, 0.15)" },
    amber:  { color: "#FBBF24", ink: "#1A1305", tint: "rgba(251, 191, 36, 0.15)" },
    white:  { color: "#F4F4F5", ink: "#141417", tint: "rgba(244, 244, 245, 0.14)" }
  };

  var I18N = {
    en: {
      settingsTitle: "Settings", aboutTitle: "About", languageLabel: "Language", accentLabel: "Accent",
      assetsFolderLabel: "Assets Folder", browseTitle: "Select WingLord Assets Folder",
      browseBtn: "Browse", defaultBtn: "Default", defaultPrefix: "Default: ", customPrefix: "Custom: ",
      fallbackHint: "If .aep is unsaved: Documents/WingLord",
      advGifToggle: "Transfer GIF Overlay", copyPath: "Copy Path", copied: "Copied",
      advGifNote: "Advanced: replace transfer.gif (or error.gif) once in this shared folder for both AI & AE, then reload panels.",
      aboutAeMeta: "After Effects Local Hub | Port 8099",
      aeLogTitle: "Transfer Log", aeCompEmpty: "No active Comp", aeCompOffline: "Server offline", aeLogEmpty: "No transfers yet",
      assetSaved: "Assets folder saved.", assetReset: "Reset to default folder.", assetErr: "Could not open folder picker.",
      idleOk: "Live :8099", idleNoComp: "No Comp", idleOff: "Server off",
      hover: { refresh: "Refresh status", assets: "Assets folder", restart: "Restart server", clear: "Clear log", hub: "Hub :8099", settings: "Settings", about: "About" },
      fb: { updated: "Status updated", folder: "Folder opened", saved: "Assets updated", reset: "Default assets", live: "Server live", restarting: "Restarting...", cleared: "Log cleared", lang: "Language: EN", errPort: "Port 8099 busy" }
    },
    id: {
      settingsTitle: "Pengaturan", aboutTitle: "Tentang", languageLabel: "Bahasa", accentLabel: "Aksen",
      assetsFolderLabel: "Folder Aset", browseTitle: "Pilih Folder Aset WingLord",
      browseBtn: "Pilih", defaultBtn: "Default", defaultPrefix: "Default: ", customPrefix: "Custom: ",
      fallbackHint: "Jika .aep belum disimpan: Documents/WingLord",
      advGifToggle: "Overlay GIF Transfer", copyPath: "Salin Path", copied: "Tersalin",
      advGifNote: "Lanjutan: ganti transfer.gif (atau error.gif) sekali di folder bersama ini untuk AI & AE, lalu muat ulang panel.",
      aboutAeMeta: "Hub Lokal After Effects | Port 8099",
      aeLogTitle: "Riwayat", aeCompEmpty: "Comp kosong", aeCompOffline: "Server mati", aeLogEmpty: "Belum ada transfer",
      assetSaved: "Lokasi aset disimpan.", assetReset: "Kembali ke folder default.", assetErr: "Gagal membuka jendela folder.",
      idleOk: "Aktif :8099", idleNoComp: "Comp kosong", idleOff: "Server mati",
      hover: { refresh: "Muat ulang", assets: "Folder aset", restart: "Restart server", clear: "Bersihkan log", hub: "Hub :8099", settings: "Pengaturan", about: "Tentang" },
      fb: { updated: "Status diperbarui", folder: "Folder dibuka", saved: "Folder diperbarui", reset: "Folder default", live: "Server aktif", restarting: "Restart server...", cleared: "Log dibersihkan", lang: "Bahasa: ID", errPort: "Port 8099 dipakai" }
    }
  };

  function resolveLocalAssetGifPath() {
    try {
      var loc = decodeURIComponent(window.location.pathname || "");
      if (process.platform === "win32" && /^\/[A-Za-z]:/.test(loc)) loc = loc.slice(1);
      var dir = path.dirname(loc);
      return path.join(dir, "assets", "transfer.gif");
    } catch (e) {
      return "com.kresnadetea.winglord/client/assets/transfer.gif";
    }
  }

  var state = {
    lang: (localStorage.getItem(LANG_KEY) === "id") ? "id" : "en",
    accent: ACCENTS[localStorage.getItem(ACCENT_KEY)] ? localStorage.getItem(ACCENT_KEY) : "lime",
    gifOverlayEnabled: localStorage.getItem(GIF_KEY) !== "0",
    customAssetPath: (localStorage.getItem(ASSET_KEY) || "").trim(),
    resolvedAssetDir: "",
    serverLive: false,
    hasComp: false,
    compName: "",
    compWidth: 0,
    compHeight: 0,
    drawer: null,
    hoverBtn: null,
    statusTone: "wait",
    statusText: "",
    bannerMode: null,
    overlayTimer: null,
    logs: []
  };

  var server = null;
  var lastFocusRefresh = 0;
  var localGifPath = resolveLocalAssetGifPath();

  var btnAbout = document.getElementById("btn-ae-about");
  var btnSettings = document.getElementById("btn-ae-settings");
  var btnHub = document.getElementById("btn-ae-hub");
  var drawerSettings = document.getElementById("ae-drawer-settings");
  var drawerAbout = document.getElementById("ae-drawer-about");
  var btnCloseSettings = document.getElementById("btn-close-settings");
  var btnCloseAbout = document.getElementById("btn-close-about");
  var langBtns = document.querySelectorAll(".lang-btn");
  var accentBtns = document.querySelectorAll(".accent-swatch-btn");
  var elAssetMode = document.getElementById("ae-asset-mode");
  var elPathBtn = document.getElementById("ae-btn-path-input");
  var elAssetMsg = document.getElementById("ae-asset-msg");
  var elAssetBrowse = document.getElementById("btn-asset-browse");
  var elAssetReset = document.getElementById("btn-asset-reset");
  var elAssetFallback = document.getElementById("ae-asset-fallback");
  var btnGifToggle = document.getElementById("btn-gif-toggle");
  var elAdvPath = document.getElementById("ae-adv-path");
  var btnCopyGifPath = document.getElementById("btn-copy-gif-path");
  var elCompRow = document.getElementById("ae-comp-row");
  var elAssetStrip = document.getElementById("ae-asset-strip");
  var elAssetStripText = document.getElementById("ae-asset-strip-text");
  var btnRefresh = document.getElementById("btn-ae-refresh");
  var btnAssets = document.getElementById("btn-ae-assets");
  var btnRestart = document.getElementById("btn-ae-restart");
  var btnClear = document.getElementById("btn-ae-clear");
  var elLogTitle = document.getElementById("ae-log-title");
  var elHistoryCount = document.getElementById("ae-history-count");
  var elHistoryEmpty = document.getElementById("ae-history-empty");
  var elHistoryList = document.getElementById("ae-history-list");
  var elOverlay = document.getElementById("ae-transfer-overlay");
  var elOverlayGif = document.getElementById("ae-overlay-gif");
  var elStripToast = document.getElementById("ae-strip-toast");
  var elMicroBar = document.getElementById("ae-micro-bar");
  var elMarker = document.getElementById("ae-strip-marker");
  var elText = document.getElementById("ae-strip-text");
  var hintBtns = [btnAbout, btnSettings, btnHub, btnRefresh, btnAssets, btnRestart, btnClear];

  function t() { return I18N[state.lang] || I18N.en; }
  function escapeForJsxString(str) { return JSON.stringify(String(str || "")); }

  function evalHost(expr) {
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
        catch (err) { resolve({ ok: false, error: "Invalid JSON from host: " + String(raw).slice(0, 80) }); }
      });
    });
  }

  function nowStamp() {
    var d = new Date();
    var p = function (n) { return n < 10 ? "0" + n : String(n); };
    return p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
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
    elMarker.className = "micro-diamond is-" + state.statusTone;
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
      var file = isErr ? "./assets/error.gif" : "./assets/transfer.gif";
      elOverlayGif.src = file + "?t=" + Date.now();
      elStripToast.textContent = bannerText;
      elOverlay.classList.toggle("is-error", isErr);
      elOverlay.classList.add("is-visible");
      elOverlay.setAttribute("aria-hidden", "false");
    }
    if (autoDismissMs && autoDismissMs > 0) {
      state.overlayTimer = setTimeout(dismissOverlay, autoDismissMs);
    }
  }

  function dismissOverlay() {
    if (state.overlayTimer) { clearTimeout(state.overlayTimer); state.overlayTimer = null; }
    elOverlay.classList.remove("is-visible", "is-error");
    elOverlay.setAttribute("aria-hidden", "true");
    setIdleStatus();
  }

  function setHubIconState(tone) {
    btnHub.classList.remove("state-ok", "state-wait", "state-err");
    btnHub.classList.add("state-" + tone);
    btnRestart.classList.toggle("is-recovery", tone === "err");
  }

  function addLog(type, message) {
    for (var k = 0; k < state.logs.length; k++) state.logs[k].fresh = false;
    state.logs.unshift({ time: nowStamp(), type: type || "SYS", message: String(message || ""), fresh: true });
    if (state.logs.length > 30) state.logs.pop();
    renderHistory();
  }

  function renderHistory() {
    elHistoryCount.textContent = String(state.logs.length);
    while (elHistoryList.firstChild) elHistoryList.removeChild(elHistoryList.firstChild);
    if (state.logs.length === 0) {
      elHistoryEmpty.textContent = t().aeLogEmpty;
      elHistoryEmpty.hidden = false;
      elHistoryList.hidden = true;
      return;
    }
    elHistoryEmpty.hidden = true;
    elHistoryList.hidden = false;
    for (var i = 0; i < state.logs.length; i++) {
      var item = state.logs[i];
      var li = document.createElement("li");
      var cls = "log-item";
      if (item.type === "ERR") cls += " is-err";
      if (item.fresh) cls += " is-fresh";
      li.className = cls;

      var tm = document.createElement("span");
      tm.className = "log-time tabular";
      tm.textContent = item.time;

      var bg = document.createElement("span");
      bg.className = "log-badge t-" + item.type.toLowerCase();
      bg.textContent = item.type;

      var ms = document.createElement("span");
      ms.className = "log-msg";
      ms.textContent = item.message;
      ms.title = item.message;

      li.appendChild(tm);
      li.appendChild(bg);
      li.appendChild(ms);
      elHistoryList.appendChild(li);
    }
  }

  function renderCompAndAssets() {
    while (elCompRow.firstChild) elCompRow.removeChild(elCompRow.firstChild);
    if (!state.serverLive) {
      var errSpan = document.createElement("span");
      errSpan.className = "comp-err";
      errSpan.textContent = t().aeCompOffline;
      elCompRow.appendChild(errSpan);
    } else if (!state.hasComp) {
      var waitSpan = document.createElement("span");
      waitSpan.className = "comp-warn";
      waitSpan.textContent = t().aeCompEmpty;
      elCompRow.appendChild(waitSpan);
    } else {
      var n = document.createElement("span");
      n.className = "comp-name";
      n.textContent = state.compName;
      n.title = state.compName;
      var d = document.createElement("span");
      d.className = "comp-dim tabular";
      d.textContent = state.compWidth + " x " + state.compHeight;
      elCompRow.appendChild(n);
      elCompRow.appendChild(d);
    }

    var isCustom = Boolean(state.customAssetPath);
    var displayPath = state.customAssetPath || state.resolvedAssetDir || DEFAULT_LABEL;
    elAssetStrip.className = isCustom ? "asset-row is-custom" : "asset-row";
    elAssetStrip.title = displayPath;
    elAssetStripText.textContent = displayPath;
    elAssetMode.className = isCustom ? "asset-status-line is-custom" : "asset-status-line is-default";
    elAssetMode.textContent = (isCustom ? t().customPrefix : t().defaultPrefix) + (isCustom ? state.customAssetPath : DEFAULT_LABEL);
    elAssetMode.title = displayPath;
    elPathBtn.textContent = displayPath;
    elPathBtn.title = displayPath;
    elAssetReset.disabled = !isCustom;
  }

  function setDrawer(next) {
    state.drawer = next;
    var openSet = next === "settings";
    var openAbt = next === "about";
    drawerSettings.classList.toggle("is-open", openSet);
    drawerSettings.setAttribute("aria-hidden", openSet ? "false" : "true");
    btnSettings.setAttribute("aria-expanded", openSet ? "true" : "false");
    drawerAbout.classList.toggle("is-open", openAbt);
    drawerAbout.setAttribute("aria-hidden", openAbt ? "false" : "true");
    btnAbout.setAttribute("aria-expanded", openAbt ? "true" : "false");
    var toggleTab = function (el, allow) {
      var items = el.querySelectorAll("button, input");
      for (var i = 0; i < items.length; i++) {
        if (allow) items[i].removeAttribute("tabindex");
        else items[i].setAttribute("tabindex", "-1");
      }
    };
    toggleTab(drawerSettings, openSet);
    toggleTab(drawerAbout, openAbt);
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
    elLogTitle.textContent = t().aeLogTitle;
    for (var b = 0; b < langBtns.length; b++) {
      langBtns[b].setAttribute("aria-pressed", langBtns[b].getAttribute("data-lang") === state.lang ? "true" : "false");
    }
    for (var h = 0; h < hintBtns.length; h++) {
      var hk = hintBtns[h].getAttribute("data-hint-key");
      if (t().hover[hk]) hintBtns[h].setAttribute("aria-label", t().hover[hk]);
    }
    renderCompAndAssets();
    renderHistory();
    if (announce) setStatus("ok", t().fb.lang, null); else setIdleStatus();
  }

  async function refreshStatus(silent) {
    var res = await evalHost("winglordGetStatus(" + escapeForJsxString(state.customAssetPath) + ")");
    if (!res || !res.ok) {
      state.hasComp = false;
      renderCompAndAssets();
      if (!silent) {
        var errMsg = (res && res.error) ? res.error : "Host error";
        setStatus("err", errMsg, null);
        addLog("ERR", "Host: " + errMsg);
      }
      return res;
    }
    state.hasComp = Boolean(res.hasComp);
    state.compName = res.compName || "";
    state.compWidth = res.compWidth || 0;
    state.compHeight = res.compHeight || 0;
    state.resolvedAssetDir = res.assetDir || "";
    renderCompAndAssets();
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

  function startServer() {
    if (server) {
      try { server.close(); } catch (e) {}
      server = null;
    }
    server = http.createServer(async function (req, res) {
      if (req.method === "OPTIONS") { sendJson(res, 200, { ok: true }); return; }
      var urlPath = (req.url || "/").split("?")[0];
      try {
        if (req.method === "GET" && urlPath === "/health") {
          var wantFresh = (req.url || "").indexOf("fresh=1") >= 0 || !state.resolvedAssetDir;
          var st = wantFresh ? await refreshStatus(true) : null;
          sendJson(res, 200, {
            ok: true, version: VERSION, port: PORT,
            hasComp: wantFresh ? Boolean(st && st.hasComp) : state.hasComp,
            compName: wantFresh ? ((st && st.compName) || "") : state.compName,
            compWidth: wantFresh ? ((st && st.compWidth) || 0) : state.compWidth,
            compHeight: wantFresh ? ((st && st.compHeight) || 0) : state.compHeight,
            assetDir: wantFresh ? ((st && st.assetDir) || state.resolvedAssetDir || "") : (state.resolvedAssetDir || ""),
            customAssetPath: state.customAssetPath,
            lang: state.lang,
            accent: state.accent
          });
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
        if (req.method === "POST" && urlPath === "/push") {
          var bodyStr = await readBody(req);
          var tmpFile = path.join(os.tmpdir(), "winglord_push_" + Date.now() + ".json");
          fs.writeFileSync(tmpFile, bodyStr, "utf8");
          var buildRes = await evalHost("winglordBuildFromFile(" + escapeForJsxString(tmpFile) + "," + escapeForJsxString(state.customAssetPath) + ")");
          try { fs.unlinkSync(tmpFile); } catch (e) {}
          if (buildRes && buildRes.ok) {
            var cnt = buildRes.created || 0;
            var isImg = buildRes.mode === "image";
            var compLbl = buildRes.compName || "Comp";
            var logMsg = isImg ? ("PNG -> " + compLbl) : (cnt + (cnt === 1 ? " layer" : " layers") + " -> " + compLbl);
            var bannerTxt = isImg ? "PNG created" : (cnt === 1 ? "1 layer created" : (cnt + " layers created"));
            addLog(isImg ? "PNG" : "VEC", logMsg);
            showOverlay("transfer", bannerTxt, 1600);
            sendJson(res, 200, buildRes);
          } else {
            var errTxt = (buildRes && buildRes.error) ? buildRes.error : "Push failed";
            addLog("ERR", errTxt);
            showOverlay("error", errTxt, 1900);
            sendJson(res, 400, { ok: false, error: errTxt });
          }
          return;
        }
        if (req.method === "GET" && urlPath === "/pull") {
          var pullRes = await evalHost("winglordPullSelected()");
          if (pullRes && pullRes.ok) {
            var lyrName = pullRes.layerName || "Shape";
            addLog("PULL", lyrName + " -> Illustrator");
            showOverlay("transfer", "Pull OK", 1400);
            sendJson(res, 200, pullRes);
          } else {
            var pullErr = (pullRes && pullRes.error) ? pullRes.error : "Select an AE Shape Layer";
            addLog("ERR", pullErr);
            showOverlay("error", pullErr, 1800);
            sendJson(res, 400, { ok: false, error: pullErr });
          }
          return;
        }
        sendJson(res, 404, { ok: false, error: "Endpoint not found" });
      } catch (err) {
        addLog("ERR", String(err.message || err));
        sendJson(res, 500, { ok: false, error: String(err.message || err) });
      }
    });

    server.on("error", function (err) {
      state.serverLive = false;
      setHubIconState("err");
      renderCompAndAssets();
      var msg = err.code === "EADDRINUSE" ? t().fb.errPort : String(err.message || err);
      setStatus("err", msg, null);
      addLog("ERR", msg);
    });

    server.listen(PORT, HOST, function () {
      state.serverLive = true;
      addLog("SYS", "Hub live :" + PORT);
      refreshStatus(true);
    });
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
        if (res && res.ok && !res.cancelled && res.path) {
          pickedPath = String(res.path).trim();
        } else if (res && !res.ok) {
          elAssetMsg.className = "asset-msg is-err"; elAssetMsg.textContent = t().assetErr;
          return;
        }
      }
      if (!pickedPath) return;
      state.customAssetPath = pickedPath;
      localStorage.setItem(ASSET_KEY, pickedPath);
      elAssetMsg.className = "asset-msg is-ok"; elAssetMsg.textContent = t().assetSaved;
      renderCompAndAssets();
      setStatus("ok", t().fb.saved, null);
      addLog("SYS", "Assets: " + pickedPath);
    } finally {
      pickingFolder = false;
    }
  }

  async function openAssetsFolder() {
    var st = await refreshStatus(true);
    var target = state.customAssetPath || (st && st.assetDir) || state.resolvedAssetDir || path.join(os.homedir(), "Documents", "WingLord");
    try { fs.mkdirSync(target, { recursive: true }); } catch (e) {}
    var cmd = process.platform === "win32" ? ("explorer \"" + target.replace(/\//g, "\\") + "\"") : ("open \"" + target + "\"");
    cp.exec(cmd);
    setStatus("ok", t().fb.folder, null);
    addLog("SYS", "Open: " + target);
  }

  // Event Bindings
  btnAbout.addEventListener("click", function () { setDrawer(state.drawer === "about" ? null : "about"); });
  btnSettings.addEventListener("click", function () { setDrawer(state.drawer === "settings" ? null : "settings"); });
  btnCloseSettings.addEventListener("click", function () { setDrawer(null); btnSettings.focus(); });
  btnCloseAbout.addEventListener("click", function () { setDrawer(null); btnAbout.focus(); });
  btnHub.addEventListener("click", function () { refreshStatus(false); });
  btnRefresh.addEventListener("click", function () {
    btnRefresh.classList.remove("is-spinning"); void btnRefresh.offsetWidth; btnRefresh.classList.add("is-spinning");
    refreshStatus(false);
    setTimeout(function () { btnRefresh.classList.remove("is-spinning"); }, 380);
  });
  btnAssets.addEventListener("click", openAssetsFolder);
  btnRestart.addEventListener("click", function () {
    setStatus("wait", t().fb.restarting, null);
    startServer();
  });
  btnClear.addEventListener("click", function () {
    state.logs = [];
    renderHistory();
    setStatus("ok", t().fb.cleared, null);
  });
  elAssetBrowse.addEventListener("click", pickCustomAssetFolder);
  elPathBtn.addEventListener("click", pickCustomAssetFolder);
  elAssetReset.addEventListener("click", function () {
    state.customAssetPath = "";
    localStorage.removeItem(ASSET_KEY);
    elAssetMsg.className = "asset-msg is-ok"; elAssetMsg.textContent = t().assetReset;
    refreshStatus(true);
    setStatus("ok", t().fb.reset, null);
    addLog("SYS", "Assets: " + DEFAULT_LABEL);
  });
  btnGifToggle.addEventListener("click", function () { applyGifToggle(!state.gifOverlayEnabled); });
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
    if (state.drawer) {
      var prev = state.drawer; setDrawer(null);
      (prev === "about" ? btnAbout : btnSettings).focus();
    }
  });
  window.addEventListener("focus", function () {
    var now = Date.now();
    if (state.serverLive && (now - lastFocusRefresh) > 1500) {
      lastFocusRefresh = now;
      refreshStatus(true);
    }
  });
  window.addEventListener("beforeunload", function () {
    if (server) { try { server.close(); } catch (e) {} server = null; }
  });

  elAdvPath.textContent = localGifPath;
  elAdvPath.title = localGifPath;
  applyAccent(state.accent);
  applyGifToggle(state.gifOverlayEnabled);
  applyLanguage(state.lang, false);
  startServer();
})();
