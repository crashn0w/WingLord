// WingLord v1.3.0 - Illustrator ExtendScript Host (ES3)
// Developed by kresnadetea

function wlEscapeStr(s) {
  var str = String(s);
  var BS = String.fromCharCode(92);
  var out = "";
  for (var i = 0; i < str.length; i++) {
    var ch = str.charAt(i);
    var code = str.charCodeAt(i);
    if (code === 92) out += BS + BS;
    else if (code === 34) out += BS + ch;
    else if (code === 13 || code === 3) out += BS + "r";
    else if (code === 10) out += BS + "n";
    else if (code === 9) out += BS + "t";
    else if (code < 32) {
      var hex = code.toString(16);
      while (hex.length < 4) hex = "0" + hex;
      out += BS + "u" + hex;
    } else {
      out += ch;
    }
  }
  return out;
}

function wlStringify(val) {
  if (val === null || val === undefined) return "null";
  var Q = String.fromCharCode(34);
  var t = typeof val;
  if (t === "number") return isFinite(val) ? String(val) : "0";
  if (t === "boolean") return val ? "true" : "false";
  if (t === "string") return Q + wlEscapeStr(val) + Q;
  if (val instanceof Array) {
    var arr = [];
    for (var i = 0; i < val.length; i++) arr.push(wlStringify(val[i]));
    return "[" + arr.join(",") + "]";
  }
  var props = [];
  for (var k in val) {
    if (val.hasOwnProperty(k) && typeof val[k] !== "function") {
      props.push(Q + wlEscapeStr(k) + Q + ":" + wlStringify(val[k]));
    }
  }
  return "{" + props.join(",") + "}";
}

function wlParse(str) {
  if (typeof JSON !== "undefined" && JSON.parse) return JSON.parse(str);
  return eval("(" + str + ")");
}

function wlEnsureDir(dirPath) {
  var f = new Folder(dirPath);
  if (!f.exists) {
    if (f.parent && !f.parent.exists && f.parent.fsName !== f.fsName) wlEnsureDir(f.parent.fsName);
    f.create();
  }
  return f;
}

