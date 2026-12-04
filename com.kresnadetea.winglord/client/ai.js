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
  var SCALE_KEY = "winglord_img_scale";
  var OPT_KEY = "winglord_ai_opts";
  var GIF_KEY = "winglord_gif_overlay";

  var ACCENTS = {
    lime:   { color: "#B5F247", ink: "#11130D", tint: "rgba(181, 242, 71, 0.14)" },
    violet: { color: "#B79CFF", ink: "#141021", tint: "rgba(183, 156, 255, 0.15)" },
    amber:  { color: "#FBBF24", ink: "#1A1305", tint: "rgba(251, 191, 36, 0.15)" },
    white:  { color: "#F4F4F5", ink: "#141417", tint: "rgba(244, 244, 245, 0.14)" }
  };

  var I18N = {
    en: {
      pushBtn: "Push",
      settingsTitle: "Settings", aboutTitle: "About", languageLabel: "Language", accentLabel: "Accent",
      imgScaleLabel: "PNG Scale", assetsFolderLabel: "Assets Folder",
      advGifToggle: "Transfer GIF Overlay", copyPath: "Copy Path", copied: "Copied",
      advGifNote: "Advanced: replace transfer.gif (or error.gif) once in this shared folder for both AI & AE, then reload panels.",
      aboutAiMeta: "Illustrator CEP Panel | Port 8099",
      defaultPrefix: "Default: ", customPrefix: "Custom: ",
      idleOk: "Ready", idleNoComp: "Select AE Comp", idleOff: "AE offline",
      hover: {
        push: "Push to AE", pushImg: function (s) { return "Push PNG (" + s + "x)"; }, scale: "Toggle PNG scale (1x / 2x)",
        pull: "Pull from AE", match: "Match Comp", ping: "Check link",
        hub: "Hub :8099", settings: "Settings", about: "About",
        splitOn: "Split: ON", splitOff: "Split: OFF",
        centerOn: "Anchor: ON", centerOff: "Anchor: OFF",
        hiddenOn: "Hidden: ON", hiddenOff: "Hidden: OFF"
      },
      fb: {
        pushing: "Pushing...", rasterizing: "Exporting PNG...", pulling: "Pulling...",
        checking: "Checking...", sent: function (n) { return n === 1 ? "1 layer created" : n + " layers created"; },
        pngSent: function (s) { return "PNG " + s + "x created"; }, pulled: "Shape pulled",
        matched: "Comp matched", failOff: "Failed: open AE", failComp: "Select AE Comp",
        lang: "Language: EN", scale: function (s) { return "PNG scale: " + s + "x"; }
      }
    },
    id: {
      pushBtn: "Push",
      settingsTitle: "Pengaturan", aboutTitle: "Tentang", languageLabel: "Bahasa", accentLabel: "Aksen",
      imgScaleLabel: "Skala PNG", assetsFolderLabel: "Folder Aset",
      advGifToggle: "Overlay GIF Transfer", copyPath: "Salin Path", copied: "Tersalin",
      advGifNote: "Lanjutan: ganti transfer.gif (atau error.gif) sekali di folder bersama ini untuk AI & AE, lalu muat ulang panel.",
      aboutAiMeta: "Panel CEP Illustrator | Port 8099",
      defaultPrefix: "Default: ", customPrefix: "Custom: ",
      idleOk: "Siap", idleNoComp: "Pilih Comp AE", idleOff: "AE terputus",
      hover: {
        push: "Push ke AE", pushImg: function (s) { return "Push PNG (" + s + "x)"; }, scale: "Ubah skala PNG (1x / 2x)",
        pull: "Pull dari AE", match: "Match Comp", ping: "Cek koneksi",
        hub: "Hub :8099", settings: "Pengaturan", about: "Tentang",
        splitOn: "Split: ON", splitOff: "Split: OFF",
        centerOn: "Anchor: ON", centerOff: "Anchor: OFF",
        hiddenOn: "Hidden: ON", hiddenOff: "Hidden: OFF"
      },
      fb: {
        pushing: "Mengirim...", rasterizing: "Ekspor PNG...", pulling: "Menarik...",
        checking: "Memeriksa...", sent: function (n) { return n + " layer dibuat"; },
        pngSent: function (s) { return "PNG " + s + "x dibuat"; }, pulled: "Shape ditarik",
        matched: "Comp disamakan", failOff: "Gagal: buka AE", failComp: "Pilih Comp AE",
        lang: "Bahasa: ID", scale: function (s) { return "Skala PNG: " + s + "x"; }
      }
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

  function loadOpts() {
    try {
      var o = JSON.parse(localStorage.getItem(OPT_KEY) || "{}");
      return { split: o.split !== false, center: o.center !== false, hidden: Boolean(o.hidden) };
    } catch (e) { return { split: true, center: true, hidden: false }; }
  }

  var state = {
    lang: (localStorage.getItem(LANG_KEY) === "id") ? "id" : "en",
    accent: ACCENTS[localStorage.getItem(ACCENT_KEY)] ? localStorage.getItem(ACCENT_KEY) : "lime",
    gifOverlayEnabled: localStorage.getItem(GIF_KEY) !== "0",
    imgScale: (localStorage.getItem(SCALE_KEY) === "2") ? "2" : "1",
    opts: loadOpts(),
    hubOnline: false,
    hasComp: false,
    compWidth: 0,
    compHeight: 0,
    assetDir: "",
    customAssetPath: "",
    busy: false,
    drawer: null,
    hoverBtn: null,
    statusTone: "wait",
    statusText: "",
    bannerMode: null,
    overlayTimer: null
  };

  var pollTimer = null;
  var localGifPath = resolveLocalAssetGifPath();

  var btnAbout = document.getElementById("btn-ai-about");
  var btnSettings = document.getElementById("btn-ai-settings");
  var btnConn = document.getElementById("btn-ai-conn");
  var drawerSettings = document.getElementById("ai-drawer-settings");
  var drawerAbout = document.getElementById("ai-drawer-about");
  var btnCloseSettings = document.getElementById("btn-close-settings");
  var btnCloseAbout = document.getElementById("btn-close-about");
  var langBtns = document.querySelectorAll(".lang-btn");
  var accentBtns = document.querySelectorAll(".accent-swatch-btn");
  var scaleBtns = document.querySelectorAll(".scale-btn");
  var elAssetReadout = document.getElementById("ai-asset-readout");
  var btnGifToggle = document.getElementById("btn-gif-toggle");
  var elAdvPath = document.getElementById("ai-adv-path");
  var btnCopyGifPath = document.getElementById("btn-copy-gif-path");
  var btnPush = document.getElementById("btn-ai-push");
  var btnPushImg = document.getElementById("btn-ai-push-img");
  var btnScale = document.getElementById("btn-ai-scale");
  var btnPull = document.getElementById("btn-ai-pull");
  var btnMatch = document.getElementById("btn-ai-match");
  var btnPing = document.getElementById("btn-ai-ping");
  var optSplit = document.getElementById("opt-split");
  var optCenter = document.getElementById("opt-center");
  var optHidden = document.getElementById("opt-hidden");
  var elOverlay = document.getElementById("ai-transfer-overlay");
  var elOverlayGif = document.getElementById("ai-overlay-gif");
  var elStripToast = document.getElementById("ai-strip-toast");
  var elMicroBar = document.getElementById("ai-micro-bar");
  var elMarker = document.getElementById("ai-strip-marker");
  var elText = document.getElementById("ai-strip-text");
  var hintBtns = [btnAbout, btnSettings, btnConn, btnPush, btnPushImg, btnScale, btnPull, btnMatch, btnPing, optSplit, optCenter, optHidden];
  var actionBtns = [btnPush, btnPushImg, btnScale, btnPull, btnMatch, btnPing, btnConn];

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
    return new Promise(function (resolve) {
      if (!window.__adobe_cep__) { resolve({ ok: false, error: "CEP runtime unavailable" }); return; }
      window.__adobe_cep__.evalScript(expr, function (raw) {
        if (!raw || raw === "EvalScript error.") { resolve({ ok: false, error: "EvalScript error in ai.jsx" }); return; }
        try { resolve(JSON.parse(raw)); } catch (e) { resolve({ ok: false, error: "Host error: " + String(raw).slice(0, 80) }); }
      });
    });
  }

  function hubRequest(method, urlPath, bodyObj) {
    return new Promise(function (resolve) {
      var payload = bodyObj ? JSON.stringify(bodyObj) : null;
      var req = http.request({
        hostname: HOST, port: PORT, path: urlPath, method: method, timeout: 15000,
        headers: payload ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(payload) } : {}
      }, function (res) {
        var chunks = [];
        res.on("data", function (c) { chunks.push(c); });
        res.on("end", function () {
          var text = Buffer.concat(chunks).toString("utf8");
          try { resolve({ status: res.statusCode, data: JSON.parse(text) }); }
          catch (e) { resolve({ status: res.statusCode, data: { ok: false, error: text || "Invalid response" } }); }
        });
      });
      req.on("timeout", function () { req.destroy(); resolve({ status: 0, data: { ok: false, error: "Hub timeout" } }); });
      req.on("error", function () { resolve({ status: 0, data: { ok: false, error: "Hub offline" } }); });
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
    if (syncToHub) hubRequest("POST", "/accent", { accent: state.accent });
  }

  function applyGifToggle(on) {
    state.gifOverlayEnabled = Boolean(on);
    localStorage.setItem(GIF_KEY, state.gifOverlayEnabled ? "1" : "0");
    btnGifToggle.setAttribute("aria-pressed", state.gifOverlayEnabled ? "true" : "false");
    btnGifToggle.textContent = state.gifOverlayEnabled ? "ON" : "OFF";
    if (!state.gifOverlayEnabled) dismissOverlay();
  }

  function applyScale(nextScale, announce) {
    state.imgScale = String(nextScale) === "2" ? "2" : "1";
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
        if (allow) items[i].removeAttribute("tabindex"); else items[i].setAttribute("tabindex", "-1");
      }
    };
    toggleTab(drawerSettings, openSet);
    toggleTab(drawerAbout, openAbt);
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
      hubRequest("POST", "/lang", { lang: state.lang });
    } else if (!state.bannerMode) {
      setIdleStatus();
    }
  }

  async function checkHub(manual, forceFresh) {
    if (manual) {
      btnPing.classList.remove("is-spinning"); void btnPing.offsetWidth; btnPing.classList.add("is-spinning");
      setStatus("wait", t().fb.checking, null);
    }
    var healthPath = (manual || forceFresh) ? "/health?fresh=1" : "/health";
    var res = await hubRequest("GET", healthPath);
    if (manual) setTimeout(function () { btnPing.classList.remove("is-spinning"); }, 380);
    if (res.status === 200 && res.data && res.data.ok) {
      state.hubOnline = true;
      state.hasComp = Boolean(res.data.hasComp);
      state.compWidth = res.data.compWidth || 0;
      state.compHeight = res.data.compHeight || 0;
      state.assetDir = res.data.assetDir || "";
      state.customAssetPath = res.data.customAssetPath || "";
      if (res.data.lang && res.data.lang !== state.lang && !manual) applyLanguage(res.data.lang, false);
      if (res.data.accent && ACCENTS[res.data.accent] && res.data.accent !== state.accent && !manual) applyAccent(res.data.accent, false);
      renderAssetReadout();
      if (!state.bannerMode) setIdleStatus();
      return res.data;
    }
    state.hubOnline = false;
    state.hasComp = false;
    if (!state.bannerMode) setIdleStatus();
    return null;
  }

  async function handlePush(asImage) {
    if (state.busy) return;
    setBusy(true);
    state.hoverBtn = null;
    if (!asImage) {
      btnPush.classList.remove("is-transferring"); void btnPush.offsetWidth; btnPush.classList.add("is-transferring");
    }
    showOverlay("transfer", asImage ? t().fb.rasterizing : t().fb.pushing, 0);
    try {
      var health = await checkHub(false, true);
      if (!health) { showOverlay("error", t().fb.failOff, 1800); return; }
      if (!health.hasComp) { showOverlay("error", t().fb.failComp, 1800); return; }
      var outFile = path.join(os.tmpdir(), "winglord_ai_out_" + Date.now() + ".json");
      var optsObj = {
        split: state.opts.split, center: state.opts.center, hidden: state.opts.hidden,
        scale: Number(state.imgScale) || 1,
        assetDir: health.assetDir || path.join(os.homedir(), "Documents", "WingLord"),
        outFile: outFile
      };
      var fnName = asImage ? "winglordExportAsImage" : "winglordExportSelection";
      var expRes = await evalHost(fnName + "(" + escapeForJsxString(JSON.stringify(optsObj)) + ")");
      if (!expRes || !expRes.ok) {
        showOverlay("error", (expRes && expRes.error) ? expRes.error : "Export failed", 1900);
        return;
      }
      var payloadStr = fs.readFileSync(outFile, "utf8");
      try { fs.unlinkSync(outFile); } catch (e) {}
      var pushRes = await hubRequest("POST", "/push", JSON.parse(payloadStr));
      if (pushRes.status === 200 && pushRes.data && pushRes.data.ok) {
        var okMsg = asImage ? t().fb.pngSent(state.imgScale) : t().fb.sent(pushRes.data.created || 0);
        showOverlay("transfer", okMsg, 1600);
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
      var res = await hubRequest("GET", "/pull");
      if (res.status !== 200 || !res.data || !res.data.ok) {
        showOverlay("error", (res.data && res.data.error) ? res.data.error : t().fb.failOff, 1800);
        return;
      }
      var inFile = path.join(os.tmpdir(), "winglord_ae_in_" + Date.now() + ".json");
      fs.writeFileSync(inFile, JSON.stringify(res.data), "utf8");
      var impRes = await evalHost("winglordImportFromAE(" + escapeForJsxString(inFile) + ")");
      try { fs.unlinkSync(inFile); } catch (e) {}
      if (impRes && impRes.ok) showOverlay("transfer", t().fb.pulled, 1500);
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

  function bindToggle(btn, key) {
    btn.setAttribute("aria-pressed", state.opts[key] ? "true" : "false");
    btn.addEventListener("click", function () {
      state.opts[key] = !state.opts[key];
      localStorage.setItem(OPT_KEY, JSON.stringify(state.opts));
      var isOn = state.opts[key];
      btn.setAttribute("aria-pressed", isOn ? "true" : "false");
      if (isOn) {
        btn.classList.remove("is-popping"); void btn.offsetWidth; btn.classList.add("is-popping");
        setTimeout(function () { btn.classList.remove("is-popping"); }, 240);
      }
      syncAria();
      state.hoverBtn = btn;
      renderStrip();
    });
  }

  // Event Bindings
  btnAbout.addEventListener("click", function () { setDrawer(state.drawer === "about" ? null : "about"); });
  btnSettings.addEventListener("click", function () { setDrawer(state.drawer === "settings" ? null : "settings"); });
  btnCloseSettings.addEventListener("click", function () { setDrawer(null); btnSettings.focus(); });
  btnCloseAbout.addEventListener("click", function () { setDrawer(null); btnAbout.focus(); });
  btnConn.addEventListener("click", function () { checkHub(true); });
  btnPing.addEventListener("click", function () { checkHub(true); });
  btnPush.addEventListener("click", function () { handlePush(false); });
  btnPushImg.addEventListener("click", function () { handlePush(true); });
  btnScale.addEventListener("click", function () { applyScale(state.imgScale === "1" ? "2" : "1", true); });
  btnPull.addEventListener("click", handlePull);
  btnMatch.addEventListener("click", handleMatchComp);
  bindToggle(optSplit, "split");
  bindToggle(optCenter, "center");
  bindToggle(optHidden, "hidden");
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
    if (state.drawer) {
      var prev = state.drawer; setDrawer(null);
      (prev === "about" ? btnAbout : btnSettings).focus();
    }
  });
  window.addEventListener("beforeunload", function () {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  });

  elAdvPath.textContent = localGifPath;
  elAdvPath.title = localGifPath;
  applyAccent(state.accent, false);
  applyGifToggle(state.gifOverlayEnabled);
  applyScale(state.imgScale, false);
  applyLanguage(state.lang, false);
  checkHub(false);
  pollTimer = setInterval(function () { if (!state.busy) checkHub(false); }, 5000);
})();
