(function () {
  "use strict";
  var http = require("http");
  var fs = require("fs");
  var os = require("os");
  var path = require("path");

  var PORT = 8099;
  var HOST = "127.0.0.1";
  var LANG_KEY = "winglord_lang";
  var ACCENT_KEY = "winglord_accent";
  var LANG_DIRTY_KEY = "winglord_lang_dirty";
  var ACCENT_DIRTY_KEY = "winglord_accent_dirty";
  var SCALE_KEY = "winglord_img_scale";
  var OPT_KEY = "winglord_ai_opts";
  var GIF_KEY = "winglord_gif_overlay";

  var ACCENTS = {
    lime:   { color: "#B5F247", ink: "#0F120A", tint: "rgba(181, 242, 71, 0.14)" },
    violet: { color: "#B79CFF", ink: "#120E1F", tint: "rgba(183, 156, 255, 0.15)" },
    amber:  { color: "#FBBF24", ink: "#181204", tint: "rgba(251, 191, 36, 0.15)" },
    white:  { color: "#F4F4F5", ink: "#121215", tint: "rgba(244, 244, 245, 0.14)" }
  };

  var I18N = {
    en: {
      pushBtn: "Push",
      settingsTitle: "Settings",
      languageLabel: "Language",
      accentLabel: "Accent",
      imgScaleLabel: "PNG Scale",
      assetsFolderLabel: "Assets Folder",
      advGifToggle: "Transfer GIF Overlay",
      gifTransferBtn: "Transfer GIF",
      gifErrorBtn: "Error GIF",
      resetBtn: "Reset",
      gifBrowseTitle: "Select Custom GIF (.gif)",
      gifSaved: "Custom GIF updated.",
      gifReset: "Default GIFs restored.",
      gifInvalid: "Select a valid .gif file.",
      copyPath: "Copy Path",
      copied: "Copied",
      advGifNote: "Shared single bundle: replacing a GIF updates both AI and AE immediately.",
      aboutAiMeta: "Illustrator Bridge | kresnadetea (MIT)",
      defaultPrefix: "Default: ",
      customPrefix: "Custom: ",
      idleOk: "Ready",
      idleNoComp: "Select AE Comp",
      idleOff: "AE offline",
      hover: {
        push: "Push to AE (Shift: Pre-comp)",
        pushImg: function (s) { return "Push PNG " + s + "x (Shift: Split)"; },
        scale: "Cycle PNG scale (1x / 2x / 3x)",
        pull: "Pull Shape Layers from AE",
        match: "Match Artboard to Comp",
        hub: "Check Local Hub",
        settings: "Settings & About",
        splitOn: "Split Layers: ON", splitOff: "Split Layers: OFF",
        centerOn: "Center Anchor: ON", centerOff: "Center Anchor: OFF",
        hiddenOn: "Include Hidden: ON", hiddenOff: "Include Hidden: OFF"
      },
      fb: {
        pushing: "Pushing...",
        pushingPrecomp: "Building Pre-comp...",
        rasterizing: "Exporting PNG...",
        splittingPng: "Splitting PNGs...",
        pulling: "Pulling...",
        checking: "Checking...",
        sent: function (n, pre) {
          if (pre) return "Pre-comp created (" + n + ")";
          return n === 1 ? "1 layer created" : (n + " layers created");
        },
        pngSent: function (s, cnt) {
          return cnt > 1 ? (cnt + " PNGs (" + s + "x) created") : ("PNG " + s + "x created");
        },
        pulled: function (n) { return n > 1 ? (n + " shapes pulled") : "Shape pulled"; },
        receivedAe: function (n) { return n > 1 ? (n + " shapes from AE") : "Received from AE"; },
        matched: "Comp matched",
        failOff: "Failed: open AE",
        failComp: "Select AE Comp",
        lang: "Language: EN",
        scale: function (s) { return "PNG scale: " + s + "x"; }
      }
    },
    id: {
      pushBtn: "Push",
      settingsTitle: "Pengaturan",
      languageLabel: "Bahasa",
      accentLabel: "Aksen",
      imgScaleLabel: "Skala PNG",
      assetsFolderLabel: "Folder Aset",
      advGifToggle: "Overlay GIF Transfer",
      gifTransferBtn: "Transfer GIF",
      gifErrorBtn: "Error GIF",
      resetBtn: "Reset",
      gifBrowseTitle: "Pilih File GIF Kustom (.gif)",
      gifSaved: "GIF kustom diperbarui.",
      gifReset: "GIF bawaan dikembalikan.",
      gifInvalid: "Pilih file .gif yang valid.",
      copyPath: "Salin Path",
      copied: "Tersalin",
      advGifNote: "Single bundle bersama: mengganti GIF langsung berlaku untuk AI dan AE.",
      aboutAiMeta: "Bridge Illustrator | kresnadetea (MIT)",
      defaultPrefix: "Default: ",
      customPrefix: "Custom: ",
      idleOk: "Siap",
      idleNoComp: "Pilih Comp AE",
      idleOff: "AE terputus",
      hover: {
        push: "Kirim ke AE (Shift: Pre-comp)",
        pushImg: function (s) { return "Kirim PNG " + s + "x (Shift: Split)"; },
        scale: "Ubah skala PNG (1x / 2x / 3x)",
        pull: "Tarik Shape Layer dari AE",
        match: "Samakan Artboard ke Comp",
        hub: "Cek Hub Lokal",
        settings: "Pengaturan & Tentang",
        splitOn: "Split Layer: ON", splitOff: "Split Layer: OFF",
        centerOn: "Center Anchor: ON", centerOff: "Center Anchor: OFF",
        hiddenOn: "Sertakan Hidden: ON", hiddenOff: "Sertakan Hidden: OFF"
      },
      fb: {
        pushing: "Mengirim...",
        pushingPrecomp: "Membuat Pre-comp...",
        rasterizing: "Ekspor PNG...",
        splittingPng: "Memisah PNG...",
        pulling: "Menarik...",
        checking: "Memeriksa...",
        sent: function (n, pre) {
          if (pre) return "Pre-comp dibuat (" + n + ")";
          return n + " layer dibuat";
        },
        pngSent: function (s, cnt) {
          return cnt > 1 ? (cnt + " PNG (" + s + "x) dibuat") : ("PNG " + s + "x dibuat");
        },
        pulled: function (n) { return n > 1 ? (n + " shape ditarik") : "Shape ditarik"; },
        receivedAe: function (n) { return n > 1 ? (n + " shape dari AE") : "Diterima dari AE"; },
        matched: "Comp disamakan",
        failOff: "Gagal: buka AE",
        failComp: "Pilih Comp AE",
        lang: "Bahasa: ID",
        scale: function (s) { return "Skala PNG: " + s + "x"; }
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

  function loadOpts() {
    try {
      var o = JSON.parse(localStorage.getItem(OPT_KEY) || "{}");
      return { split: o.split !== false, center: o.center !== false, hidden: Boolean(o.hidden) };
    } catch (e) { return { split: true, center: true, hidden: false }; }
  }

  function normalizeScale(val) {
    var s = String(val || "1");
    return (s === "2" || s === "3") ? s : "1";
  }

  var assetsDir = resolveClientAssetsDir();
  var localGifPath = assetsDir ? path.join(assetsDir, "transfer.gif") : "com.kresnadetea.winglord/client/assets/transfer.gif";

  var state = {
    lang: (localStorage.getItem(LANG_KEY) === "id") ? "id" : "en",
    accent: ACCENTS[localStorage.getItem(ACCENT_KEY)] ? localStorage.getItem(ACCENT_KEY) : "lime",
    gifOverlayEnabled: localStorage.getItem(GIF_KEY) !== "0",
    imgScale: normalizeScale(localStorage.getItem(SCALE_KEY)),
    opts: loadOpts(),
    hubOnline: false,
    hasComp: false,
    compWidth: 0,
    compHeight: 0,
    assetDir: "",
    customAssetPath: "",
    busy: false,
    drawerOpen: false,
    hoverBtn: null,
    statusTone: "wait",
    statusText: "",
    bannerMode: null,
    overlayTimer: null
  };

  var pollTimer = null;
  var eventTimer = null;
  var evalQueue = Promise.resolve();
  var gifVer = 1;
  var checkingHub = false;
  var pollingEvents = false;

  var btnSettings = document.getElementById("btn-ai-settings");
  var btnConn = document.getElementById("btn-ai-conn");
  var drawerSettings = document.getElementById("ai-drawer-settings");
  var btnCloseSettings = document.getElementById("btn-close-settings");
  var langBtns = document.querySelectorAll(".lang-btn");
  var accentBtns = document.querySelectorAll(".accent-swatch-btn");
  var scaleBtns = document.querySelectorAll(".scale-btn");
  var elAssetReadout = document.getElementById("ai-asset-readout");
  var btnGifToggle = document.getElementById("btn-gif-toggle");
  var btnGifTransfer = document.getElementById("btn-gif-browse-transfer");
  var btnGifError = document.getElementById("btn-gif-browse-error");
  var btnGifReset = document.getElementById("btn-gif-reset");
  var elGifMsg = document.getElementById("ai-gif-msg");
  var elAdvPath = document.getElementById("ai-adv-path");
  var btnCopyGifPath = document.getElementById("btn-copy-gif-path");
  var btnPush = document.getElementById("btn-ai-push");
  var btnPushImg = document.getElementById("btn-ai-push-img");
  var btnScale = document.getElementById("btn-ai-scale");
  var btnPull = document.getElementById("btn-ai-pull");
  var btnMatch = document.getElementById("btn-ai-match");
  var optSplit = document.getElementById("opt-split");
  var optCenter = document.getElementById("opt-center");
  var optHidden = document.getElementById("opt-hidden");
  var elOverlay = document.getElementById("ai-transfer-overlay");
  var elOverlayGif = document.getElementById("ai-overlay-gif");
  var elStripToast = document.getElementById("ai-strip-toast");
  var elMicroBar = document.getElementById("ai-micro-bar");
  var elMarker = document.getElementById("ai-strip-marker");
  var elText = document.getElementById("ai-strip-text");
  var hintBtns = [btnSettings, btnConn, btnPush, btnPushImg, btnScale, btnPull, btnMatch, optSplit, optCenter, optHidden];
  var actionBtns = [btnPush, btnPushImg, btnScale, btnPull, btnMatch, btnConn];

  function t() { return I18N[state.lang] || I18N.en; }
  function escapeForJsxString(s) { return JSON.stringify(String(s || "")); }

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

  function evalHost(expr) {
    var run = function () {
      return new Promise(function (resolve) {
        if (!window.__adobe_cep__) { resolve({ ok: false, error: "CEP runtime unavailable" }); return; }
        window.__adobe_cep__.evalScript(expr, function (raw) {
          if (!raw || raw === "EvalScript error.") { resolve({ ok: false, error: "EvalScript error in ai.jsx" }); return; }
          try { resolve(JSON.parse(raw)); } catch (e) { resolve({ ok: false, error: "Host error: " + String(raw).slice(0, 80) }); }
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

  function hubRequest(method, urlPath, bodyData, timeoutMs) {
    return new Promise(function (resolve) {
      var settled = false;
      function done(out) {
        if (settled) return;
        settled = true;
        resolve(out);
      }
      var payload = null;
      if (typeof bodyData === "string") payload = bodyData;
      else if (bodyData !== null && bodyData !== undefined) payload = JSON.stringify(bodyData);
      var req = http.request({
        hostname: HOST, port: PORT, path: urlPath, method: method, timeout: timeoutMs || 15000,
        headers: payload ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(payload) } : {}
      }, function (res) {
        var chunks = [];
        res.on("data", function (c) { chunks.push(c); });
        res.on("end", function () {
          var text = Buffer.concat(chunks).toString("utf8");
          try { done({ status: res.statusCode, data: JSON.parse(text) }); }
          catch (e) { done({ status: res.statusCode, data: { ok: false, error: text || "Invalid response" } }); }
        });
      });
      req.on("timeout", function () { req.destroy(); done({ status: 0, data: { ok: false, error: "Hub timeout" } }); });
      req.on("error", function () { done({ status: 0, data: { ok: false, error: "Hub offline" } }); });
      if (payload) req.write(payload);
      req.end();
    });
  }

  function applyAccent(key, syncToHub) {
    var a = ACCENTS[key] || ACCENTS.lime;
    state.accent = ACCENTS[key] ? key : "lime";
    localStorage.setItem(ACCENT_KEY, state.accent);
    document.documentElement.style.setProperty("--accent", a.color);
    document.documentElement.style.setProperty("--accent-ink", a.ink);
    document.documentElement.style.setProperty("--accent-tint", a.tint);
    for (var i = 0; i < accentBtns.length; i++) {
      accentBtns[i].setAttribute("aria-pressed", accentBtns[i].getAttribute("data-accent") === state.accent ? "true" : "false");
    }
    if (syncToHub) {
      localStorage.setItem(ACCENT_DIRTY_KEY, "1");
      hubRequest("POST", "/accent", { accent: state.accent }).then(function (r) {
        if (r && r.status === 200) localStorage.removeItem(ACCENT_DIRTY_KEY);
      });
    }
  }

  function applyGifToggle(on) {
    state.gifOverlayEnabled = Boolean(on);
    localStorage.setItem(GIF_KEY, state.gifOverlayEnabled ? "1" : "0");
    btnGifToggle.setAttribute("aria-pressed", state.gifOverlayEnabled ? "true" : "false");
    btnGifToggle.textContent = state.gifOverlayEnabled ? "ON" : "OFF";
    if (!state.gifOverlayEnabled) dismissOverlay();
  }

  function applyScale(nextScale, announce) {
    state.imgScale = normalizeScale(nextScale);
    localStorage.setItem(SCALE_KEY, state.imgScale);
    btnScale.textContent = state.imgScale + "x";
    for (var k = 0; k < scaleBtns.length; k++) {
      scaleBtns[k].setAttribute("aria-pressed", scaleBtns[k].getAttribute("data-scale") === state.imgScale ? "true" : "false");
    }
    syncAria();
    if (announce) setStatus("ok", t().fb.scale(state.imgScale), null);
  }

  function resolveHint(btn) {
    var tk = btn.getAttribute("data-toggle-key");
    if (tk) {
      var on = btn.getAttribute("aria-pressed") === "true";
      return t().hover[tk + (on ? "On" : "Off")];
    }
    var hk = btn.getAttribute("data-hint-key");
    var v = t().hover[hk];
    return typeof v === "function" ? v(state.imgScale) : (v || "");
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
      var hint = resolveHint(state.hoverBtn);
      elMarker.style.display = "none";
      elText.className = "micro-text is-hint tabular";
      elText.textContent = hint;
      elText.title = hint;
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

  function setConnIcon(tone) {
    btnConn.classList.remove("state-ok", "state-wait", "state-err");
    btnConn.classList.add("state-" + tone);
  }

  function setIdleStatus() {
    if (!state.hubOnline) { setConnIcon("err"); setStatus("err", t().idleOff, null); return; }
    if (!state.hasComp) { setConnIcon("wait"); setStatus("wait", t().idleNoComp, null); return; }
    setConnIcon("ok"); setStatus("ok", t().idleOk, null);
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

  function setBusy(flag) {
    state.busy = flag;
    for (var i = 0; i < actionBtns.length; i++) actionBtns[i].disabled = flag;
  }

  function renderAssetReadout() {
    var isCustom = Boolean(state.customAssetPath);
    var show = state.customAssetPath || state.assetDir || "[Project AE]/WingLord";
    elAssetReadout.className = isCustom ? "asset-status-line is-custom" : "asset-status-line is-default";
    elAssetReadout.textContent = (isCustom ? t().customPrefix : t().defaultPrefix) + show;
    elAssetReadout.title = show;
  }

  function setDrawer(open) {
    state.drawerOpen = Boolean(open);
    drawerSettings.classList.toggle("is-open", state.drawerOpen);
    drawerSettings.setAttribute("aria-hidden", state.drawerOpen ? "false" : "true");
    btnSettings.setAttribute("aria-expanded", state.drawerOpen ? "true" : "false");
    if (!state.drawerOpen) {
      elGifMsg.textContent = "";
    }
    var items = drawerSettings.querySelectorAll("button, input");
    for (var i = 0; i < items.length; i++) {
      if (state.drawerOpen) items[i].removeAttribute("tabindex");
      else items[i].setAttribute("tabindex", "-1");
    }
  }

  function syncAria() {
    for (var i = 0; i < hintBtns.length; i++) hintBtns[i].setAttribute("aria-label", resolveHint(hintBtns[i]));
  }

  function applyLanguage(lang, syncToHub) {
    state.lang = lang === "id" ? "id" : "en";
    localStorage.setItem(LANG_KEY, state.lang);
    document.documentElement.lang = state.lang;
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute("data-i18n");
      if (t()[k]) nodes[i].textContent = t()[k];
    }
    for (var b = 0; b < langBtns.length; b++) {
      langBtns[b].setAttribute("aria-pressed", langBtns[b].getAttribute("data-lang") === state.lang ? "true" : "false");
    }
    syncAria();
    renderAssetReadout();
    if (syncToHub) {
      setStatus("ok", t().fb.lang, null);
      localStorage.setItem(LANG_DIRTY_KEY, "1");
      hubRequest("POST", "/lang", { lang: state.lang }).then(function (r) {
        if (r && r.status === 200) localStorage.removeItem(LANG_DIRTY_KEY);
      });
    } else if (!state.bannerMode) {
      setIdleStatus();
    }
  }

  async function checkHub(manual, forceFresh) {
    if (!manual && !forceFresh && checkingHub) return null;
    checkingHub = true;
    try {
    if (manual) setStatus("wait", t().fb.checking, null);
    var healthPath = (manual || forceFresh) ? "/health?fresh=1" : "/health";
    var res = await hubRequest("GET", healthPath, null, 3000);
    if (res.status === 200 && res.data && res.data.ok) {
      state.hubOnline = true;
      state.hasComp = Boolean(res.data.hasComp);
      state.compWidth = res.data.compWidth || 0;
      state.compHeight = res.data.compHeight || 0;
      state.assetDir = res.data.assetDir || "";
      state.customAssetPath = res.data.customAssetPath || "";
      if (localStorage.getItem(LANG_DIRTY_KEY) === "1") {
        hubRequest("POST", "/lang", { lang: state.lang }).then(function (r) {
          if (r && r.status === 200) localStorage.removeItem(LANG_DIRTY_KEY);
        });
      } else if (res.data.lang && res.data.lang !== state.lang && !manual) {
        applyLanguage(res.data.lang, false);
      }
      if (localStorage.getItem(ACCENT_DIRTY_KEY) === "1") {
        hubRequest("POST", "/accent", { accent: state.accent }).then(function (r) {
          if (r && r.status === 200) localStorage.removeItem(ACCENT_DIRTY_KEY);
        });
      } else if (res.data.accent && ACCENTS[res.data.accent] && res.data.accent !== state.accent && !manual) {
        applyAccent(res.data.accent, false);
      }
      renderAssetReadout();
      if (!state.bannerMode) setIdleStatus();
      return res.data;
    }
    state.hubOnline = false;
    state.hasComp = false;
    if (!state.bannerMode) setIdleStatus();
    return null;
    } finally {
      checkingHub = false;
    }
  }

  async function pollIncomingEvents() {
    if (!state.hubOnline || state.busy || pollingEvents) return;
    pollingEvents = true;
    try {
      var res = await hubRequest("GET", "/events", null, 1200);
      if (res.status !== 200 || !res.data || !res.data.ok || !res.data.event) return;
      var evt = res.data.event;
      if (evt.type !== "send_to_ai" || !evt.data) return;

      setBusy(true);
      var inFile = path.join(os.tmpdir(), "winglord_ae_in_" + Date.now() + "_" + Math.floor(Math.random() * 10000) + ".json");
      try {
        fs.writeFileSync(inFile, JSON.stringify(evt.data), "utf8");
        var impRes = await evalHost("winglordImportFromAE(" + escapeForJsxString(inFile) + ")");
        if (impRes && impRes.ok) {
          showOverlay("transfer", t().fb.receivedAe(impRes.imported || 1), 1500);
          await hubRequest("POST", "/events/ack", { id: evt.id, ok: true, imported: impRes.imported || 1 }, 3000);
        } else {
          var errMsg = (impRes && impRes.error) ? impRes.error : "Import failed";
          showOverlay("error", errMsg, 1800);
          await hubRequest("POST", "/events/ack", { id: evt.id, ok: false, error: errMsg }, 3000);
        }
      } finally {
        try { fs.unlinkSync(inFile); } catch (e) {}
        setBusy(false);
      }
    } finally {
      pollingEvents = false;
    }
  }

  async function handlePush(asImage, shiftHeld) {
    if (state.busy) return;
    setBusy(true);
    state.hoverBtn = null;
    var wantPrecomp = Boolean(!asImage && shiftHeld);
    var wantSplitPng = Boolean(asImage && shiftHeld);

    if (!asImage) {
      btnPush.classList.remove("is-transferring"); void btnPush.offsetWidth; btnPush.classList.add("is-transferring");
    }
    var busyTxt = asImage
      ? (wantSplitPng ? t().fb.splittingPng : t().fb.rasterizing)
      : (wantPrecomp ? t().fb.pushingPrecomp : t().fb.pushing);
    showOverlay("transfer", busyTxt, 0);

    try {
      var health = await checkHub(false, true);
      if (!health) { showOverlay("error", t().fb.failOff, 1800); return; }
      if (!health.hasComp) { showOverlay("error", t().fb.failComp, 1800); return; }
      var outFile = path.join(os.tmpdir(), "winglord_ai_out_" + Date.now() + "_" + Math.floor(Math.random() * 10000) + ".json");
      var optsObj = {
        split: state.opts.split,
        center: state.opts.center,
        hidden: state.opts.hidden,
        precomp: wantPrecomp,
        splitPng: wantSplitPng,
        scale: Number(state.imgScale) || 1,
        assetDir: health.assetDir || path.join(os.homedir(), "Documents", "WingLord"),
        outFile: outFile
      };
      var fnName = asImage ? "winglordExportAsImage" : "winglordExportSelection";
      var payloadStr = "";
      try {
        var expRes = await evalHost(fnName + "(" + escapeForJsxString(JSON.stringify(optsObj)) + ")");
        if (!expRes || !expRes.ok) {
          showOverlay("error", (expRes && expRes.error) ? expRes.error : "Export failed", 1900);
          return;
        }
        payloadStr = fs.readFileSync(outFile, "utf8");
      } finally {
        try { fs.unlinkSync(outFile); } catch (e) {}
      }
      var pushRes = await hubRequest("POST", "/push", payloadStr, 60000);
      if (pushRes.status === 200 && pushRes.data && pushRes.data.ok) {
        var createdCnt = pushRes.data.created || 0;
        var okMsg = asImage
          ? t().fb.pngSent(state.imgScale, createdCnt)
          : t().fb.sent(createdCnt, Boolean(pushRes.data.precomposed));
        showOverlay("transfer", okMsg, 1500);
      } else {
        showOverlay("error", (pushRes.data && pushRes.data.error) ? pushRes.data.error : "Push failed", 1900);
      }
    } catch (err) {
      showOverlay("error", String(err.message || err), 1900);
    } finally {
      setTimeout(function () { btnPush.classList.remove("is-transferring"); }, 320);
      setBusy(false);
    }
  }

  async function handlePull() {
    if (state.busy) return;
    setBusy(true);
    showOverlay("transfer", t().fb.pulling, 0);
    try {
      var res = await hubRequest("GET", "/pull", null, 60000);
      if (res.status !== 200 || !res.data || !res.data.ok) {
        showOverlay("error", (res.data && res.data.error) ? res.data.error : t().fb.failOff, 1800);
        return;
      }
      var inFile = path.join(os.tmpdir(), "winglord_ae_in_" + Date.now() + "_" + Math.floor(Math.random() * 10000) + ".json");
      var impRes = null;
      try {
        fs.writeFileSync(inFile, JSON.stringify(res.data), "utf8");
        impRes = await evalHost("winglordImportFromAE(" + escapeForJsxString(inFile) + ")");
      } finally {
        try { fs.unlinkSync(inFile); } catch (e) {}
      }
      if (impRes && impRes.ok) showOverlay("transfer", t().fb.pulled(impRes.imported || 1), 1500);
      else showOverlay("error", (impRes && impRes.error) ? impRes.error : "Pull failed", 1800);
    } finally { setBusy(false); }
  }

  async function handleMatchComp() {
    if (state.busy) return;
    setBusy(true);
    try {
      var health = await checkHub(false, true);
      if (!health) { showOverlay("error", t().fb.failOff, 1800); return; }
      if (!health.hasComp) { showOverlay("error", t().fb.failComp, 1800); return; }
      var res = await evalHost("winglordMatchArtboard(" + health.compWidth + "," + health.compHeight + ")");
      if (res && res.ok) showOverlay("transfer", t().fb.matched, 1400);
      else showOverlay("error", (res && res.error) ? res.error : "Match failed", 1800);
    } finally { setBusy(false); }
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

  function bindToggle(btn, key) {
    btn.setAttribute("aria-pressed", state.opts[key] ? "true" : "false");
    btn.addEventListener("click", function () {
      state.opts[key] = !state.opts[key];
      localStorage.setItem(OPT_KEY, JSON.stringify(state.opts));
      btn.setAttribute("aria-pressed", state.opts[key] ? "true" : "false");
      syncAria();
      state.hoverBtn = btn;
      renderStrip();
    });
  }

  // Event Bindings
  btnSettings.addEventListener("click", function () { setDrawer(!state.drawerOpen); });
  btnCloseSettings.addEventListener("click", function () { setDrawer(false); btnSettings.focus(); });
  btnConn.addEventListener("click", function () { checkHub(true); });
  btnPush.addEventListener("click", function (e) { handlePush(false, Boolean(e && e.shiftKey)); });
  btnPushImg.addEventListener("click", function (e) { handlePush(true, Boolean(e && e.shiftKey)); });
  btnScale.addEventListener("click", function () {
    var next = state.imgScale === "1" ? "2" : (state.imgScale === "2" ? "3" : "1");
    applyScale(next, true);
  });
  btnPull.addEventListener("click", handlePull);
  btnMatch.addEventListener("click", handleMatchComp);
  bindToggle(optSplit, "split");
  bindToggle(optCenter, "center");
  bindToggle(optHidden, "hidden");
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
    accentBtns[a].addEventListener("click", function () { applyAccent(this.getAttribute("data-accent"), true); });
  }
  for (var s = 0; s < scaleBtns.length; s++) {
    scaleBtns[s].addEventListener("click", function () { applyScale(this.getAttribute("data-scale"), true); });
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
  window.addEventListener("resize", function () {
    if (state.drawerOpen && window.innerHeight <= 88) setDrawer(false);
  });
  window.addEventListener("beforeunload", function () {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (eventTimer) { clearInterval(eventTimer); eventTimer = null; }
  });

  elAdvPath.textContent = localGifPath;
  elAdvPath.title = localGifPath;
  applyAccent(state.accent, false);
  applyGifToggle(state.gifOverlayEnabled);
  applyScale(state.imgScale, false);
  applyLanguage(state.lang, false);
  checkHub(false);
  pollTimer = setInterval(function () { if (!state.busy) checkHub(false); }, 5000);
  eventTimer = setInterval(pollIncomingEvents, 800);
})();