function wlClamp01(n) {
  if (typeof n !== "number" || !isFinite(n)) return 0;
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

function wlClamp255(v) {
  if (typeof v !== "number" || !isFinite(v)) return 0;
  var n = Math.round(v * 255);
  if (n < 0) return 0;
  if (n > 255) return 255;
  return n;
}

function wlIsSmoothVertex(inX, inY, outX, outY) {
  var lenIn = Math.sqrt(inX * inX + inY * inY);
  var lenOut = Math.sqrt(outX * outX + outY * outY);
  if (lenIn < 0.01 || lenOut < 0.01) return false;
  var dot = (inX * outX + inY * outY) / (lenIn * lenOut);
  return dot < -0.999;
}

function wlExtractItemMatrix(item) {
  var res = { rotation: 0, scaleX: 1, scaleY: 1, flipped: false, valid: false };
  try {
    var m = item.matrix;
    if (!m) return res;
    var a = m.mValueA, b = m.mValueB, c = m.mValueC, d = m.mValueD;
    if (!isFinite(a) || !isFinite(b) || !isFinite(c) || !isFinite(d)) return res;
    var sx = Math.sqrt(a * a + b * b);
    var sy = Math.sqrt(c * c + d * d);
    if (sx < 1e-6 || sy < 1e-6) return res;
    var rotDeg = -Math.atan2(b, a) * 180 / Math.PI;
    if (Math.abs(rotDeg) < 0.01) rotDeg = 0;
    var det = a * d - b * c;
    res.rotation = rotDeg;
    res.scaleX = sx;
    res.scaleY = sy;
    res.flipped = (det > 0);
    res.valid = true;
  } catch (e) {}
  return res;
}


function wlExtractLayerColor(item) {
  try {
    if (item && item.layer && item.layer.color) {
      var lc = item.layer.color;
      if (typeof lc.red === "number" && typeof lc.green === "number" && typeof lc.blue === "number") {
        return [Math.round(lc.red), Math.round(lc.green), Math.round(lc.blue)];
      }
    }
  } catch (e) {}
  return null;
}

function winglordSelectGif(promptText) {
  try {
    var picked = File.openDialog(promptText || "Select GIF file", "*.gif");
    if (!picked) return wlStringify({ ok: true, cancelled: true, path: "" });
    return wlStringify({ ok: true, cancelled: false, path: picked.fsName });
  } catch (e) {
    return wlStringify({ ok: false, error: e.toString() });
  }
}

function wlColorToRGB01(col) {
  if (!col) return null;
  try {
    var tn = col.typename;
    if (tn === "NoColor") return null;
    if (tn === "RGBColor") return [wlClamp01(col.red / 255), wlClamp01(col.green / 255), wlClamp01(col.blue / 255)];
    if (tn === "GrayColor") { var g = wlClamp01(1 - (col.gray / 100)); return [g, g, g]; }
    if (tn === "CMYKColor") {
      var c = col.cyan / 100, m = col.magenta / 100, y = col.yellow / 100, k = col.black / 100;
      return [wlClamp01((1 - c) * (1 - k)), wlClamp01((1 - m) * (1 - k)), wlClamp01((1 - y) * (1 - k))];
    }
    if (tn === "SpotColor" && col.spot && col.spot.color) {
      var baseRgb = wlColorToRGB01(col.spot.color);
      if (!baseRgb) return null;
      var tint = (typeof col.tint === "number" && isFinite(col.tint)) ? wlClamp01(col.tint / 100) : 1;
      return [
        wlClamp01(1 - (1 - baseRgb[0]) * tint),
        wlClamp01(1 - (1 - baseRgb[1]) * tint),
        wlClamp01(1 - (1 - baseRgb[2]) * tint)
      ];
    }
    if (tn === "GradientColor" && col.gradient && col.gradient.gradientStops.length > 0) {
      return wlColorToRGB01(col.gradient.gradientStops[0].color);
    }
  } catch (e) {}
  return null;
}

function wlSafeProp(obj, prop) {
  try {
    if (!obj) return { ok: false, val: null };
    return { ok: true, val: obj[prop] };
  } catch (e) {
    return { ok: false, val: null };
  }
}

function wlReadAttr(primary, fallback, prop) {
  var r1 = wlSafeProp(primary, prop);
  if (r1.ok && r1.val !== null && r1.val !== undefined) return r1.val;
  var r2 = wlSafeProp(fallback, prop);
  if (r2.ok && r2.val !== null && r2.val !== undefined) return r2.val;
  return null;
}

function wlCapsToStr(capVal) {
  if (capVal === null || capVal === undefined) return "NORMAL";
  try {
    if (capVal === FontCapsOption.ALLCAPS) return "ALL_CAPS";
    if (capVal === FontCapsOption.SMALLCAPS) return "SMALL_CAPS";
    if (typeof FontCapsOption.ALLSMALLCAPS !== "undefined" && capVal === FontCapsOption.ALLSMALLCAPS) return "ALL_SMALL_CAPS";
  } catch (e) {}
  var s = String(capVal);
  if (s.indexOf("ALLSMALL") >= 0) return "ALL_SMALL_CAPS";
  if (s.indexOf("ALLCAPS") >= 0) return "ALL_CAPS";
  if (s.indexOf("SMALLCAPS") >= 0) return "SMALL_CAPS";
  return "NORMAL";
}

function wlBaselinePosToStr(bpVal) {
  if (bpVal === null || bpVal === undefined) return "NORMAL";
  try {
    if (bpVal === FontBaselineOption.SUPERSCRIPT) return "SUPERSCRIPT";
    if (bpVal === FontBaselineOption.SUBSCRIPT) return "SUBSCRIPT";
  } catch (e) {}
  var s = String(bpVal);
  if (s.indexOf("SUPERSCRIPT") >= 0) return "SUPERSCRIPT";
  if (s.indexOf("SUBSCRIPT") >= 0) return "SUBSCRIPT";
  return "NORMAL";
}

function wlKernMethodToStr(kmVal) {
  if (kmVal === null || kmVal === undefined) return "METRICS";
  try {
    if (kmVal === AutoKernType.OPTICAL) return "OPTICAL";
    if (kmVal === AutoKernType.NOAUTOKERN) return "NONE";
    if (kmVal === AutoKernType.AUTO || kmVal === AutoKernType.METRICSROMANONLY) return "METRICS";
  } catch (e) {}
  var s = String(kmVal);
  if (s.indexOf("OPTICAL") >= 0) return "OPTICAL";
  if (s.indexOf("NOAUTOKERN") >= 0) return "NONE";
  return "METRICS";
}

function wlExtractCharStyle(primaryCa, fallbackCa) {
  var tFill = wlColorToRGB01(wlReadAttr(primaryCa, fallbackCa, "fillColor"));
  var tStroke = wlColorToRGB01(wlReadAttr(primaryCa, fallbackCa, "strokeColor"));
  var swVal = wlReadAttr(primaryCa, fallbackCa, "strokeWeight");
  var tStrokeW = (typeof swVal === "number" && isFinite(swVal) && swVal > 0) ? swVal : 0;
  var hasTextStroke = Boolean(tStroke && tStrokeW > 0);

  var fontName = "";
  var tfVal = wlReadAttr(primaryCa, fallbackCa, "textFont");
  if (tfVal) { try { fontName = String(tfVal.name || ""); } catch (e) {} }

  var fsVal = wlReadAttr(primaryCa, fallbackCa, "size");
  var fontSize = (typeof fsVal === "number" && isFinite(fsVal) && fsVal > 0) ? fsVal : 24;

  var trkVal = wlReadAttr(primaryCa, fallbackCa, "tracking");
  var trackingVal = (typeof trkVal === "number" && isFinite(trkVal)) ? trkVal : 0;

  var alVal = wlReadAttr(primaryCa, fallbackCa, "autoLeading");
  var autoLeadVal = (typeof alVal === "boolean") ? alVal : true;

  var leadingVal = 0;
  if (!autoLeadVal) {
    var ldVal = wlReadAttr(primaryCa, fallbackCa, "leading");
    if (typeof ldVal === "number" && isFinite(ldVal) && ldVal > 0) leadingVal = ldVal;
  }

  var bsVal = wlReadAttr(primaryCa, fallbackCa, "baselineShift");
  var baselineShiftVal = (typeof bsVal === "number" && isFinite(bsVal)) ? bsVal : 0;

  var hsVal = wlReadAttr(primaryCa, fallbackCa, "horizontalScale");
  var hScaleVal = (typeof hsVal === "number" && isFinite(hsVal) && hsVal > 0) ? hsVal : 100;

  var vsVal = wlReadAttr(primaryCa, fallbackCa, "verticalScale");
  var vScaleVal = (typeof vsVal === "number" && isFinite(vsVal) && vsVal > 0) ? vsVal : 100;

  var rotVal = wlReadAttr(primaryCa, fallbackCa, "rotation");
  var charRotVal = (typeof rotVal === "number" && isFinite(rotVal)) ? rotVal : 0;

  var tsVal = wlReadAttr(primaryCa, fallbackCa, "Tsume");
  var tsumeVal = (typeof tsVal === "number" && isFinite(tsVal) && tsVal >= 0) ? tsVal : 0;

  var ligVal = wlReadAttr(primaryCa, fallbackCa, "ligature");
  var ligatureVal = (typeof ligVal === "boolean") ? ligVal : true;

  var nbVal = wlReadAttr(primaryCa, fallbackCa, "noBreak");
  var noBreakVal = (typeof nbVal === "boolean") ? nbVal : false;

  var capsMode = wlCapsToStr(wlReadAttr(primaryCa, fallbackCa, "capitalization"));
  var baselinePos = wlBaselinePosToStr(wlReadAttr(primaryCa, fallbackCa, "baselinePosition"));
  var autoKern = wlKernMethodToStr(wlReadAttr(primaryCa, fallbackCa, "kerningMethod"));

  return {
    font: fontName,
    fontSize: fontSize,
    tracking: trackingVal,
    autoLeading: autoLeadVal,
    leading: leadingVal,
    baselineShift: baselineShiftVal,
    hScale: hScaleVal,
    vScale: vScaleVal,
    charRotation: charRotVal,
    tsume: tsumeVal,
    ligature: ligatureVal,
    noBreak: noBreakVal,
    capsMode: capsMode,
    allCaps: capsMode === "ALL_CAPS",
    smallCaps: capsMode === "SMALL_CAPS",
    baselinePos: baselinePos,
    autoKern: autoKern,
    applyFill: Boolean(tFill),
    fillColor: tFill || [1, 1, 1],
    applyStroke: hasTextStroke,
    strokeColor: tStroke || [0, 0, 0],
    strokeWidth: hasTextStroke ? tStrokeW : 0
  };
}

function wlStyleSig(st) {
  var fStr = st.applyFill ? (Math.round(st.fillColor[0] * 255) + "," + Math.round(st.fillColor[1] * 255) + "," + Math.round(st.fillColor[2] * 255)) : "none";
  var sStr = st.applyStroke ? (Math.round(st.strokeColor[0] * 255) + "," + Math.round(st.strokeColor[1] * 255) + "," + Math.round(st.strokeColor[2] * 255) + ":" + Math.round(st.strokeWidth * 100)) : "none";
  return [st.font, Math.round(st.fontSize * 100), Math.round(st.tracking), st.autoLeading ? "A" : Math.round(st.leading * 100), Math.round(st.baselineShift * 100), Math.round(st.hScale * 10), Math.round(st.vScale * 10), st.capsMode, st.baselinePos, st.autoKern, fStr, sStr].join("|");
}

function wlIsClippingItem(item) {
  try {
    if (!item) return false;
    if (item.typename === "PathItem") return Boolean(item.clipping);
    if (item.typename === "CompoundPathItem" && item.pathItems.length > 0) {
      return Boolean(item.pathItems[0].clipping);
    }
  } catch (e) {}
  return false;
}

function wlGetSelectionArray(doc) {
  var list = [];
  if (!doc || !doc.selection) return list;
  try {
    if (doc.selection.typename === "TextRange" && doc.selection.parent) {
      list.push(doc.selection.parent);
      return list;
    }
  } catch (e) {}
  if (doc.selection.length) {
    for (var i = 0; i < doc.selection.length; i++) {
      if (doc.selection[i]) list.push(doc.selection[i]);
    }
  }
  return list;
}

function wlBlendToStr(bm) {
  try {
    if (bm === BlendModes.MULTIPLY) return "MULTIPLY";
    if (bm === BlendModes.SCREEN) return "SCREEN";
    if (bm === BlendModes.OVERLAY) return "OVERLAY";
    if (bm === BlendModes.DARKEN) return "DARKEN";
    if (bm === BlendModes.LIGHTEN) return "LIGHTEN";
    if (bm === BlendModes.COLORDODGE) return "COLOR_DODGE";
    if (bm === BlendModes.COLORBURN) return "COLOR_BURN";
    if (bm === BlendModes.HARDLIGHT) return "HARD_LIGHT";
    if (bm === BlendModes.SOFTLIGHT) return "SOFT_LIGHT";
    if (bm === BlendModes.DIFFERENCE) return "DIFFERENCE";
    if (bm === BlendModes.EXCLUSION) return "EXCLUSION";
    if (bm === BlendModes.HUE) return "HUE";
    if (bm === BlendModes.SATURATION) return "SATURATION";
    if (bm === BlendModes.COLORBLEND) return "COLOR";
    if (bm === BlendModes.LUMINOSITY) return "LUMINOSITY";
  } catch (e) {}
  return "NORMAL";
}

function wlExtractPath(pi, artLeft, artTop) {
  var pts = pi.pathPoints;
  var verts = [], inT = [], outT = [];
  for (var i = 0; i < pts.length; i++) {
    var pt = pts[i];
    var ax = pt.anchor[0] - artLeft;
    var ay = artTop - pt.anchor[1];
    verts.push([ax, ay]);
    inT.push([pt.leftDirection[0] - pt.anchor[0], -(pt.leftDirection[1] - pt.anchor[1])]);
    outT.push([pt.rightDirection[0] - pt.anchor[0], -(pt.rightDirection[1] - pt.anchor[1])]);
  }
  return { vertices: verts, inTangents: inT, outTangents: outT, closed: Boolean(pi.closed) };
}

function wlExtractStroke(pi) {
  if (!pi.stroked || pi.strokeWidth <= 0) return { enabled: false };
  var col = wlColorToRGB01(pi.strokeColor);
  if (!col) return { enabled: false };
  var cap = 1;
  if (pi.strokeCap === StrokeCap.ROUNDENDCAP) cap = 2;
  else if (pi.strokeCap === StrokeCap.PROJECTINGENDCAP) cap = 3;
  var join = 1;
  if (pi.strokeJoin === StrokeJoin.ROUNDENDJOIN) join = 2;
  else if (pi.strokeJoin === StrokeJoin.BEVELENDJOIN) join = 3;
  var dashes = [];
  try {
    if (pi.strokeDashes && pi.strokeDashes.length > 0) {
      for (var d = 0; d < pi.strokeDashes.length; d++) dashes.push(pi.strokeDashes[d]);
    }
  } catch (e) {}
  return { enabled: true, color: col, width: pi.strokeWidth, cap: cap, join: join, dashes: dashes };
}

function wlFindCompoundFillRef(compItem) {
  if (!compItem || !compItem.pathItems || compItem.pathItems.length === 0) return null;
  var firstFilled = null;
  for (var i = 0; i < compItem.pathItems.length; i++) {
    var p = compItem.pathItems[i];
    try {
      if (p.filled && p.fillColor) {
        if (p.fillColor.typename === "GradientColor") return p;
        if (!firstFilled && p.fillColor.typename !== "NoColor") firstFilled = p;
      }
    } catch (e) {}
  }
  return firstFilled || compItem.pathItems[0];
}

function wlFindCompoundStrokeRef(compItem) {
  if (!compItem || !compItem.pathItems || compItem.pathItems.length === 0) return null;
  for (var i = 0; i < compItem.pathItems.length; i++) {
    var p = compItem.pathItems[i];
    try {
      if (p.stroked && p.strokeWidth > 0 && p.strokeColor && p.strokeColor.typename !== "NoColor") return p;
    } catch (e) {}
  }
  return compItem.pathItems[0];
}

function wlExtractGradient(pi, artLeft, artTop, boundsOverride) {
  if (!pi) return null;
  var isFilled = false;
  try { isFilled = Boolean(pi.filled); } catch (e) {}
  if (!isFilled) return null;

  var gc = null;
  try { gc = pi.fillColor; } catch (e) {}
  if (!gc) return null;

  var tn = "";
  try { tn = String(gc.typename || ""); } catch (e) {}
  if (tn !== "GradientColor") return null;

  var gradObj = null;
  try { gradObj = gc.gradient; } catch (e) {}
  if (!gradObj) return null;

  var stops = null;
  try { stops = gradObj.gradientStops; } catch (e) {}
  if (!stops || stops.length < 2) return null;

  var firstStop = stops[0];
  var lastStop = stops[stops.length - 1];
  var minRp = 101;
  var maxRp = -1;
  for (var si = 0; si < stops.length; si++) {
    var rpVal = null;
    try { rpVal = stops[si].rampPoint; } catch (e) {}
    if (typeof rpVal === "number" && isFinite(rpVal)) {
      if (rpVal < minRp) { minRp = rpVal; firstStop = stops[si]; }
      if (rpVal > maxRp) { maxRp = rpVal; lastStop = stops[si]; }
    }
  }

  var c1 = null;
  var c2 = null;
  var op1 = 1;
  var op2 = 1;
  try { c1 = wlColorToRGB01(firstStop.color); } catch (e) {}
  try { c2 = wlColorToRGB01(lastStop.color); } catch (e) {}
  try {
    if (typeof firstStop.opacity === "number" && isFinite(firstStop.opacity)) op1 = wlClamp01(firstStop.opacity / 100);
  } catch (e) {}
  try {
    if (typeof lastStop.opacity === "number" && isFinite(lastStop.opacity)) op2 = wlClamp01(lastStop.opacity / 100);
  } catch (e) {}
  if (!c1) c1 = [1, 1, 1];
  if (!c2) c2 = [0, 0, 0];

  var isRadial = false;
  try {
    isRadial = (gradObj.type === GradientType.RADIAL) || (String(gradObj.type).indexOf("RADIAL") >= 0);
  } catch (e) {}

  var gb = boundsOverride;
  if (!gb) { try { gb = pi.geometricBounds; } catch (e) {} }
  if (!gb || gb.length < 4) gb = [artLeft, artTop, artLeft + 100, artTop - 100];
  var bx1 = gb[0], by1 = gb[1], bx2 = gb[2], by2 = gb[3];
  var bcx = (bx1 + bx2) / 2;
  var bcy = (by1 + by2) / 2;
  var bw = Math.abs(bx2 - bx1);
  var bh = Math.abs(by1 - by2);

  var ox = null, oy = null;
  try {
    if (gc.origin && gc.origin.length >= 2 && isFinite(gc.origin[0]) && isFinite(gc.origin[1])) {
      ox = gc.origin[0];
      oy = gc.origin[1];
    }
  } catch (e) {}

  var angleDeg = 0;
  try {
    if (typeof gc.angle === "number" && isFinite(gc.angle)) angleDeg = gc.angle;
  } catch (e) {}

  var len = 0;
  try {
    if (typeof gc.length === "number" && isFinite(gc.length) && gc.length > 0.001) len = gc.length;
  } catch (e) {}

  var rad = angleDeg * Math.PI / 180;
  var vx, vy;
  if (len > 0.001) {
    vx = Math.cos(rad) * len;
    vy = Math.sin(rad) * len;
  } else {
    var fallbackLen = Math.max(1, Math.abs(bw * Math.cos(rad)) + Math.abs(bh * Math.sin(rad)));
    vx = Math.cos(rad) * fallbackLen;
    vy = Math.sin(rad) * fallbackLen;
  }

  try {
    if (gc.matrix) {
      var m = gc.matrix;
      if (typeof m.mValueA === "number" && typeof m.mValueB === "number" &&
          typeof m.mValueC === "number" && typeof m.mValueD === "number" &&
          isFinite(m.mValueA) && isFinite(m.mValueB) && isFinite(m.mValueC) && isFinite(m.mValueD)) {
        var det = (m.mValueA * m.mValueD) - (m.mValueB * m.mValueC);
        if (Math.abs(det) > 1e-6) {
          var tvx = m.mValueA * vx + m.mValueC * vy;
          var tvy = m.mValueB * vx + m.mValueD * vy;
          if (isFinite(tvx) && isFinite(tvy) && (Math.abs(tvx) + Math.abs(tvy)) > 0.001) {
            vx = tvx;
            vy = tvy;
          }
        }
      }
    }
  } catch (e) {}

  var t0 = 0;
  var t1 = 1;
  if (!isRadial && minRp >= 0 && minRp <= 100) t0 = minRp / 100;
  if (maxRp >= 0 && maxRp <= 100) t1 = maxRp / 100;
  if (t1 <= t0 + 0.001) { t0 = 0; t1 = 1; }

  var sx, sy, ex, ey;
  if (ox !== null && oy !== null && len > 0.001) {
    sx = ox + vx * t0;
    sy = oy + vy * t0;
    ex = ox + vx * t1;
    ey = oy + vy * t1;
  } else if (isRadial) {
    sx = bcx;
    sy = bcy;
    ex = bcx + (vx * 0.5) * t1;
    ey = bcy + (vy * 0.5) * t1;
  } else {
    var startX = bcx - vx * 0.5;
    var startY = bcy - vy * 0.5;
    sx = startX + vx * t0;
    sy = startY + vy * t0;
    ex = startX + vx * t1;
    ey = startY + vy * t1;
  }

  return {
    enabled: true,
    type: isRadial ? "radial" : "linear",
    startPoint: [sx - artLeft, artTop - sy],
    endPoint: [ex - artLeft, artTop - ey],
    startColor: [c1[0], c1[1], c1[2], 1],
    endColor: [c2[0], c2[1], c2[2], 1],
    startOpacity: op1,
    endOpacity: op2,
    hasAlpha: (op1 < 0.995 || op2 < 0.995)
  };
}

function wlGetEffectiveBounds(item) {
  try {
    if (item.typename === "GroupItem" && item.clipped) {
      for (var i = 0; i < item.pageItems.length; i++) {
        var child = item.pageItems[i];
        if (wlIsClippingItem(child)) return child.geometricBounds;
      }
    }
  } catch (e) {}
  try { return item.visibleBounds; } catch (e2) {}
  return item.geometricBounds;
}

function wlDuplicateSafe(item, targetLayer) {
  var placements = [ElementPlacement.PLACEATBEGINNING, ElementPlacement.PLACEATEND, ElementPlacement.INSIDE];
  for (var p = 0; p < placements.length; p++) {
    try {
      return item.duplicate(targetLayer, placements[p]);
    } catch (e) {}
  }
  return null;
}

function wlExportItemsToPng(itemsArr, assetDir, scaleFactor, baseName, includeHidden, seqSuffix) {
  var folderObj = wlEnsureDir(assetDir);
  var snapshot = [];
  for (var k = 0; k < itemsArr.length; k++) {
    if (itemsArr[k] && (includeHidden || !itemsArr[k].hidden)) snapshot.push(itemsArr[k]);
  }
  if (snapshot.length === 0) throw new Error("No visible items selected.");

  var minL = 1e9, maxT = -1e9, maxR = -1e9, minB = 1e9;
  for (var i = 0; i < snapshot.length; i++) {
    var b = wlGetEffectiveBounds(snapshot[i]);
    if (b[0] < minL) minL = b[0];
    if (b[1] > maxT) maxT = b[1];
    if (b[2] > maxR) maxR = b[2];
    if (b[3] < minB) minB = b[3];
  }
  var rMinL = Math.floor(minL);
  var rMaxT = Math.ceil(maxT);
  var rMaxR = Math.ceil(maxR);
  var rMinB = Math.floor(minB);
  var w = Math.max(1, Math.min(16383, rMaxR - rMinL));
  var h = Math.max(1, Math.min(16383, rMaxT - rMinB));
  var srcDoc = app.activeDocument;
  var prevUI = app.userInteractionLevel;
  var tmpDoc = null;

  var safeName = String(baseName || "WingLord_Img").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 32) || "WingLord_Img";
  var suffix = seqSuffix ? ("_" + String(seqSuffix)) : "";
  var outFile = new File(folderObj.fsName + "/" + safeName + suffix + "_" + (new Date().getTime()) + ".png");

  try {
    app.userInteractionLevel = UserInteractionLevel.DONTDISPLAYALERTS;
    tmpDoc = app.documents.add(DocumentColorSpace.RGB, w, h);
    var targetLayer = tmpDoc.layers[0];
    var duplicatedCount = 0;

    for (var j = snapshot.length - 1; j >= 0; j--) {
      var dup = wlDuplicateSafe(snapshot[j], targetLayer);
      if (dup) {
        try {
          dup.locked = false;
          if (includeHidden) dup.hidden = false;
        } catch (ue) {}
        duplicatedCount++;
      }
    }

    if (duplicatedCount === 0) {
      app.activeDocument = srcDoc;
      try { srcDoc.selection = snapshot; } catch (se) {}
      app.copy();
      app.activeDocument = tmpDoc;
      try { app.executeMenuCommand("pasteInPlace"); } catch (pe) { app.paste(); }
    }

    if (tmpDoc.layers[0].pageItems.length === 0) {
      throw new Error("Could not copy selection to temporary PNG canvas.");
    }

    var tMinL = 1e9, tMaxT = -1e9, tMaxR = -1e9, tMinB = 1e9;
    for (var m = 0; m < tmpDoc.layers[0].pageItems.length; m++) {
      var tb = wlGetEffectiveBounds(tmpDoc.layers[0].pageItems[m]);
      if (tb[0] < tMinL) tMinL = tb[0];
      if (tb[1] > tMaxT) tMaxT = tb[1];
      if (tb[2] > tMaxR) tMaxR = tb[2];
      if (tb[3] < tMinB) tMinB = tb[3];
    }
    var baseAb = tmpDoc.artboards[0].artboardRect;
    var shiftX = baseAb[0] - Math.floor(tMinL);
    var shiftY = baseAb[1] - Math.ceil(tMaxT);
    for (var tIdx = 0; tIdx < tmpDoc.layers[0].pageItems.length; tIdx++) {
      try { tmpDoc.layers[0].pageItems[tIdx].translate(shiftX, shiftY); } catch (te) {}
    }
    var tw = Math.max(1, Math.min(16383, Math.ceil(tMaxR) - Math.floor(tMinL)));
    var th = Math.max(1, Math.min(16383, Math.ceil(tMaxT) - Math.floor(tMinB)));
    tmpDoc.artboards[0].artboardRect = [baseAb[0], baseAb[1], baseAb[0] + tw, baseAb[1] - th];

    var exported = false;
    try {
      var opts = new ExportOptionsPNG24();
      opts.transparency = true;
      opts.antiAliasing = true;
      opts.artBoardClipping = true;
      opts.matte = false;
      opts.horizontalScale = (scaleFactor || 1) * 100;
      opts.verticalScale = (scaleFactor || 1) * 100;
      tmpDoc.exportFile(outFile, ExportType.PNG24, opts);
      exported = outFile.exists;
    } catch (pngErr) {
      exported = false;
    }

    if (!exported) {
      var capOpts = new ImageCaptureOptions();
      capOpts.transparency = true;
      capOpts.antiAliasing = true;
      capOpts.matte = false;
      capOpts.resolution = 72 * (scaleFactor || 1);
      tmpDoc.imageCapture(outFile, tmpDoc.artboards[0].artboardRect, capOpts);
    }

    if (!outFile.exists) {
      throw new Error("PNG file was not created at: " + outFile.fsName);
    }
  } finally {
    if (tmpDoc) { try { tmpDoc.close(SaveOptions.DONOTSAVECHANGES); } catch (ce) {} }
    try { app.activeDocument = srcDoc; } catch (ae) {}
    try { app.userInteractionLevel = prevUI; } catch (ue) {}
  }

  return { filePath: outFile.fsName, bounds: [rMinL, rMaxT, rMaxR, rMinB], width: w, height: h };
}

