// WingLord v1.1.1 - After Effects ExtendScript Host (ES3)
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

var __wlLastCompId = null;

function wlGetActiveComp() {
  if (!app.project) return null;
  if (app.project.activeItem && app.project.activeItem instanceof CompItem) {
    __wlLastCompId = app.project.activeItem.id;
    return app.project.activeItem;
  }
  if (app.project.selection && app.project.selection.length > 0) {
    for (var s = 0; s < app.project.selection.length; s++) {
      if (app.project.selection[s] instanceof CompItem) {
        __wlLastCompId = app.project.selection[s].id;
        return app.project.selection[s];
      }
    }
  }
  if (__wlLastCompId !== null) {
    for (var k = 1; k <= app.project.numItems; k++) {
      var cached = app.project.item(k);
      if (cached instanceof CompItem && cached.id === __wlLastCompId) {
        return cached;
      }
    }
  }
  for (var i = 1; i <= app.project.numItems; i++) {
    var it = app.project.item(i);
    if (it instanceof CompItem) {
      __wlLastCompId = it.id;
      return it;
    }
  }
  return null;
}

function wlResolveAssetDir(customPath) {
  if (customPath && customPath.length > 0) {
    return wlEnsureDir(customPath).fsName;
  }
  if (app.project && app.project.file && app.project.file.parent) {
    return wlEnsureDir(app.project.file.parent.fsName + "/WingLord").fsName;
  }
  return wlEnsureDir(Folder.myDocuments.fsName + "/WingLord").fsName;
}

function winglordGetStatus(customPath) {
  try {
    var comp = wlGetActiveComp();
    var hasComp = Boolean(comp);
    var dir = wlResolveAssetDir(customPath);
    return wlStringify({
      ok: true,
      hasComp: hasComp,
      compName: hasComp ? comp.name : "",
      compWidth: hasComp ? comp.width : 0,
      compHeight: hasComp ? comp.height : 0,
      assetDir: dir,
      projectSaved: Boolean(app.project && app.project.file)
    });
  } catch (e) {
    return wlStringify({ ok: false, error: e.toString() });
  }
}

function winglordSelectFolder(startPath, promptText) {
  try {
    var base = (startPath && startPath.length > 0) ? new Folder(startPath) : null;
    var picked = (base && base.exists) ? base.selectDialog(promptText || "Select Assets Folder") : Folder.selectDialog(promptText || "Select Assets Folder");
    if (!picked) return wlStringify({ ok: true, cancelled: true, path: "" });
    return wlStringify({ ok: true, cancelled: false, path: picked.fsName });
  } catch (e) {
    return wlStringify({ ok: false, error: e.toString() });
  }
}

function wlApplyBlendMode(layer, modeName) {
  if (!modeName || modeName === "NORMAL") return;
  var map = {
    MULTIPLY: BlendingMode.MULTIPLY, SCREEN: BlendingMode.SCREEN, OVERLAY: BlendingMode.OVERLAY,
    DARKEN: BlendingMode.DARKEN, LIGHTEN: BlendingMode.LIGHTEN, COLOR_DODGE: BlendingMode.COLOR_DODGE,
    COLOR_BURN: BlendingMode.COLOR_BURN, HARD_LIGHT: BlendingMode.HARD_LIGHT, SOFT_LIGHT: BlendingMode.SOFT_LIGHT,
    DIFFERENCE: BlendingMode.DIFFERENCE, EXCLUSION: BlendingMode.EXCLUSION, HUE: BlendingMode.HUE,
    SATURATION: BlendingMode.SATURATION, COLOR: BlendingMode.COLOR, LUMINOSITY: BlendingMode.LUMINOSITY
  };
  if (map[modeName]) {
    try { layer.blendingMode = map[modeName]; } catch (e) {}
  }
}

function wlGetOrCreateAssetFolder() {
  for (var i = 1; i <= app.project.numItems; i++) {
    var it = app.project.item(i);
    if (it instanceof FolderItem && it.name === "WingLord") return it;
  }
  return app.project.items.addFolder("WingLord");
}

