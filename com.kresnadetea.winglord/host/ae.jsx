// WingLord v1.3.0 - After Effects ExtendScript Host (ES3)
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
    __wlLastCompId = null;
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

function winglordSelectGif(promptText) {
  try {
    var picked = File.openDialog(promptText || "Select GIF file", "*.gif");
    if (!picked) return wlStringify({ ok: true, cancelled: true, path: "" });
    return wlStringify({ ok: true, cancelled: false, path: picked.fsName });
  } catch (e) {
    return wlStringify({ ok: false, error: e.toString() });
  }
}

var WL_AE_LABELS = [
  [181, 56, 56],   // 1 Red
  [228, 216, 76],  // 2 Yellow
  [169, 203, 199], // 3 Aqua
  [229, 188, 201], // 4 Pink
  [169, 169, 202], // 5 Lavender
  [231, 193, 158], // 6 Peach
  [179, 199, 179], // 7 Sea Foam
  [103, 125, 224], // 8 Blue
  [74, 164, 76],   // 9 Green
  [142, 44, 154],  // 10 Purple
  [232, 146, 13],  // 11 Orange
  [127, 69, 42],   // 12 Brown
  [244, 109, 214], // 13 Fuchsia
  [61, 162, 165],  // 14 Cyan
  [168, 150, 119], // 15 Sandstone
  [30, 64, 30]     // 16 Dark Green
];

function wlApplyLayerLabel(layer, rgb255) {
  if (!layer || !rgb255 || rgb255.length < 3) return;
  try {
    var r = rgb255[0], g = rgb255[1], b = rgb255[2];
    if (!isFinite(r) || !isFinite(g) || !isFinite(b)) return;
    var bestIdx = 8;
    var bestDist = 1e12;
    for (var i = 0; i < WL_AE_LABELS.length; i++) {
      var dr = r - WL_AE_LABELS[i][0];
      var dg = g - WL_AE_LABELS[i][1];
      var db = b - WL_AE_LABELS[i][2];
      var dist = dr * dr + dg * dg + db * db;
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i + 1;
      }
    }
    layer.label = bestIdx;
  } catch (e) {}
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

function wlComputePathsCenter(paths, fallbackX, fallbackY) {
  var minX = 1e12, minY = 1e12, maxX = -1e12, maxY = -1e12;
  var found = false;
  if (paths && paths.length > 0) {
    for (var p = 0; p < paths.length; p++) {
      var verts = paths[p] && paths[p].vertices;
      if (!verts) continue;
      for (var v = 0; v < verts.length; v++) {
        var vx = verts[v][0];
        var vy = verts[v][1];
        if (!isFinite(vx) || !isFinite(vy)) continue;
        if (vx < minX) minX = vx;
        if (vx > maxX) maxX = vx;
        if (vy < minY) minY = vy;
        if (vy > maxY) maxY = vy;
        found = true;
      }
    }
  }
  if (!found) return [fallbackX, fallbackY];
  return [(minX + maxX) / 2, (minY + maxY) / 2];
}

function wlAddFx(fxParade, matchName, fallbackName) {
  var fx = null;
  try {
    if (typeof fxParade.canAddProperty !== "function" || fxParade.canAddProperty(matchName)) {
      fx = fxParade.addProperty(matchName);
    }
  } catch (e1) {}
  if (!fx) {
    try { fx = fxParade.addProperty(matchName); } catch (e2) {}
  }
  if (!fx && fallbackName) {
    try { fx = fxParade.addProperty(fallbackName); } catch (e3) {}
  }
  return fx;
}