function winglordExportSelection(optsJson) {
  try {
    if (app.documents.length === 0) return wlStringify({ ok: false, error: "Open an Illustrator document first." });
    var doc = app.activeDocument;
    var selList = wlGetSelectionArray(doc);
    if (selList.length === 0) return wlStringify({ ok: false, error: "Select artwork on the artboard first." });

    var opts = wlParse(optsJson);
    var includeHidden = Boolean(opts.hidden);
    var outlineText = Boolean(opts.outlineText);
    var assetDir = opts.assetDir || (Folder.myDocuments.fsName + "/WingLord");
    var abRect = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
    var artLeft = abRect[0], artTop = abRect[1];

    var itemsOut = [];
    var mattesOut = {};
    var matteCounter = 0;

    function walkItem(item, clipGroupId, inheritedOpacity, inheritedBlend) {
      if (!item) return;
      if (!includeHidden && item.hidden) return;
      var tn = item.typename;
      var itemOp = (typeof item.opacity === "number" && isFinite(item.opacity)) ? item.opacity : 100;
      var effOpacity = (inheritedOpacity * itemOp) / 100;
      var ownBlend = wlBlendToStr(item.blendingMode);
      var effBlend = (ownBlend !== "NORMAL") ? ownBlend : inheritedBlend;

      if (tn === "GroupItem") {
        var groupClipId = clipGroupId;
        if (item.clipped) {
          var clipPath = null;
          for (var c = 0; c < item.pageItems.length; c++) {
            if (wlIsClippingItem(item.pageItems[c])) { clipPath = item.pageItems[c]; break; }
          }
          if (clipPath) {
            matteCounter++;
            groupClipId = "m_" + matteCounter;
            var mPaths = [];
            if (clipPath.typename === "PathItem") mPaths.push(wlExtractPath(clipPath, artLeft, artTop));
            else if (clipPath.typename === "CompoundPathItem") {
              for (var mp = 0; mp < clipPath.pathItems.length; mp++) mPaths.push(wlExtractPath(clipPath.pathItems[mp], artLeft, artTop));
            }
            mattesOut[groupClipId] = { name: item.name || "Clip", paths: mPaths };
          }
        }
        for (var g = item.pageItems.length - 1; g >= 0; g--) {
          var ch = item.pageItems[g];
          if (item.clipped && wlIsClippingItem(ch)) continue;
          walkItem(ch, groupClipId, effOpacity, effBlend);
        }
        return;
      }

      if (tn === "PathItem") {
        if (item.guides || item.clipping) return;
        var fillCol = item.filled ? wlColorToRGB01(item.fillColor) : null;
        var grad = wlExtractGradient(item, artLeft, artTop);
        itemsOut.push({
          type: "shape",
          name: item.name || "Path",
          paths: [wlExtractPath(item, artLeft, artTop)],
          fill: { enabled: Boolean(fillCol || grad), color: fillCol || [1, 1, 1] },
          stroke: wlExtractStroke(item),
          gradient: grad,
          opacity: effOpacity,
          blendMode: effBlend,
          layerColor: wlExtractLayerColor(item),
          clipGroupId: clipGroupId
        });
      } else if (tn === "CompoundPathItem") {
        if (item.pathItems.length === 0) return;
        var fillRef = wlFindCompoundFillRef(item);
        var strokeRef = wlFindCompoundStrokeRef(item);
        var cPaths = [];
        for (var cp = 0; cp < item.pathItems.length; cp++) cPaths.push(wlExtractPath(item.pathItems[cp], artLeft, artTop));
        var cFill = (fillRef && fillRef.filled) ? wlColorToRGB01(fillRef.fillColor) : null;
        var cBounds = null;
        try { cBounds = item.geometricBounds; } catch (cbErr) {}
        var cGrad = wlExtractGradient(fillRef, artLeft, artTop, cBounds);
        itemsOut.push({
          type: "shape",
          name: item.name || "Compound",
          paths: cPaths,
          fill: { enabled: Boolean(cFill || cGrad), color: cFill || [1, 1, 1] },
          stroke: strokeRef ? wlExtractStroke(strokeRef) : { enabled: false },
          gradient: cGrad,
          opacity: effOpacity,
          blendMode: effBlend,
          layerColor: wlExtractLayerColor(item),
          clipGroupId: clipGroupId
        });
      } else if (tn === "TextFrame") {
        var rawText = "";
        try { rawText = String(item.contents || ""); } catch (e) {}
        if (!rawText) return;

        if (outlineText) {
          var tmpLayer = null;
          var tmpDup = null;
          var outlinedGrp = null;
          var origLayerColor = wlExtractLayerColor(item);
          var baseTextName = item.name || rawText.replace(/[\r\n]+/g, " ").slice(0, 28) || "Outlined Text";
          try {
            tmpLayer = doc.layers.add();
            tmpLayer.name = "__WL_TMP_OUTLINE__";
            tmpDup = wlDuplicateSafe(item, tmpLayer);
            if (!tmpDup) {
              try { tmpDup = item.duplicate(item, ElementPlacement.PLACEAFTER); } catch (dErr) {}
            }
            if (tmpDup && typeof tmpDup.createOutline === "function") {
              outlinedGrp = tmpDup.createOutline();
              tmpDup = null;
            }
            if (outlinedGrp) {
              var glyphIdx = 0;
              var walkOutlined = function (node) {
                if (!node) return;
                var ntn = node.typename;
                if (ntn === "GroupItem") {
                  for (var gi = node.pageItems.length - 1; gi >= 0; gi--) {
                    walkOutlined(node.pageItems[gi]);
                  }
                  return;
                }
                if (ntn === "PathItem") {
                  if (node.guides || node.clipping) return;
                  glyphIdx++;
                  var gFillCol = node.filled ? wlColorToRGB01(node.fillColor) : null;
                  var gGrad = wlExtractGradient(node, artLeft, artTop);
                  itemsOut.push({
                    type: "shape",
                    name: baseTextName + " [" + glyphIdx + "]",
                    paths: [wlExtractPath(node, artLeft, artTop)],
                    fill: { enabled: Boolean(gFillCol || gGrad), color: gFillCol || [1, 1, 1] },
                    stroke: wlExtractStroke(node),
                    gradient: gGrad,
                    opacity: effOpacity,
                    blendMode: effBlend,
                    layerColor: origLayerColor,
                    clipGroupId: clipGroupId
                  });
                } else if (ntn === "CompoundPathItem") {
                  if (node.pathItems.length === 0) return;
                  glyphIdx++;
                  var gFillRef = wlFindCompoundFillRef(node);
                  var gStrokeRef = wlFindCompoundStrokeRef(node);
                  var gPaths = [];
                  for (var gp = 0; gp < node.pathItems.length; gp++) {
                    gPaths.push(wlExtractPath(node.pathItems[gp], artLeft, artTop));
                  }
                  var gCFill = (gFillRef && gFillRef.filled) ? wlColorToRGB01(gFillRef.fillColor) : null;
                  var gCBounds = null;
                  try { gCBounds = node.geometricBounds; } catch (gbErr) {}
                  var gCGrad = wlExtractGradient(gFillRef, artLeft, artTop, gCBounds);
                  itemsOut.push({
                    type: "shape",
                    name: baseTextName + " [" + glyphIdx + "]",
                    paths: gPaths,
                    fill: { enabled: Boolean(gCFill || gCGrad), color: gCFill || [1, 1, 1] },
                    stroke: gStrokeRef ? wlExtractStroke(gStrokeRef) : { enabled: false },
                    gradient: gCGrad,
                    opacity: effOpacity,
                    blendMode: effBlend,
                    layerColor: origLayerColor,
                    clipGroupId: clipGroupId
                  });
                }
              };
              walkOutlined(outlinedGrp);
            }
          } finally {
            try { if (outlinedGrp) outlinedGrp.remove(); } catch (r1) {}
            try { if (tmpDup) tmpDup.remove(); } catch (r2) {}
            try { if (tmpLayer) tmpLayer.remove(); } catch (r3) {}
          }
          return;
        }
        var normText = rawText.replace(/\r\n/g, "\r").replace(/[\u0003\n]/g, "\r");
        var tMat = wlExtractItemMatrix(item);
        var ca = null;
        var firstCa = null;
        try { ca = item.textRange.characterAttributes; } catch (e) {}
        try {
          if (item.characters && item.characters.length > 0) {
            firstCa = item.characters[0].characterAttributes;
            for (var ci = 0; ci < item.characters.length; ci++) {
              var chTxt = String(item.characters[ci].contents || "");
              if (chTxt && chTxt !== " " && chTxt !== "\r" && chTxt !== "\n" && chTxt !== "\t") {
                firstCa = item.characters[ci].characterAttributes;
                break;
              }
            }
          }
        } catch (e) {}

        var baseStyle = wlExtractCharStyle(ca, firstCa);

        var pa = null;
        try { pa = item.textRange.paragraphAttributes; } catch (e) {}
        var firstPa = null;
        try { if (item.paragraphs && item.paragraphs.length > 0) firstPa = item.paragraphs[0].paragraphAttributes; } catch (e) {}

        var just = "LEFT";
        var pj = wlReadAttr(pa, firstPa, "justification");
        try {
          if (pj === Justification.CENTER) just = "CENTER";
          else if (pj === Justification.RIGHT) just = "RIGHT";
          else if (pj === Justification.FULLJUSTIFYLASTLINELEFT) just = "FULL_LEFT";
          else if (pj === Justification.FULLJUSTIFYLASTLINECENTER) just = "FULL_CENTER";
          else if (pj === Justification.FULLJUSTIFYLASTLINERIGHT) just = "FULL_RIGHT";
          else if (pj === Justification.FULLJUSTIFY) just = "FULL";
        } catch (e) {}

        if (baseStyle.autoLeading) {
          var ala = wlReadAttr(pa, firstPa, "autoLeadingAmount");
          if (typeof ala === "number" && isFinite(ala) && ala > 0 && Math.abs(ala - 120) > 0.5) {
            baseStyle.autoLeading = false;
            baseStyle.leading = baseStyle.fontSize * (ala / 100);
          }
        }

        var hyVal = wlReadAttr(pa, firstPa, "hyphenation");
        var autoHyphenateVal = (typeof hyVal === "boolean") ? hyVal : false;
        var spBefore = wlReadAttr(pa, firstPa, "spaceBefore");
        var spaceBeforeVal = (typeof spBefore === "number" && isFinite(spBefore)) ? spBefore : 0;
        var spAfter = wlReadAttr(pa, firstPa, "spaceAfter");
        var spaceAfterVal = (typeof spAfter === "number" && isFinite(spAfter)) ? spAfter : 0;
        var liVal = wlReadAttr(pa, firstPa, "leftIndent");
        var leftIndentVal = (typeof liVal === "number" && isFinite(liVal)) ? liVal : 0;
        var riVal = wlReadAttr(pa, firstPa, "rightIndent");
        var rightIndentVal = (typeof riVal === "number" && isFinite(riVal)) ? riVal : 0;
        var fliVal = wlReadAttr(pa, firstPa, "firstLineIndent");
        var firstLineIndentVal = (typeof fliVal === "number" && isFinite(fliVal)) ? fliVal : 0;

        var runsOut = null;
        try {
          if (item.characters && item.characters.length > 1 && item.characters.length <= 1000) {
            var tmpRuns = [];
            var prevSig = "";
            var curRun = null;
            var outIdx = 0;
            var prevWasCR = false;
            for (var rci = 0; rci < item.characters.length; rci++) {
              var chStr = "";
              try { chStr = String(item.characters[rci].contents || ""); } catch (chErr) {}
              if (chStr === "\n" && prevWasCR) {
                prevWasCR = false;
                continue;
              }
              prevWasCR = (chStr === "\r");
              var cStyle = wlExtractCharStyle(item.characters[rci].characterAttributes, firstCa);
              var sig = wlStyleSig(cStyle);
              if (curRun && sig === prevSig) {
                curRun.end = outIdx + 1;
              } else {
                cStyle.start = outIdx;
                cStyle.end = outIdx + 1;
                tmpRuns.push(cStyle);
                curRun = cStyle;
                prevSig = sig;
              }
              outIdx++;
            }
            if (tmpRuns.length > 1) runsOut = tmpRuns;
          }
        } catch (runErr) {}

        var isBoxText = false;
        var boxSize = null;
        var gb = item.geometricBounds;
        try {
          if (item.kind === TextType.AREATEXT) {
            isBoxText = true;
            var bw = (item.textPath && item.textPath.width > 0) ? item.textPath.width : Math.abs(gb[2] - gb[0]);
            var bh = (item.textPath && item.textPath.height > 0) ? item.textPath.height : Math.abs(gb[1] - gb[3]);
            boxSize = [bw, bh];
          }
        } catch (e) {}

        var tx = ((gb[0] + gb[2]) / 2) - artLeft;
        var ty = artTop - ((gb[1] + gb[3]) / 2);
        var safeLabel = (item.name || normText.replace(/[\r\n\u0003]+/g, " ").slice(0, 24) || "Text");
        itemsOut.push({
          type: "text",
          name: safeLabel,
          text: normText,
          isBoxText: isBoxText,
          boxSize: boxSize,
          font: baseStyle.font,
          fontSize: baseStyle.fontSize,
          tracking: baseStyle.tracking,
          autoLeading: baseStyle.autoLeading,
          leading: baseStyle.leading,
          baselineShift: baseStyle.baselineShift,
          hScale: baseStyle.hScale,
          vScale: baseStyle.vScale,
          charRotation: baseStyle.charRotation,
          tsume: baseStyle.tsume,
          ligature: baseStyle.ligature,
          noBreak: baseStyle.noBreak,
          capsMode: baseStyle.capsMode,
          allCaps: baseStyle.allCaps,
          smallCaps: baseStyle.smallCaps,
          baselinePos: baseStyle.baselinePos,
          autoKern: baseStyle.autoKern,
          autoHyphenate: autoHyphenateVal,
          spaceBefore: spaceBeforeVal,
          spaceAfter: spaceAfterVal,
          leftIndent: leftIndentVal,
          rightIndent: rightIndentVal,
          firstLineIndent: firstLineIndentVal,
          applyFill: baseStyle.applyFill,
          fillColor: baseStyle.fillColor,
          applyStroke: baseStyle.applyStroke,
          strokeColor: baseStyle.strokeColor,
          strokeWidth: baseStyle.strokeWidth,
          runs: runsOut,
          justification: just,
          position: [tx, ty],
          rotation: tMat.valid ? tMat.rotation : 0,
          opacity: effOpacity,
          blendMode: effBlend,
          layerColor: wlExtractLayerColor(item),
          clipGroupId: clipGroupId
        });
      } else if (tn === "PlacedItem") {
        var pBounds = item.geometricBounds;
        var pw = Math.abs(pBounds[2] - pBounds[0]);
        var ph = Math.abs(pBounds[1] - pBounds[3]);
        var px = ((pBounds[0] + pBounds[2]) / 2) - artLeft;
        var py = artTop - ((pBounds[1] + pBounds[3]) / 2);
        var pMat = wlExtractItemMatrix(item);
        if (item.file && item.file.exists) {
          itemsOut.push({
            type: "image",
            name: item.name || item.file.name,
            filePath: item.file.fsName,
            position: [px, py], width: pw, height: ph,
            rotation: pMat.valid ? pMat.rotation : 0,
            flipped: pMat.valid ? pMat.flipped : false,
            matrixScale: pMat.valid ? [pMat.scaleX * 100, (pMat.flipped ? -pMat.scaleY : pMat.scaleY) * 100] : null,
            opacity: effOpacity,
            blendMode: effBlend,
            layerColor: wlExtractLayerColor(item),
            clipGroupId: clipGroupId
          });
        }
      } else if (tn === "RasterItem") {
        var exp = wlExportItemsToPng([item], assetDir, opts.scale || 1, item.name || "Embedded", includeHidden, "");
        var rx = ((exp.bounds[0] + exp.bounds[2]) / 2) - artLeft;
        var ry = artTop - ((exp.bounds[1] + exp.bounds[3]) / 2);
        itemsOut.push({
          type: "image",
          name: item.name || "Embedded Image",
          filePath: exp.filePath,
          position: [rx, ry], width: exp.width, height: exp.height,
          exportScale: opts.scale || 1,
          opacity: effOpacity,
          blendMode: effBlend,
          layerColor: wlExtractLayerColor(item),
          clipGroupId: clipGroupId
        });
      }
    }

    for (var s = selList.length - 1; s >= 0; s--) {
      walkItem(selList[s], null, 100, "NORMAL");
    }

    if (outlineText) {
      try { doc.selection = selList; } catch (reSelErr) {}
    }

    if (itemsOut.length === 0) return wlStringify({ ok: false, error: "No valid transferable artwork selected." });
    var outF = new File(opts.outFile);
    outF.encoding = "UTF-8";
    outF.open("w");
    outF.write(wlStringify({ mode: "vector", docName: doc.name, options: opts, items: itemsOut, mattes: mattesOut }));
    outF.close();
    return wlStringify({ ok: true, count: itemsOut.length });
  } catch (e) {
    return wlStringify({ ok: false, error: "AI Export Error: " + e.toString() + " (line " + (e.line || "?") + ")" });
  }
}