function wlImportFootage(filePath) {
  var targetFile = new File(filePath);
  if (!targetFile.exists) return null;
  for (var i = 1; i <= app.project.numItems; i++) {
    var it = app.project.item(i);
    if (it instanceof FootageItem && it.file && it.file.fsName === targetFile.fsName) {
      try { it.reload(); } catch (re) {}
      return it;
    }
  }
  var opts = new ImportOptions(targetFile);
  try { opts.sequence = false; } catch (se) {}
  try {
    if (opts.canImportAs(ImportAsType.FOOTAGE)) opts.importAs = ImportAsType.FOOTAGE;
  } catch (ie) {}
  var footage = app.project.importFile(opts);
  footage.parentFolder = wlGetOrCreateAssetFolder();
  return footage;
}

function wlAddPathsToGroup(groupContents, paths, offX, offY) {
  for (var p = 0; p < paths.length; p++) {
    var pd = paths[p];
    var pathProp = groupContents.addProperty("ADBE Vector Shape - Group");
    var sh = new Shape();
    var verts = [];
    for (var v = 0; v < pd.vertices.length; v++) {
      verts.push([pd.vertices[v][0] - offX, pd.vertices[v][1] - offY]);
    }
    sh.vertices = verts;
    sh.inTangents = pd.inTangents;
    sh.outTangents = pd.outTangents;
    sh.closed = Boolean(pd.closed);
    pathProp.property("ADBE Vector Shape").setValue(sh);
  }
  if (paths.length > 1) {
    try {
      var merge = groupContents.addProperty("ADBE Vector Filter - Merge");
      merge.property("ADBE Vector Merge Type").setValue(1);
    } catch (e) {}
  }
}

function wlPopulateShapeGroup(rootContents, item, offX, offY, useGroupOpacity) {
  var grp = rootContents.addProperty("ADBE Vector Group");
  grp.name = item.name || "Shape";
  var gc = grp.property("ADBE Vectors Group");
  wlAddPathsToGroup(gc, item.paths || [], offX, offY);

  if (item.stroke && item.stroke.enabled) {
    var st = gc.addProperty("ADBE Vector Graphic - Stroke");
    st.property("ADBE Vector Stroke Color").setValue(item.stroke.color || [1, 1, 1]);
    st.property("ADBE Vector Stroke Width").setValue(item.stroke.width || 1);
    if (item.stroke.cap) st.property("ADBE Vector Stroke Line Cap").setValue(item.stroke.cap);
    if (item.stroke.join) st.property("ADBE Vector Stroke Line Join").setValue(item.stroke.join);
    if (item.stroke.dashes && item.stroke.dashes.length > 0) {
      try {
        var dashes = st.property("ADBE Vector Stroke Dashes");
        var d1 = dashes.addProperty("ADBE Vector Stroke Dash 1");
        d1.setValue(item.stroke.dashes[0]);
        if (item.stroke.dashes.length > 1) {
          var g1 = dashes.addProperty("ADBE Vector Stroke Gap 1");
          g1.setValue(item.stroke.dashes[1]);
        }
      } catch (e) {}
    }
  }

  if (item.fill && item.fill.enabled) {
    var fl = gc.addProperty("ADBE Vector Graphic - Fill");
    fl.property("ADBE Vector Fill Color").setValue(item.fill.color || [1, 1, 1]);
  }

  if (useGroupOpacity && typeof item.opacity === "number") {
    try { grp.property("ADBE Vector Transform Group").property("ADBE Vector Group Opacity").setValue(item.opacity); } catch (e) {}
  }
}