function wlClamp01Ae(n) {
  if (typeof n !== "number" || !isFinite(n)) return 1;
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

function wlApplyGradientRamp(layer, grad, comp, offX, offY) {
  if (!grad || !grad.enabled) return false;
  var fxParade = null;
  try { fxParade = layer.property("ADBE Effect Parade"); } catch (e0) {}
  if (!fxParade) { try { fxParade = layer.property("Effects"); } catch (e0b) {} }
  if (!fxParade) return false;

  var cxOff = (comp && typeof comp.width === "number" && isFinite(comp.width)) ? (comp.width / 2) : 0;
  var cyOff = (comp && typeof comp.height === "number" && isFinite(comp.height)) ? (comp.height / 2) : 0;
  var lxOff = (typeof offX === "number" && isFinite(offX)) ? offX : 0;
  var lyOff = (typeof offY === "number" && isFinite(offY)) ? offY : 0;

  var sp = null;
  var ep = null;
  if (grad.startPoint && grad.startPoint.length >= 2 && isFinite(grad.startPoint[0]) && isFinite(grad.startPoint[1])) {
    sp = [grad.startPoint[0] - lxOff + cxOff, grad.startPoint[1] - lyOff + cyOff];
  }
  if (grad.endPoint && grad.endPoint.length >= 2 && isFinite(grad.endPoint[0]) && isFinite(grad.endPoint[1])) {
    ep = [grad.endPoint[0] - lxOff + cxOff, grad.endPoint[1] - lyOff + cyOff];
  }

  var c1 = (grad.startColor && grad.startColor.length >= 3) ? [grad.startColor[0], grad.startColor[1], grad.startColor[2], 1] : [1, 1, 1, 1];
  var c2 = (grad.endColor && grad.endColor.length >= 3) ? [grad.endColor[0], grad.endColor[1], grad.endColor[2], 1] : [0, 0, 0, 1];
  var shapeType = (grad.type === "radial") ? 2 : 1;

  var op1 = (typeof grad.startOpacity === "number" && isFinite(grad.startOpacity)) ? wlClamp01Ae(grad.startOpacity) : 1;
  var op2 = (typeof grad.endOpacity === "number" && isFinite(grad.endOpacity)) ? wlClamp01Ae(grad.endOpacity) : 1;
  var hasAlpha = Boolean(grad.hasAlpha || op1 < 0.995 || op2 < 0.995);

  if (!hasAlpha) {
    var fx = wlAddFx(fxParade, "ADBE Ramp", "Gradient Ramp");
    if (!fx) return false;
    try { fx.name = "WL Gradient"; } catch (n0) {}
    if (sp) { try { fx.property("ADBE Ramp-0001").setValue(sp); } catch (p1) {} }
    try { fx.property("ADBE Ramp-0002").setValue(c1); } catch (p2) {}
    if (ep) { try { fx.property("ADBE Ramp-0003").setValue(ep); } catch (p3) {} }
    try { fx.property("ADBE Ramp-0004").setValue(c2); } catch (p4) {}
    try { fx.property("ADBE Ramp-0005").setValue(shapeType); } catch (p5) {}
    return true;
  }

  // Vector Gradient Opacity Chain (1 Shape Layer):
  // 1) WL Alpha Map (Gradient Ramp grayscale from startOpacity to endOpacity)
  var alphaFx = wlAddFx(fxParade, "ADBE Ramp", "Gradient Ramp");
  if (!alphaFx) return false;
  try { alphaFx.name = "WL Alpha Map"; } catch (n1) {}
  if (sp) { try { alphaFx.property("ADBE Ramp-0001").setValue(sp); } catch (a1) {} }
  try { alphaFx.property("ADBE Ramp-0002").setValue([op1, op1, op1, 1]); } catch (a2) {}
  if (ep) { try { alphaFx.property("ADBE Ramp-0003").setValue(ep); } catch (a3) {} }
  try { alphaFx.property("ADBE Ramp-0004").setValue([op2, op2, op2, 1]); } catch (a4) {}
  try { alphaFx.property("ADBE Ramp-0005").setValue(shapeType); } catch (a5) {}

  // 2) WL Alpha Lock (Solid Composite Black: premultiplies shape edge alpha with ramp value)
  var lockFx = wlAddFx(fxParade, "ADBE Solid Composite", "Solid Composite");
  if (lockFx) {
    try { lockFx.name = "WL Alpha Lock"; } catch (n2) {}
    try { lockFx.property("ADBE Solid Composite-0001").setValue(100); } catch (l1) {}
    try { lockFx.property("ADBE Solid Composite-0002").setValue([0, 0, 0, 1]); } catch (l2) {}
    try { lockFx.property("ADBE Solid Composite-0003").setValue(100); } catch (l3) {}
  }

  // 3) WL Apply Alpha (Shift Channels: Take Alpha From Red = 2)
  var shiftFx = wlAddFx(fxParade, "ADBE Shift Channels", "Shift Channels");
  if (shiftFx) {
    try { shiftFx.name = "WL Apply Alpha"; } catch (n3) {}
    try { shiftFx.property("ADBE Shift Channels-0001").setValue(2); } catch (s1) {}
  }

  // 4) WL Color (Fill when solid-to-transparent, or linked Gradient Ramp when color also changes)
  var sameColor = (Math.abs(c1[0] - c2[0]) < 0.004 && Math.abs(c1[1] - c2[1]) < 0.004 && Math.abs(c1[2] - c2[2]) < 0.004);
  if (sameColor) {
    var fillFx = wlAddFx(fxParade, "ADBE Fill", "Fill");
    if (fillFx) {
      try { fillFx.name = "WL Color"; } catch (n4) {}
      try { fillFx.property("ADBE Fill-0002").setValue(c1); } catch (f2) {}
    }
  } else {
    var colFx = wlAddFx(fxParade, "ADBE Ramp", "Gradient Ramp");
    if (colFx) {
      try { colFx.name = "WL Color"; } catch (n5) {}
      if (sp) { try { colFx.property("ADBE Ramp-0001").setValue(sp); } catch (cr1) {} }
      try { colFx.property("ADBE Ramp-0002").setValue(c1); } catch (cr2) {}
      if (ep) { try { colFx.property("ADBE Ramp-0003").setValue(ep); } catch (cr3) {} }
      try { colFx.property("ADBE Ramp-0004").setValue(c2); } catch (cr4) {}
      try { colFx.property("ADBE Ramp-0005").setValue(shapeType); } catch (cr5) {}
      try { colFx.property("ADBE Ramp-0001").expression = 'effect("WL Alpha Map")(1)'; } catch (ex1) {}
      try { colFx.property("ADBE Ramp-0003").expression = 'effect("WL Alpha Map")(3)'; } catch (ex3) {}
      try { colFx.property("ADBE Ramp-0005").expression = 'effect("WL Alpha Map")(5)'; } catch (ex5) {}
    }
  }
  return true;
}

function wlRemoveManagedGradientFx(layer, incomingHasGrad) {
  var fxParade = null;
  try { fxParade = layer.property("ADBE Effect Parade"); } catch (e0) {}
  if (!fxParade) { try { fxParade = layer.property("Effects"); } catch (e0b) {} }
  if (!fxParade) return;
  for (var i = fxParade.numProperties; i >= 1; i--) {
    var fx = fxParade.property(i);
    if (!fx) continue;
    var nm = "";
    var mn = "";
    try { nm = String(fx.name || ""); } catch (e1) {}
    try { mn = String(fx.matchName || ""); } catch (e2) {}
    var isWlFx = (nm === "WL Gradient" || nm === "WL Alpha Map" || nm === "WL Alpha Lock" || nm === "WL Apply Alpha" || nm === "WL Color");
    var isLegacyRamp = (incomingHasGrad && mn === "ADBE Ramp" && nm === "Gradient Ramp");
    if (isWlFx || isLegacyRamp) {
      try { fx.remove(); } catch (re) {}
    }
  }
}

function wlComputeItemsCenter(itemsArr, fallbackX, fallbackY) {
  var allPaths = [];
  for (var i = 0; i < itemsArr.length; i++) {
    var ps = itemsArr[i] && itemsArr[i].paths;
    if (!ps) continue;
    for (var j = 0; j < ps.length; j++) allPaths.push(ps[j]);
  }
  return wlComputePathsCenter(allPaths, fallbackX, fallbackY);
}

function wlUpdateShapeLayerInPlace(targetLayer, shapeItems, comp) {
  var rc = null;
  try { rc = targetLayer.property("ADBE Root Vectors Group"); } catch (e0) {}
  if (!rc) return false;

  // Capture existing visual center in layer-local space BEFORE replacing paths
  var oldCx = 0;
  var oldCy = 0;
  try {
    var oldRect = targetLayer.sourceRectAtTime(comp.time, false);
    if (oldRect && (oldRect.width > 0.001 || oldRect.height > 0.001)) {
      oldCx = oldRect.left + oldRect.width / 2;
      oldCy = oldRect.top + oldRect.height / 2;
    }
  } catch (re) {}

  var newCenter = wlComputeItemsCenter(shapeItems, comp.width / 2, comp.height / 2);
  var shiftX = newCenter[0] - oldCx;
  var shiftY = newCenter[1] - oldCy;

  for (var ri = rc.numProperties; ri >= 1; ri--) {
    try { rc.property(ri).remove(); } catch (rmErr) {}
  }

  var useGrpOp = shapeItems.length > 1;
  for (var si = shapeItems.length - 1; si >= 0; si--) {
    wlPopulateShapeGroup(rc, shapeItems[si], shiftX, shiftY, useGrpOp);
  }

  var gradItem = null;
  if (shapeItems.length === 1 && shapeItems[0].gradient && shapeItems[0].gradient.enabled) {
    gradItem = shapeItems[0].gradient;
  }
  wlRemoveManagedGradientFx(targetLayer, Boolean(gradItem));
  if (gradItem) {
    wlApplyGradientRamp(targetLayer, gradItem, comp, shiftX, shiftY);
  }
  return true;
}

function wlUpdateTextLayerInPlace(targetLayer, textItem) {
  var textProp = null;
  try { textProp = targetLayer.property("ADBE Text Properties").property("ADBE Text Document"); } catch (e0) {}
  if (!textProp) return false;
  var cleanText = String(textItem.text || "").replace(/\r\n/g, "\r").replace(/[\u0003\n]/g, "\r");
  var td = textProp.value;
  var baseStyle = textItem.baseStyle || {};
  wlApplyCharStyle(td, baseStyle, true, cleanText);
  if (textProp.numKeys > 0) {
    textProp.setValueAtTime(targetLayer.containingComp.time, td);
  } else {
    textProp.setValue(td);
  }
  return true;
}

function winglordCreateComp(optsJson) {
  try {
    var opts = wlParse(optsJson);
    var w = Math.round(Number(opts.width) || 1920);
    var h = Math.round(Number(opts.height) || 1080);
    if (w < 4) w = 4;
    if (h < 4) h = 4;
    if (w > 30000) w = 30000;
    if (h > 30000) h = 30000;
    var fps = Number(opts.fps) || 30;
    if (fps < 1 || fps > 99) fps = 30;
    var dur = Number(opts.duration) || 10;
    if (dur < 1) dur = 1;
    if (dur > 10800) dur = 10800;
    var name = String(opts.name || "WingLord_Comp").replace(/^\s+|\s+$/g, "");
    if (!name) name = "WingLord_Comp";

    if (!app.project) app.newProject();
    app.beginUndoGroup("WingLord Create Comp");
    try {
      var newComp = app.project.items.addComp(name, w, h, 1.0, dur, fps);
      try { newComp.openInViewer(); } catch (ovErr) {}
      return wlStringify({
        ok: true,
        compName: newComp.name,
        compWidth: newComp.width,
        compHeight: newComp.height,
        fps: fps,
        duration: dur
      });
    } finally {
      app.endUndoGroup();
    }
  } catch (e) {
    return wlStringify({ ok: false, error: "Create Comp Error: " + e.toString() });
  }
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

function wlApplyTrackMatte(layer, matteLayer, matteId, matteUsedMap, matteList, legacyMattePairs) {
  if (!layer || !matteLayer) return;
  try {
    if (typeof layer.setTrackMatte === "function") {
      layer.setTrackMatte(matteLayer, TrackMatteType.ALPHA);
      return;
    }
    var assigned = matteLayer;
    if (matteUsedMap && matteId) {
      if (matteUsedMap[matteId]) {
        assigned = matteLayer.duplicate();
        assigned.enabled = false;
        if (matteList) matteList.push(assigned);
      } else {
        matteUsedMap[matteId] = true;
      }
    }
    try { assigned.moveBefore(layer); } catch (me) {}
    try { layer.trackMatteType = TrackMatteType.ALPHA; } catch (te) {}
    if (legacyMattePairs) legacyMattePairs.push({ matte: assigned, target: layer });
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
  var wantPrecomp = Boolean(opts.precomp);
  var wantUpdateInPlace = Boolean(opts.updateInPlace);
  var createdCount = 0;

  if (wantUpdateInPlace) {
    var selTargets = [];
    try {
      if (comp.selectedLayers && comp.selectedLayers.length > 0) {
        for (var ui = 0; ui < comp.selectedLayers.length; ui++) {
          selTargets.push(comp.selectedLayers[ui]);
        }
      }
    } catch (uSelErr) {}
    if (selTargets.length === 0) {
      return wlStringify({ ok: false, error: "Select a Shape Layer in AE to update." });
    }
    // Sort bottom-to-top (descending layer index) to match Illustrator itemsOut order
    selTargets.sort(function (a, b) { return b.index - a.index; });

    var shapeItems = [];
    var textItems = [];
    for (var fi = 0; fi < items.length; fi++) {
      if (items[fi].type === "shape") shapeItems.push(items[fi]);
      else if (items[fi].type === "text") textItems.push(items[fi]);
    }

    var shapeTargets = [];
    var textTargets = [];
    for (var ti = 0; ti < selTargets.length; ti++) {
      var lyr = selTargets[ti];
      var isShp = false;
      var isTxt = false;
      try { isShp = (lyr instanceof ShapeLayer) || Boolean(lyr.property("ADBE Root Vectors Group")); } catch (eS) {}
      try { isTxt = (lyr instanceof TextLayer) || Boolean(lyr.property("ADBE Text Properties")); } catch (eT) {}
      if (isShp) shapeTargets.push(lyr);
      else if (isTxt) textTargets.push(lyr);
    }

    if (shapeItems.length > 0 && shapeTargets.length > 0) {
      if (shapeTargets.length > 1 && shapeTargets.length !== shapeItems.length) {
        return wlStringify({ ok: false, error: "Select 1 AE Shape Layer, or match selected layer count (" + shapeItems.length + ")." });
      }
      app.beginUndoGroup("WingLord Update In-Place");
      try {
        var updatedCnt = 0;
        if (shapeTargets.length === 1) {
          if (wlUpdateShapeLayerInPlace(shapeTargets[0], shapeItems, comp)) updatedCnt = 1;
        } else {
          for (var mi = 0; mi < shapeTargets.length; mi++) {
            if (wlUpdateShapeLayerInPlace(shapeTargets[mi], [shapeItems[mi]], comp)) updatedCnt++;
          }
        }
        return wlStringify({ ok: true, updated: updatedCnt, created: 0, mode: "update", compName: comp.name });
      } catch (uErr) {
        return wlStringify({ ok: false, error: "AE Update Error: " + uErr.toString() });
      } finally {
        app.endUndoGroup();
      }
    }

    if (textItems.length > 0 && textTargets.length > 0) {
      if (textTargets.length > 1 && textTargets.length !== textItems.length) {
        return wlStringify({ ok: false, error: "Select 1 AE Text Layer, or match selected text count (" + textItems.length + ")." });
      }
      app.beginUndoGroup("WingLord Update Text In-Place");
      try {
        var updTxt = 0;
        var countLoop = textTargets.length === 1 ? 1 : textTargets.length;
        for (var tx = 0; tx < countLoop; tx++) {
          if (wlUpdateTextLayerInPlace(textTargets[tx], textItems[tx])) updTxt++;
        }
        return wlStringify({ ok: true, updated: updTxt, created: 0, mode: "update", compName: comp.name });
      } catch (utErr) {
        return wlStringify({ ok: false, error: "AE Text Update Error: " + utErr.toString() });
      } finally {
        app.endUndoGroup();
      }
    }

    return wlStringify({ ok: false, error: "Select matching Shape or Text Layer(s) in AE." });
  }
  var matteLayerMap = {};
  var matteUsedMap = {};
  var matteList = [];
  var legacyMattePairs = [];
  var builtLayers = [];
  var precomposed = false;
  var precompName = "";

  // Capture topmost currently selected layer for smart placement
  var topSelectedLayer = null;
  try {
    if (comp.selectedLayers && comp.selectedLayers.length > 0) {
      var minIdx = 999999;
      for (var si = 0; si < comp.selectedLayers.length; si++) {
        if (comp.selectedLayers[si].index < minIdx) {
          minIdx = comp.selectedLayers[si].index;
          topSelectedLayer = comp.selectedLayers[si];
        }
      }
    }
  } catch (selErr) {}

  app.beginUndoGroup(wantPrecomp ? "WingLord Push Pre-comp" : "WingLord Push");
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
      matteList.push(mLayer);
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
      if (batch[0].layerColor) wlApplyLayerLabel(shapeLayer, batch[0].layerColor);
      if (batch[0].clipGroupId && matteLayerMap[batch[0].clipGroupId]) {
        wlApplyTrackMatte(shapeLayer, matteLayerMap[batch[0].clipGroupId], batch[0].clipGroupId, matteUsedMap, matteList, legacyMattePairs);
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
        var hasGrad = Boolean(item.gradient && item.gradient.enabled);
        var hasStroke = Boolean(item.stroke && item.stroke.enabled);
        var sCenter = centerAnchor ? wlComputePathsCenter(item.paths, comp.width / 2, comp.height / 2) : [comp.width / 2, comp.height / 2];
        var offX = sCenter[0];
        var offY = sCenter[1];
        var sl = comp.layers.addShape();
        sl.name = item.name || "Shape";
        sl.property("ADBE Transform Group").property("ADBE Position").setValue([offX, offY]);
        var rc = sl.property("ADBE Root Vectors Group");
        if (hasGrad && hasStroke) {
          var fillOnlyItem = {
            name: item.name || "Shape",
            paths: item.paths,
            fill: item.fill,
            stroke: { enabled: false },
            opacity: item.opacity
          };
          wlPopulateShapeGroup(rc, fillOnlyItem, offX, offY, false);
        } else {
          wlPopulateShapeGroup(rc, item, offX, offY, false);
        }
        if (centerAnchor) wlCenterLayerAnchor(sl, comp);
        if (typeof item.opacity === "number") sl.property("ADBE Transform Group").property("ADBE Opacity").setValue(item.opacity);
        if (hasGrad) wlApplyGradientRamp(sl, item.gradient, comp, offX, offY);
        wlApplyBlendMode(sl, item.blendMode);
        if (item.layerColor) wlApplyLayerLabel(sl, item.layerColor);
        if (item.clipGroupId && matteLayerMap[item.clipGroupId]) {
          wlApplyTrackMatte(sl, matteLayerMap[item.clipGroupId], item.clipGroupId, matteUsedMap, matteList, legacyMattePairs);
        }
        builtLayers.push(sl);
        createdCount++;

        if (hasGrad && hasStroke) {
          var stl = comp.layers.addShape();
          stl.name = (item.name || "Shape") + " [Stroke]";
          stl.property("ADBE Transform Group").property("ADBE Position").setValue([offX, offY]);
          var stRc = stl.property("ADBE Root Vectors Group");
          var strokeOnlyItem = {
            name: (item.name || "Shape") + " Stroke",
            paths: item.paths,
            fill: { enabled: false },
            stroke: item.stroke,
            opacity: item.opacity
          };
          wlPopulateShapeGroup(stRc, strokeOnlyItem, offX, offY, false);
          if (centerAnchor) wlCenterLayerAnchor(stl, comp);
          if (typeof item.opacity === "number") stl.property("ADBE Transform Group").property("ADBE Opacity").setValue(item.opacity);
          wlApplyBlendMode(stl, item.blendMode);
          if (item.layerColor) wlApplyLayerLabel(stl, item.layerColor);
          try { stl.parent = sl; } catch (parErr) {}
          if (item.clipGroupId && matteLayerMap[item.clipGroupId]) {
            wlApplyTrackMatte(stl, matteLayerMap[item.clipGroupId], item.clipGroupId, matteUsedMap, matteList, legacyMattePairs);
          }
          builtLayers.push(stl);
          createdCount++;
        }
      } else if (item.type === "text") {
        var cleanText = String(item.text || "").replace(/\r\n/g, "\r").replace(/[\u0003\n]/g, "\r");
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
        var textRot = (typeof item.rotation === "number" && isFinite(item.rotation)) ? item.rotation : 0;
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
              var rRad = (textRot * Math.PI) / 180;
              var cosR = Math.cos(rRad);
              var sinR = Math.sin(rRad);
              var rotCx = tCx * cosR - tCy * sinR;
              var rotCy = tCx * sinR + tCy * cosR;
              tTr.property("ADBE Position").setValue([targetPos[0] - rotCx, targetPos[1] - rotCy]);
            }
          }
          if (Math.abs(textRot) > 0.01) tTr.property("ADBE Rotate Z").setValue(textRot);
        } catch (tpe) {
          tTr.property("ADBE Position").setValue(targetPos);
        }
        if (typeof item.opacity === "number") tTr.property("ADBE Opacity").setValue(item.opacity);
        wlApplyBlendMode(tl, item.blendMode);
        if (item.layerColor) wlApplyLayerLabel(tl, item.layerColor);
        if (item.clipGroupId && matteLayerMap[item.clipGroupId]) {
          wlApplyTrackMatte(tl, matteLayerMap[item.clipGroupId], item.clipGroupId, matteUsedMap, matteList, legacyMattePairs);
        }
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
        } else if (item.matrixScale && item.matrixScale.length >= 2 && isFinite(item.matrixScale[0]) && isFinite(item.matrixScale[1]) && Math.abs(item.matrixScale[0]) > 0.001 && Math.abs(item.matrixScale[1]) > 0.001 && (Math.abs(item.rotation || 0) > 0.01 || item.flipped)) {
          sx = item.matrixScale[0];
          sy = item.matrixScale[1];
        } else if (item.width && item.height && footage.width > 0 && footage.height > 0) {
          sx = (item.width / footage.width) * 100;
          sy = (item.height / footage.height) * 100;
        }
        tr.property("ADBE Scale").setValue([sx, sy]);
        if (typeof item.rotation === "number" && isFinite(item.rotation) && Math.abs(item.rotation) > 0.01) {
          tr.property("ADBE Rotate Z").setValue(item.rotation);
        }
        if (typeof item.opacity === "number") tr.property("ADBE Opacity").setValue(item.opacity);
        wlApplyBlendMode(il, item.blendMode);
        if (item.layerColor) wlApplyLayerLabel(il, item.layerColor);
        if (item.clipGroupId && matteLayerMap[item.clipGroupId]) {
          wlApplyTrackMatte(il, matteLayerMap[item.clipGroupId], item.clipGroupId, matteUsedMap, matteList, legacyMattePairs);
        }
        builtLayers.push(il);
        createdCount++;
      }
    }

    if (mergeBatch.length > 0) {
      flushMergedBatch(mergeBatch);
    }

    // Shift+Push: Pre-compose all newly built layers (+ track mattes)
    var finalSelection = builtLayers;
    if (wantPrecomp && builtLayers.length > 0) {
      try {
        var idxMap = {};
        var idxArr = [];
        for (var ml = 0; ml < matteList.length; ml++) {
          var mi = matteList[ml].index;
          if (!idxMap[mi]) { idxMap[mi] = true; idxArr.push(mi); }
        }
        for (var bl = 0; bl < builtLayers.length; bl++) {
          var bi = builtLayers[bl].index;
          if (!idxMap[bi]) { idxMap[bi] = true; idxArr.push(bi); }
        }
        idxArr.sort(function (a, b) { return a - b; });
        var baseName = (payload.docName ? String(payload.docName).replace(/\.[^.]+$/, "") : "WingLord") + "_Precomp";
        var preCompItem = comp.layers.precompose(idxArr, baseName, true);
        var preLayer = null;
        for (var pl = 1; pl <= comp.numLayers; pl++) {
          if (comp.layer(pl).source === preCompItem) {
            preLayer = comp.layer(pl);
            break;
          }
        }
        if (preLayer) {
          if (items.length > 0 && items[0].layerColor) wlApplyLayerLabel(preLayer, items[0].layerColor);
          if (topSelectedLayer) {
            try { preLayer.moveBefore(topSelectedLayer); } catch (pmErr) {}
          }
          finalSelection = [preLayer];
          precomposed = true;
          precompName = baseName;
        }
      } catch (pcErr) {
        precomposed = false;
      }
    } else if (topSelectedLayer && builtLayers.length > 0) {
      // Smart placement: move pushed stack right above the previously selected layer
      try {
        builtLayers[0].moveBefore(topSelectedLayer);
        for (var mv = 1; mv < builtLayers.length; mv++) {
          builtLayers[mv].moveBefore(builtLayers[mv - 1]);
        }
        if (legacyMattePairs.length > 0) {
          for (var lp = 0; lp < legacyMattePairs.length; lp++) {
            try { legacyMattePairs[lp].matte.moveBefore(legacyMattePairs[lp].target); } catch (lpErr) {}
          }
        } else {
          var topBuilt = builtLayers[builtLayers.length - 1];
          for (var mm = 0; mm < matteList.length; mm++) {
            try { matteList[mm].moveBefore(topBuilt); } catch (mmErr) {}
          }
        }
      } catch (mvErr) {}
    }

    // Auto-select newly created layers (or resulting Pre-comp)
    try {
      for (var ds = 1; ds <= comp.numLayers; ds++) {
        try { comp.layer(ds).selected = false; } catch (de) {}
      }
      for (var fsIdx = 0; fsIdx < finalSelection.length; fsIdx++) {
        try { finalSelection[fsIdx].selected = true; } catch (se) {}
      }
    } catch (autoSelErr) {}

    return wlStringify({
      ok: true,
      created: createdCount,
      precomposed: precomposed,
      precompName: precompName,
      mode: payload.mode || "vector",
      compName: comp.name
    });
  } catch (e) {
    return wlStringify({ ok: false, error: "AE Build Error: " + e.toString() + " (line " + (e.line || "?") + ")" });
  } finally {
    app.endUndoGroup();
  }
}