function winglordExportAsImage(optsJson) {
  try {
    if (app.documents.length === 0) return wlStringify({ ok: false, error: "Open an Illustrator document first." });
    var doc = app.activeDocument;
    var selList = wlGetSelectionArray(doc);
    if (selList.length === 0) return wlStringify({ ok: false, error: "Select artwork on the artboard first." });

    var opts = wlParse(optsJson);
    var scaleFactor = opts.scale || 1;
    var includeHidden = Boolean(opts.hidden);
    var wantSplitPng = Boolean(opts.splitPng && selList.length > 1);
    var assetDir = opts.assetDir || (Folder.myDocuments.fsName + "/WingLord");
    var abRect = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
    var artLeft = abRect[0], artTop = abRect[1];
    var docBase = doc.name.replace(/\.[^.]+$/, "");
    var itemsOut = [];

    if (wantSplitPng) {
      var seq = 0;
      for (var s = selList.length - 1; s >= 0; s--) {
        var cur = selList[s];
        if (!cur) continue;
        if (!includeHidden && cur.hidden) continue;
        seq++;
        var itemLabel = (cur.name && cur.name.length > 0) ? cur.name : (docBase + "_Img_" + seq);
        var expSingle = wlExportItemsToPng([cur], assetDir, scaleFactor, itemLabel, includeHidden, seq);
        var sx = ((expSingle.bounds[0] + expSingle.bounds[2]) / 2) - artLeft;
        var sy = artTop - ((expSingle.bounds[1] + expSingle.bounds[3]) / 2);
        itemsOut.push({
          type: "image",
          name: itemLabel,
          filePath: expSingle.filePath,
          position: [sx, sy],
          width: expSingle.width,
          height: expSingle.height,
          exportScale: scaleFactor,
          opacity: (typeof cur.opacity === "number") ? cur.opacity : 100,
          blendMode: wlBlendToStr(cur.blendingMode),
          layerColor: wlExtractLayerColor(cur)
        });
      }
      if (itemsOut.length === 0) return wlStringify({ ok: false, error: "No visible items selected for Split PNG." });
    } else {
      var visibleSel = [];
      for (var vi = 0; vi < selList.length; vi++) {
        if (selList[vi] && (includeHidden || !selList[vi].hidden)) visibleSel.push(selList[vi]);
      }
      if (visibleSel.length === 0) return wlStringify({ ok: false, error: "No visible items selected." });
      var baseName = (visibleSel.length === 1 && visibleSel[0].name) ? visibleSel[0].name : (docBase + "_Img");
      var exp = wlExportItemsToPng(visibleSel, assetDir, scaleFactor, baseName, includeHidden, "");
      var cx = ((exp.bounds[0] + exp.bounds[2]) / 2) - artLeft;
      var cy = artTop - ((exp.bounds[1] + exp.bounds[3]) / 2);
      itemsOut.push({
        type: "image",
        name: baseName,
        filePath: exp.filePath,
        position: [cx, cy],
        width: exp.width,
        height: exp.height,
        exportScale: scaleFactor,
        opacity: 100,
        blendMode: "NORMAL",
        layerColor: wlExtractLayerColor(selList[0])
      });
    }

    var outF = new File(opts.outFile);
    outF.encoding = "UTF-8";
    outF.open("w");
    outF.write(wlStringify({ mode: "image", splitPng: wantSplitPng, docName: doc.name, options: opts, items: itemsOut, mattes: {} }));
    outF.close();
    return wlStringify({ ok: true, count: itemsOut.length, filePath: itemsOut[0].filePath });
  } catch (e) {
    return wlStringify({ ok: false, error: "Push PNG Error: " + e.toString() + " (line " + (e.line || "?") + ")" });
  }
}