function wlApplyGradientRamp(layer, grad) {
  if (!grad || !grad.enabled) return false;
  var fxParade = null;
  try { fxParade = layer.property("ADBE Effect Parade"); } catch (e0) {}
  if (!fxParade) { try { fxParade = layer.property("Effects"); } catch (e0b) {} }
  if (!fxParade) return false;

  var fx = null;
  try {
    if (typeof fxParade.canAddProperty !== "function" || fxParade.canAddProperty("ADBE Ramp")) {
      fx = fxParade.addProperty("ADBE Ramp");
    }
  } catch (e1) {}
  if (!fx) {
    try { fx = fxParade.addProperty("ADBE Ramp"); } catch (e2) {}
  }
  if (!fx) {
    try { fx = fxParade.addProperty("Gradient Ramp"); } catch (e3) {}
  }
  if (!fx) return false;

  if (grad.startPoint && grad.startPoint.length >= 2 && isFinite(grad.startPoint[0]) && isFinite(grad.startPoint[1])) {
    try { fx.property("ADBE Ramp-0001").setValue([grad.startPoint[0], grad.startPoint[1]]); } catch (p1) {}
  }
  if (grad.startColor && grad.startColor.length >= 3) {
    try { fx.property("ADBE Ramp-0002").setValue([grad.startColor[0], grad.startColor[1], grad.startColor[2], 1]); } catch (p2) {}
  }
  if (grad.endPoint && grad.endPoint.length >= 2 && isFinite(grad.endPoint[0]) && isFinite(grad.endPoint[1])) {
    try { fx.property("ADBE Ramp-0003").setValue([grad.endPoint[0], grad.endPoint[1]]); } catch (p3) {}
  }
  if (grad.endColor && grad.endColor.length >= 3) {
    try { fx.property("ADBE Ramp-0004").setValue([grad.endColor[0], grad.endColor[1], grad.endColor[2], 1]); } catch (p4) {}
  }
  try { fx.property("ADBE Ramp-0005").setValue(grad.type === "radial" ? 2 : 1); } catch (p5) {}
  return true;
}

function wlCenterLayerAnchor(layer, comp) {
  try {
    var rect = layer.sourceRectAtTime(comp.time, false);
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var tr = layer.property("ADBE Transform Group");
    var oldA = tr.property("ADBE Anchor Point").value;
    var oldP = tr.property("ADBE Position").value;
    tr.property("ADBE Anchor Point").setValue([cx, cy]);
    tr.property("ADBE Position").setValue([oldP[0] + (cx - oldA[0]), oldP[1] + (cy - oldA[1])]);
  } catch (e) {}
}

function wlApplyTrackMatte(layer, matteLayer) {
  if (!layer || !matteLayer) return;
  try {
    if (typeof layer.setTrackMatte === "function") {
      layer.setTrackMatte(matteLayer, TrackMatteType.ALPHA);
    }
  } catch (e) {}
}