// 2D Affine Matrix Helpers (ES3) for accurate Pull of Bezier & Parametric Shapes
function wlMatIdentity() {
  return [1, 0, 0, 1, 0, 0];
}

function wlMatMul(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5]
  ];
}

function wlMakeAeTransformMat(pos, anc, scl, rotDeg) {
  var px = pos ? pos[0] : 0;
  var py = pos ? pos[1] : 0;
  var ax = anc ? anc[0] : 0;
  var ay = anc ? anc[1] : 0;
  var sx = scl ? (scl[0] / 100) : 1;
  var sy = scl ? (scl[1] / 100) : 1;
  var rad = ((rotDeg || 0) * Math.PI) / 180;
  var c = Math.cos(rad);
  var s = Math.sin(rad);
  // T(pos) * R(rot) * S(scale) * T(-anc)
  var a = c * sx;
  var b = s * sx;
  var cc = -s * sy;
  var d = c * sy;
  var tx = px - (a * ax + cc * ay);
  var ty = py - (b * ax + d * ay);
  return [a, b, cc, d, tx, ty];
}

function wlApplyPt(m, x, y) {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

function wlApplyVec(m, dx, dy) {
  return [m[0] * dx + m[2] * dy, m[1] * dx + m[3] * dy];
}

function wlMatScaleFactor(m) {
  var sx = Math.sqrt(m[0] * m[0] + m[1] * m[1]);
  var sy = Math.sqrt(m[2] * m[2] + m[3] * m[3]);
  var avg = (sx + sy) * 0.5;
  return (isFinite(avg) && avg > 0.0001) ? avg : 1;
}

function wlGetLayerWorldMat(layer) {
  var chain = [];
  var cur = layer;
  var guard = 0;
  while (cur && guard < 64) {
    chain.push(cur);
    cur = cur.parent;
    guard++;
  }
  var world = wlMatIdentity();
  for (var c = chain.length - 1; c >= 0; c--) {
    var lyr = chain[c];
    var tr = lyr.property("ADBE Transform Group");
    if (!tr) continue;
    var lPos = tr.property("ADBE Position").value;
    var lAnc = tr.property("ADBE Anchor Point").value;
    var lScl = tr.property("ADBE Scale").value;
    var lRot = 0;
    try { lRot = tr.property("ADBE Rotate Z").value || 0; } catch (rErr) {}
    world = wlMatMul(world, wlMakeAeTransformMat(lPos, lAnc, lScl, lRot));
  }
  return world;
}

function wlTransformPathData(verts, inT, outT, closed, mat) {
  var tv = [];
  var ti = [];
  var to = [];
  for (var v = 0; v < verts.length; v++) {
    tv.push(wlApplyPt(mat, verts[v][0], verts[v][1]));
    ti.push(wlApplyVec(mat, inT[v][0], inT[v][1]));
    to.push(wlApplyVec(mat, outT[v][0], outT[v][1]));
  }
  return { vertices: tv, inTangents: ti, outTangents: to, closed: Boolean(closed) };
}

function wlPaintSig(fillCol, strokeCol, strokeW) {
  var f = fillCol ? (Math.round(fillCol[0] * 1000) + "," + Math.round(fillCol[1] * 1000) + "," + Math.round(fillCol[2] * 1000)) : "N";
  var s = (strokeCol && strokeW > 0) ? (Math.round(strokeCol[0] * 1000) + "," + Math.round(strokeCol[1] * 1000) + "," + Math.round(strokeCol[2] * 1000) + ":" + Math.round(strokeW * 100)) : "N";
  return f + "|" + s;
}

function wlBuildRectBezier(w, h, cx, cy, roundness) {
  var hw = Math.abs(w) / 2;
  var hh = Math.abs(h) / 2;
  var r = Math.max(0, Math.min(roundness || 0, Math.min(hw, hh)));
  if (r <= 0.05) {
    return {
      vertices: [
        [cx - hw, cy - hh],
        [cx + hw, cy - hh],
        [cx + hw, cy + hh],
        [cx - hw, cy + hh]
      ],
      inTangents: [[0, 0], [0, 0], [0, 0], [0, 0]],
      outTangents: [[0, 0], [0, 0], [0, 0], [0, 0]]
    };
  }
  var k = r * 0.55228475;
  var x0 = cx - hw, x1 = cx + hw;
  var y0 = cy - hh, y1 = cy + hh;
  return {
    vertices: [
      [x0 + r, y0], [x1 - r, y0],
      [x1, y0 + r], [x1, y1 - r],
      [x1 - r, y1], [x0 + r, y1],
      [x0, y1 - r], [x0, y0 + r]
    ],
    inTangents: [
      [-k, 0], [0, 0],
      [0, -k], [0, 0],
      [k, 0], [0, 0],
      [0, k], [0, 0]
    ],
    outTangents: [
      [0, 0], [k, 0],
      [0, 0], [0, k],
      [0, 0], [-k, 0],
      [0, 0], [0, -k]
    ]
  };
}

function wlBuildEllipseBezier(w, h, cx, cy) {
  var rx = Math.abs(w) / 2;
  var ry = Math.abs(h) / 2;
  var kx = rx * 0.55228475;
  var ky = ry * 0.55228475;
  return {
    vertices: [
      [cx, cy - ry],
      [cx + rx, cy],
      [cx, cy + ry],
      [cx - rx, cy]
    ],
    inTangents: [
      [-kx, 0], [0, -ky], [kx, 0], [0, ky]
    ],
    outTangents: [
      [kx, 0], [0, ky], [-kx, 0], [0, -ky]
    ]
  };
}

function wlBuildPolystarBezier(starType, points, cx, cy, rotDeg, outerR, innerR) {
  var n = Math.max(3, Math.round(points || 5));
  var baseRad = ((rotDeg || 0) - 90) * Math.PI / 180;
  var verts = [];
  var inT = [];
  var outT = [];
  if (starType === 1) {
    var step = Math.PI / n;
    for (var i = 0; i < n * 2; i++) {
      var rad = (i % 2 === 0) ? outerR : innerR;
      var ang = baseRad + i * step;
      verts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]);
      inT.push([0, 0]);
      outT.push([0, 0]);
    }
  } else {
    var pStep = (Math.PI * 2) / n;
    for (var j = 0; j < n; j++) {
      var pAng = baseRad + j * pStep;
      verts.push([cx + Math.cos(pAng) * outerR, cy + Math.sin(pAng) * outerR]);
      inT.push([0, 0]);
      outT.push([0, 0]);
    }
  }
  return { vertices: verts, inTangents: inT, outTangents: outT };
}