function winglordImportFromAE(filePath) {
  try {
    if (app.documents.length === 0) return wlStringify({ ok: false, error: "Open an Illustrator document first." });
    var f = new File(filePath);
    if (!f.exists) return wlStringify({ ok: false, error: "Pull payload file not found." });
    f.encoding = "UTF-8";
    f.open("r");
    var data = wlParse(f.read());
    f.close();

    var doc = app.activeDocument;
    var abRect = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
    var artLeft = abRect[0], artTop = abRect[1];
    var targetLayer = doc.activeLayer;
    if (!targetLayer || targetLayer.locked || !targetLayer.visible) {
      var unlockedLayer = null;
      for (var li = 0; li < doc.layers.length; li++) {
        if (!doc.layers[li].locked && doc.layers[li].visible) {
          unlockedLayer = doc.layers[li];
          break;
        }
      }
      if (!unlockedLayer) {
        unlockedLayer = doc.layers.add();
        unlockedLayer.name = "WingLord Pull";
      }
      targetLayer = unlockedLayer;
      try { doc.activeLayer = targetLayer; } catch (alErr) {}
    }

    function populateAiPath(pi, verts, inT, outT, closed) {
      for (var v = 0; v < verts.length; v++) {
        var pp = pi.pathPoints.add();
        var ax = artLeft + verts[v][0];
        var ay = artTop - verts[v][1];
        var inX = inT[v][0], inY = inT[v][1];
        var outX = outT[v][0], outY = outT[v][1];
        pp.anchor = [ax, ay];
        pp.pointType = wlIsSmoothVertex(inX, inY, outX, outY) ? PointType.SMOOTH : PointType.CORNER;
        pp.leftDirection = [ax + inX, ay - inY];
        pp.rightDirection = [ax + outX, ay - outY];
      }
      pi.closed = Boolean(closed);
    }

    function applyAiPaint(pi, fillColor, strokeColor, strokeWidth) {
      if (fillColor && fillColor.length >= 3) {
        var fc = new RGBColor();
        fc.red = wlClamp255(fillColor[0]);
        fc.green = wlClamp255(fillColor[1]);
        fc.blue = wlClamp255(fillColor[2]);
        pi.filled = true;
        pi.fillColor = fc;
      } else {
        pi.filled = false;
      }
      if (strokeColor && strokeColor.length >= 3 && strokeWidth > 0) {
        var sc = new RGBColor();
        sc.red = wlClamp255(strokeColor[0]);
        sc.green = wlClamp255(strokeColor[1]);
        sc.blue = wlClamp255(strokeColor[2]);
        pi.stroked = true;
        pi.strokeColor = sc;
        pi.strokeWidth = strokeWidth;
      } else {
        pi.stroked = false;
      }
    }

    var shapes = data.shapes || [];
    for (var i = 0; i < shapes.length; i++) {
      var s = shapes[i];
      var sName = s.name || data.layerName || "AE Shape";
      if (s.paths && s.paths.length > 1) {
        var cpi = targetLayer.compoundPathItems.add();
        cpi.name = sName;
        for (var pIdx = 0; pIdx < s.paths.length; pIdx++) {
          var sp = s.paths[pIdx];
          var subPi = cpi.pathItems.add();
          populateAiPath(subPi, sp.vertices, sp.inTangents, sp.outTangents, sp.closed);
          applyAiPaint(subPi, s.fillColor, s.strokeColor, s.strokeWidth);
        }
      } else {
        var pData = (s.paths && s.paths.length === 1) ? s.paths[0] : s;
        var pi = targetLayer.pathItems.add();
        pi.name = sName;
        populateAiPath(pi, pData.vertices, pData.inTangents, pData.outTangents, pData.closed);
        applyAiPaint(pi, s.fillColor, s.strokeColor, s.strokeWidth);
      }
    }
    return wlStringify({ ok: true, imported: shapes.length });
  } catch (e) {
    return wlStringify({ ok: false, error: e.toString() });
  }
}