function wlApplyCharStyle(target, st, isBaseDoc, cleanText) {
  if (!target || !st) return;
  if (st.font) { try { target.font = String(st.font); } catch (fe) {} }
  if (typeof st.fontSize === "number" && isFinite(st.fontSize) && st.fontSize > 0) {
    try { target.fontSize = st.fontSize; } catch (te1) {}
  }
  var wantFill = st.applyFill !== false;
  var wantStroke = Boolean(st.applyStroke && typeof st.strokeWidth === "number" && st.strokeWidth > 0);
  if (!wantFill && !wantStroke) wantFill = true;
  try {
    if (wantFill) {
      target.applyFill = true;
      target.fillColor = st.fillColor || [1, 1, 1];
    } else {
      target.applyFill = false;
    }
  } catch (te2) {}
  try {
    if (wantStroke) {
      target.applyStroke = true;
      target.strokeColor = st.strokeColor || [0, 0, 0];
      target.strokeWidth = st.strokeWidth;
      target.strokeOverFill = true;
    } else {
      target.applyStroke = false;
    }
  } catch (te3) {}
  try {
    target.tracking = (typeof st.tracking === "number" && isFinite(st.tracking)) ? st.tracking : 0;
  } catch (te5) {}
  try {
    if (st.autoLeading === false && typeof st.leading === "number" && isFinite(st.leading) && st.leading > 0) {
      target.autoLeading = false;
      target.leading = st.leading;
    } else {
      target.autoLeading = true;
    }
  } catch (te6) {}
  try {
    target.baselineShift = (typeof st.baselineShift === "number" && isFinite(st.baselineShift)) ? st.baselineShift : 0;
  } catch (te7) {}
  try {
    var hsRatio = (typeof st.hScale === "number" && isFinite(st.hScale) && st.hScale > 0) ? (st.hScale / 100) : 1.0;
    var vsRatio = (typeof st.vScale === "number" && isFinite(st.vScale) && st.vScale > 0) ? (st.vScale / 100) : 1.0;
    target.horizontalScale = hsRatio;
    target.verticalScale = vsRatio;
  } catch (teSc) {}
  try {
    var tsRatio = (typeof st.tsume === "number" && isFinite(st.tsume) && st.tsume > 0) ? (st.tsume > 1 ? st.tsume / 100 : st.tsume) : 0;
    target.tsume = tsRatio;
  } catch (te8) {}
  try { target.fauxBold = false; target.fauxItalic = false; } catch (te9) {}
  var capsApplied = false;
  var cMode = st.capsMode || (st.allCaps ? "ALL_CAPS" : (st.smallCaps ? "SMALL_CAPS" : "NORMAL"));
  try {
    if (typeof FontCapsOption !== "undefined") {
      if (cMode === "ALL_CAPS") { target.fontCapsOption = FontCapsOption.FONT_ALL_CAPS; capsApplied = true; }
      else if (cMode === "SMALL_CAPS") { target.fontCapsOption = FontCapsOption.FONT_SMALL_CAPS; capsApplied = true; }
      else if (cMode === "ALL_SMALL_CAPS" && typeof FontCapsOption.FONT_ALL_SMALL_CAPS !== "undefined") { target.fontCapsOption = FontCapsOption.FONT_ALL_SMALL_CAPS; capsApplied = true; }
      else { target.fontCapsOption = FontCapsOption.FONT_NORMAL_CAPS; capsApplied = true; }
    }
  } catch (te10) {}
  if (!capsApplied && isBaseDoc && cMode === "ALL_CAPS" && cleanText) {
    try { target.text = cleanText.toUpperCase(); } catch (teUp) {}
  }
  try {
    if (typeof FontBaselineOption !== "undefined") {
      if (st.baselinePos === "SUPERSCRIPT") target.fontBaselineOption = FontBaselineOption.FONT_FAUXED_SUPERSCRIPT;
      else if (st.baselinePos === "SUBSCRIPT") target.fontBaselineOption = FontBaselineOption.FONT_FAUXED_SUBSCRIPT;
      else target.fontBaselineOption = FontBaselineOption.FONT_NORMAL_BASELINE;
    }
  } catch (teBp) {}
  try {
    if (typeof AutoKernType !== "undefined") {
      if (st.autoKern === "OPTICAL") target.autoKernType = AutoKernType.OPTICAL_KERN;
      else if (st.autoKern === "NONE") target.autoKernType = AutoKernType.NO_AUTO_KERN;
      else target.autoKernType = AutoKernType.METRIC_KERN;
    }
  } catch (teKern) {}
  try { target.ligature = st.ligature !== false; } catch (teLig) {}
  try { target.noBreak = Boolean(st.noBreak); } catch (teNb) {}
}