function winglordPullSelected() {
  try {
    var comp = wlGetActiveComp();
    if (!comp) return wlStringify({ ok: false, error: "No active Composition." });
    if (!comp.selectedLayers || comp.selectedLayers.length === 0) {
      return wlStringify({ ok: false, error: "Select at least 1 Shape Layer in AE." });
    }

    // Collect selected Shape Layers sorted bottom-to-top (highest index first) so stacking order matches in AI
    var shapeLayers = [];
    for (var sl = 0; sl < comp.selectedLayers.length; sl++) {
      var cand = comp.selectedLayers[sl];
      if (cand && cand.property("ADBE Root Vectors Group")) {
        shapeLayers.push(cand);
      }
    }
    if (shapeLayers.length === 0) {
      return wlStringify({ ok: false, error: "Selected layer is not a Shape Layer." });
    }
    shapeLayers.sort(function (a, b) { return b.index - a.index; });

    var shapesOut = [];

    for (var li = 0; li < shapeLayers.length; li++) {
      var layer = shapeLayers[li];
      var root = layer.property("ADBE Root Vectors Group");
      var layerMat = wlGetLayerWorldMat(layer);

      function resolvePaintAfter(group, propIdx, fallbackFill, fallbackStroke, fallbackStrokeW) {
        var fCol = null;
        var sCol = null;
        var sW = 0;
        var foundFill = false;
        var foundStroke = false;
        for (var k = propIdx + 1; k <= group.numProperties; k++) {
          var pr = group.property(k);
          if (!pr.enabled) continue;
          if (!foundFill && pr.matchName === "ADBE Vector Graphic - Fill") {
            var fc = pr.property("ADBE Vector Fill Color").value;
            fCol = [fc[0], fc[1], fc[2]];
            foundFill = true;
          } else if (!foundStroke && pr.matchName === "ADBE Vector Graphic - Stroke") {
            var sc = pr.property("ADBE Vector Stroke Color").value;
            sCol = [sc[0], sc[1], sc[2]];
            sW = pr.property("ADBE Vector Stroke Width").value;
            foundStroke = true;
          }
          if (foundFill && foundStroke) break;
        }
        return {
          fillColor: foundFill ? fCol : fallbackFill,
          strokeColor: foundStroke ? sCol : fallbackStroke,
          strokeWidth: foundStroke ? sW : fallbackStrokeW
        };
      }

      function flushLeafBatch(batch) {
        if (!batch || batch.paths.length === 0) return;
        if (batch.paths.length === 1) {
          var single = batch.paths[0];
          shapesOut.push({
            name: batch.name,
            vertices: single.vertices,
            inTangents: single.inTangents,
            outTangents: single.outTangents,
            closed: single.closed,
            fillColor: batch.fillColor,
            strokeColor: batch.strokeColor,
            strokeWidth: batch.strokeWidth
          });
        } else {
          shapesOut.push({
            name: batch.name,
            paths: batch.paths,
            fillColor: batch.fillColor,
            strokeColor: batch.strokeColor,
            strokeWidth: batch.strokeWidth
          });
        }
      }

      function collectShapes(group, fillCol, strokeCol, strokeW, parentMat, lyrName) {
        var scaleFactor = wlMatScaleFactor(parentMat);
        var leafBatch = null;

        for (var i = group.numProperties; i >= 1; i--) {
          var p = group.property(i);
          if (!p.enabled) continue;
          var mn = p.matchName;

          if (mn === "ADBE Vector Group") {
            if (leafBatch) { flushLeafBatch(leafBatch); leafBatch = null; }
            var curMat = parentMat;
            try {
              var gtr = p.property("ADBE Vector Transform Group");
              if (gtr) {
                var gp = gtr.property("ADBE Vector Position").value;
                var ga = gtr.property("ADBE Vector Anchor").value;
                var gs = gtr.property("ADBE Vector Scale").value;
                var gr = gtr.property("ADBE Vector Rotation").value || 0;
                curMat = wlMatMul(parentMat, wlMakeAeTransformMat(gp, ga, gs, gr));
              }
            } catch (gtErr) {}
            var grpPaint = resolvePaintAfter(group, i, fillCol, strokeCol, strokeW);
            var subName = (p.name && p.name !== "Group 1") ? p.name : lyrName;
            collectShapes(p.property("ADBE Vectors Group"), grpPaint.fillColor, grpPaint.strokeColor, grpPaint.strokeWidth, curMat, subName);
          } else if (mn === "ADBE Vector Shape - Group" || mn === "ADBE Vector Shape - Rect" || mn === "ADBE Vector Shape - Ellipse" || mn === "ADBE Vector Shape - Star") {
            var pd = null;
            if (mn === "ADBE Vector Shape - Group") {
              var sh = p.property("ADBE Vector Shape").value;
              pd = wlTransformPathData(sh.vertices, sh.inTangents, sh.outTangents, sh.closed, parentMat);
            } else if (mn === "ADBE Vector Shape - Rect") {
              var rSize = p.property("ADBE Vector Rect Size").value;
              var rPos = p.property("ADBE Vector Rect Position").value;
              var rRad = p.property("ADBE Vector Rect Roundness").value;
              var rb = wlBuildRectBezier(rSize[0], rSize[1], rPos[0], rPos[1], rRad);
              pd = wlTransformPathData(rb.vertices, rb.inTangents, rb.outTangents, true, parentMat);
            } else if (mn === "ADBE Vector Shape - Ellipse") {
              var eSize = p.property("ADBE Vector Ellipse Size").value;
              var ePos = p.property("ADBE Vector Ellipse Position").value;
              var eb = wlBuildEllipseBezier(eSize[0], eSize[1], ePos[0], ePos[1]);
              pd = wlTransformPathData(eb.vertices, eb.inTangents, eb.outTangents, true, parentMat);
            } else if (mn === "ADBE Vector Shape - Star") {
              var sType = p.property("ADBE Vector Star Type").value;
              var sPts = p.property("ADBE Vector Star Points").value;
              var sPos = p.property("ADBE Vector Star Position").value;
              var sRot = p.property("ADBE Vector Star Rotation").value;
              var sOut = p.property("ADBE Vector Star Outer Radius").value;
              var sIn = sOut * 0.5;
              try { sIn = p.property("ADBE Vector Star Inner Radius").value; } catch (siErr) {}
              var sb = wlBuildPolystarBezier(sType, sPts, sPos[0], sPos[1], sRot, sOut, sIn);
              pd = wlTransformPathData(sb.vertices, sb.inTangents, sb.outTangents, true, parentMat);
            }
            if (pd) {
              var paint = resolvePaintAfter(group, i, fillCol, strokeCol, strokeW);
              var scaledSW = (paint.strokeWidth && paint.strokeWidth > 0) ? (paint.strokeWidth * scaleFactor) : 0;
              var sig = wlPaintSig(paint.fillColor, paint.strokeColor, scaledSW);
              if (leafBatch && leafBatch.sig === sig) {
                leafBatch.paths.push(pd);
              } else {
                if (leafBatch) flushLeafBatch(leafBatch);
                leafBatch = {
                  sig: sig,
                  name: lyrName,
                  fillColor: paint.fillColor,
                  strokeColor: paint.strokeColor,
                  strokeWidth: scaledSW,
                  paths: [pd]
                };
              }
            }
          }
        }
        if (leafBatch) flushLeafBatch(leafBatch);
      }

      collectShapes(root, null, null, 0, layerMat, layer.name);
    }

    if (shapesOut.length === 0) {
      return wlStringify({ ok: false, error: "No transferable vector paths found in selected Shape Layer(s)." });
    }
    return wlStringify({
      ok: true,
      layerName: shapeLayers[shapeLayers.length - 1].name,
      layerCount: shapeLayers.length,
      compWidth: comp.width,
      compHeight: comp.height,
      shapes: shapesOut
    });
  } catch (e) {
    return wlStringify({ ok: false, error: e.toString() });
  }
}