function winglordMatchArtboard(compW, compH) {
  try {
    if (app.documents.length === 0) return wlStringify({ ok: false, error: "Open an Illustrator document first." });
    var doc = app.activeDocument;
    var idx = doc.artboards.getActiveArtboardIndex();
    var ab = doc.artboards[idx];
    var r = ab.artboardRect;
    var cx = (r[0] + r[2]) / 2;
    var cy = (r[1] + r[3]) / 2;
    ab.artboardRect = [cx - compW / 2, cy + compH / 2, cx + compW / 2, cy - compH / 2];
    return wlStringify({ ok: true });
  } catch (e) {
    return wlStringify({ ok: false, error: e.toString() });
  }
}

function winglordGetArtboardInfo() {
  try {
    if (app.documents.length === 0) return wlStringify({ ok: false, error: "Open an Illustrator document first." });
    var doc = app.activeDocument;
    var idx = doc.artboards.getActiveArtboardIndex();
    var ab = doc.artboards[idx];
    var r = ab.artboardRect;
    var w = Math.round(Math.abs(r[2] - r[0]));
    var h = Math.round(Math.abs(r[1] - r[3]));
    if (w < 4) w = 4;
    if (h < 4) h = 4;
    if (w > 30000) w = 30000;
    if (h > 30000) h = 30000;
    var abName = "";
    try { abName = String(ab.name || ""); } catch (ne) {}
    var docBase = String(doc.name || "WingLord_Comp").replace(/\.[^.]+$/, "");
    var compName = (abName && abName.indexOf("Artboard") !== 0) ? abName : (docBase + (idx > 0 ? ("_" + (idx + 1)) : ""));
    return wlStringify({ ok: true, name: compName, artboardName: abName, docName: docBase, width: w, height: h });
  } catch (e) {
    return wlStringify({ ok: false, error: e.toString() });
  }
}