function winglordBuildFromFile(filePath, customAssetPath) {
  var comp = wlGetActiveComp();
  if (!comp) return wlStringify({ ok: false, error: "No active Composition in After Effects." });

  var f = new File(filePath);
  if (!f.exists) return wlStringify({ ok: false, error: "Transfer payload file not found." });
  f.encoding = "UTF-8";
  f.open("r");
  var raw = f.read();
  f.close();

  var payload;
  try { payload = wlParse(raw); } catch (pe) {
    return wlStringify({ ok: false, error: "Invalid JSON payload: " + pe.toString() });
  }

  var items = payload.items || [];
  var mattes = payload.mattes || {};
  var opts = payload.options || {};
  var splitLayers = opts.split !== false;
  var centerAnchor = opts.center !== false;
  var createdCount = 0;
  var matteLayerMap = {};
  var builtLayers = [];

  app.beginUndoGroup("WingLord Push");
  try {
    for (var mId in mattes) {
      if (!mattes.hasOwnProperty(mId)) continue;
      var mItem = mattes[mId];
      var mLayer = comp.layers.addShape();
      mLayer.name = "[Matte] " + (mItem.name || "Clip");
      mLayer.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
      var mc = mLayer.property("ADBE Root Vectors Group");
      wlPopulateShapeGroup(mc, { name: "Matte", paths: mItem.paths, fill: { enabled: true, color: [1, 1, 1] } }, 0, 0, false);
      if (centerAnchor) wlCenterLayerAnchor(mLayer, comp);
      mLayer.enabled = false;
      matteLayerMap[mId] = mLayer;
    }

    function flushMergedBatch(batch) {
      if (batch.length === 0) return;
      var shapeLayer = comp.layers.addShape();
      shapeLayer.name = batch.length === 1 ? (batch[0].name || "Shape") : (payload.docName || "WingLord Shapes");
      shapeLayer.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
      var rootC = shapeLayer.property("ADBE Root Vectors Group");
      for (var b = batch.length - 1; b >= 0; b--) {
        wlPopulateShapeGroup(rootC, batch[b], 0, 0, true);
      }
      if (centerAnchor) wlCenterLayerAnchor(shapeLayer, comp);
      if (batch[0].clipGroupId && matteLayerMap[batch[0].clipGroupId]) {
        wlApplyTrackMatte(shapeLayer, matteLayerMap[batch[0].clipGroupId]);
      }
      builtLayers.push(shapeLayer);
      createdCount++;
    }

    var mergeBatch = [];
    var activeBatchClipId = null;

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var canMerge = (!splitLayers && item.type === "shape" && !(item.gradient && item.gradient.enabled) && (!item.blendMode || item.blendMode === "NORMAL"));
      if (canMerge) {
        var cid = item.clipGroupId || null;
        if (mergeBatch.length > 0 && cid !== activeBatchClipId) {
          flushMergedBatch(mergeBatch);
          mergeBatch = [];
        }
        activeBatchClipId = cid;
        mergeBatch.push(item);
        continue;
      }

      if (mergeBatch.length > 0) {
        flushMergedBatch(mergeBatch);
        mergeBatch = [];
        activeBatchClipId = null;
      }

      if (item.type === "shape") {
        var sl = comp.layers.addShape();
        sl.name = item.name || "Shape";
        sl.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
        var rc = sl.property("ADBE Root Vectors Group");
        wlPopulateShapeGroup(rc, item, 0, 0, false);
        if (centerAnchor) wlCenterLayerAnchor(sl, comp);
        if (typeof item.opacity === "number") sl.property("ADBE Transform Group").property("ADBE Opacity").setValue(item.opacity);
        if (item.gradient && item.gradient.enabled) wlApplyGradientRamp(sl, item.gradient);
        wlApplyBlendMode(sl, item.blendMode);
        if (item.clipGroupId && matteLayerMap[item.clipGroupId]) wlApplyTrackMatte(sl, matteLayerMap[item.clipGroupId]);
        builtLayers.push(sl);
        createdCount++;
      } else if (item.type === "text") {
        var cleanText = String(item.text || "").replace(/\u0003/g, "\r");
        var tl = null;
        if (item.isBoxText && item.boxSize && item.boxSize.length === 2 && item.boxSize[0] > 0 && item.boxSize[1] > 0) {
          try { tl = comp.layers.addBoxText([item.boxSize[0], item.boxSize[1]], cleanText); } catch (bte) { tl = null; }
        }
        if (!tl) tl = comp.layers.addText(cleanText);
        tl.name = String(item.name || "Text").replace(/[\r\n\u0003]+/g, " ").slice(0, 64);
        var textProp = tl.property("ADBE Text Properties").property("ADBE Text Document");
        var td = textProp.value;
        try { td.resetCharStyle(); } catch (rcErr) {}
        try { td.resetParagraphStyle(); } catch (rpErr) {}
        try { td.text = cleanText; } catch (te0) {}
        wlApplyCharStyle(td, item, true, cleanText);
        try {
          if (item.justification === "CENTER") td.justification = ParagraphJustification.CENTER_JUSTIFY;
          else if (item.justification === "RIGHT") td.justification = ParagraphJustification.RIGHT_JUSTIFY;
          else if (item.justification === "FULL_LEFT") td.justification = ParagraphJustification.FULL_JUSTIFY_LASTLINE_LEFT;
          else if (item.justification === "FULL_CENTER") td.justification = ParagraphJustification.FULL_JUSTIFY_LASTLINE_CENTER;
          else if (item.justification === "FULL_RIGHT") td.justification = ParagraphJustification.FULL_JUSTIFY_LASTLINE_RIGHT;
          else if (item.justification === "FULL") td.justification = ParagraphJustification.FULL_JUSTIFY_LASTLINE_FULL;
          else td.justification = ParagraphJustification.LEFT_JUSTIFY;
        } catch (te4) {}
        if (typeof item.autoHyphenate === "boolean") {
          try { td.autoHyphenate = item.autoHyphenate; } catch (teHy) {}
        }
        if (typeof item.spaceBefore === "number" && isFinite(item.spaceBefore)) {
          try { td.spaceBefore = item.spaceBefore; } catch (te11) {}
        }
        if (typeof item.spaceAfter === "number" && isFinite(item.spaceAfter)) {
          try { td.spaceAfter = item.spaceAfter; } catch (te12) {}
        }
        if (typeof item.leftIndent === "number" && isFinite(item.leftIndent)) {
          try { td.startIndent = item.leftIndent; } catch (te13) {}
        }
        if (typeof item.rightIndent === "number" && isFinite(item.rightIndent)) {
          try { td.endIndent = item.rightIndent; } catch (te14) {}
        }
        if (typeof item.firstLineIndent === "number" && isFinite(item.firstLineIndent)) {
          try { td.firstLineIndent = item.firstLineIndent; } catch (te15) {}
        }
        if (item.runs && item.runs.length > 1 && typeof td.characterRange === "function") {
          for (var rIdx = 0; rIdx < item.runs.length; rIdx++) {
            var run = item.runs[rIdx];
            if (run && typeof run.start === "number" && typeof run.end === "number" && run.end > run.start && run.start < cleanText.length) {
              var rEnd = Math.min(run.end, cleanText.length);
              try {
                var cr = td.characterRange(run.start, rEnd);
                wlApplyCharStyle(cr, run, false, null);
              } catch (crErr) {}
            }
          }
        }
        textProp.setValue(td);
        if (typeof item.charRotation === "number" && isFinite(item.charRotation) && Math.abs(item.charRotation) > 0.01) {
          try {
            var tAnims = tl.property("ADBE Text Properties").property("ADBE Text Animators");
            var tAnim = tAnims.addProperty("ADBE Text Animator");
            tAnim.name = "Character Rotation";
            tAnim.property("ADBE Text Animator Properties").addProperty("ADBE Text Rotation").setValue(-item.charRotation);
          } catch (rotErr) {}
        }
        var targetPos = item.position || [comp.width / 2, comp.height / 2];
        var tTr = tl.property("ADBE Transform Group");
        try {
          if (item.isBoxText) {
            tTr.property("ADBE Anchor Point").setValue([0, 0]);
            tTr.property("ADBE Position").setValue(targetPos);
          } else {
            var tRect = tl.sourceRectAtTime(comp.time, false);
            var tCx = tRect.left + tRect.width / 2;
            var tCy = tRect.top + tRect.height / 2;
            if (centerAnchor) {
              tTr.property("ADBE Anchor Point").setValue([tCx, tCy]);
              tTr.property("ADBE Position").setValue(targetPos);
            } else {
              tTr.property("ADBE Position").setValue([targetPos[0] - tCx, targetPos[1] - tCy]);
            }
          }
        } catch (tpe) {
          tTr.property("ADBE Position").setValue(targetPos);
        }
        if (typeof item.opacity === "number") tTr.property("ADBE Opacity").setValue(item.opacity);
        wlApplyBlendMode(tl, item.blendMode);
        if (item.clipGroupId && matteLayerMap[item.clipGroupId]) wlApplyTrackMatte(tl, matteLayerMap[item.clipGroupId]);
        builtLayers.push(tl);
        createdCount++;
      } else if (item.type === "image") {
        var footage = wlImportFootage(item.filePath);
        if (!footage) {
          return wlStringify({ ok: false, error: "Image file not found in AE: " + String(item.filePath || "") });
        }
        var il = comp.layers.add(footage);
        il.name = item.name || footage.name;
        var tr = il.property("ADBE Transform Group");
        if (item.position) tr.property("ADBE Position").setValue(item.position);
        var sx = 100;
        var sy = 100;
        if (item.exportScale && item.exportScale > 0) {
          sx = 100 / item.exportScale;
          sy = 100 / item.exportScale;
        } else if (item.width && item.height && footage.width > 0 && footage.height > 0) {
          sx = (item.width / footage.width) * 100;
          sy = (item.height / footage.height) * 100;
        }
        tr.property("ADBE Scale").setValue([sx, sy]);
        if (typeof item.rotation === "number") tr.property("ADBE Rotate Z").setValue(item.rotation);
        if (typeof item.opacity === "number") tr.property("ADBE Opacity").setValue(item.opacity);
        wlApplyBlendMode(il, item.blendMode);
        if (item.clipGroupId && matteLayerMap[item.clipGroupId]) wlApplyTrackMatte(il, matteLayerMap[item.clipGroupId]);
        builtLayers.push(il);
        createdCount++;
      }
    }

    if (mergeBatch.length > 0) {
      flushMergedBatch(mergeBatch);
    }

    return wlStringify({
      ok: true,
      created: createdCount,
      mode: payload.mode || "vector",
      compName: comp.name
    });
  } catch (e) {
    return wlStringify({ ok: false, error: "AE Build Error: " + e.toString() + " (line " + (e.line || "?") + ")" });
  } finally {
    app.endUndoGroup();
  }
}

function winglordPullSelected() {
  try {
    var comp = wlGetActiveComp();
    if (!comp) return wlStringify({ ok: false, error: "No active Composition." });
    if (!comp.selectedLayers || comp.selectedLayers.length === 0) {
      return wlStringify({ ok: false, error: "Select at least 1 Shape Layer in AE." });
    }
    var layer = comp.selectedLayers[0];
    var root = layer.property("ADBE Root Vectors Group");
    if (!root) return wlStringify({ ok: false, error: "Selected layer is not a Shape Layer." });

    var tr = layer.property("ADBE Transform Group");
    var pos = tr.property("ADBE Position").value;
    var anc = tr.property("ADBE Anchor Point").value;
    var scl = tr.property("ADBE Scale").value;
    var sx = scl[0] / 100;
    var sy = scl[1] / 100;
    var shapesOut = [];

    function collectShapes(group, fillCol, strokeCol, strokeW) {
      var localFill = fillCol;
      var localStroke = strokeCol;
      var localStrokeW = strokeW;
      for (var k = 1; k <= group.numProperties; k++) {
        var pr = group.property(k);
        if (pr.matchName === "ADBE Vector Graphic - Fill" && pr.enabled) {
          var fc = pr.property("ADBE Vector Fill Color").value;
          localFill = [fc[0], fc[1], fc[2]];
        } else if (pr.matchName === "ADBE Vector Graphic - Stroke" && pr.enabled) {
          var sc = pr.property("ADBE Vector Stroke Color").value;
          localStroke = [sc[0], sc[1], sc[2]];
          localStrokeW = pr.property("ADBE Vector Stroke Width").value;
        }
      }
      for (var i = 1; i <= group.numProperties; i++) {
        var p = group.property(i);
        if (p.matchName === "ADBE Vector Group") {
          collectShapes(p.property("ADBE Vectors Group"), localFill, localStroke, localStrokeW);
        } else if (p.matchName === "ADBE Vector Shape - Group") {
          var sh = p.property("ADBE Vector Shape").value;
          var verts = [];
          var inT = [];
          var outT = [];
          for (var v = 0; v < sh.vertices.length; v++) {
            verts.push([(sh.vertices[v][0] - anc[0]) * sx + pos[0], (sh.vertices[v][1] - anc[1]) * sy + pos[1]]);
            inT.push([sh.inTangents[v][0] * sx, sh.inTangents[v][1] * sy]);
            outT.push([sh.outTangents[v][0] * sx, sh.outTangents[v][1] * sy]);
          }
          shapesOut.push({
            vertices: verts, inTangents: inT, outTangents: outT, closed: sh.closed,
            fillColor: localFill, strokeColor: localStroke, strokeWidth: localStrokeW
          });
        }
      }
    }

    collectShapes(root, null, null, 0);
    if (shapesOut.length === 0) return wlStringify({ ok: false, error: "No Bezier path found (convert parametric shapes to Bezier Path first)." });
    return wlStringify({ ok: true, layerName: layer.name, compWidth: comp.width, compHeight: comp.height, shapes: shapesOut });
  } catch (e) {
    return wlStringify({ ok: false, error: e.toString() });
  }
}
