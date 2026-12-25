# Changelog

All notable changes to **WingLord** are documented in this file.

## [1.3.0] - 2026-12-13
### Added
- **Update Layer In-Place (`Alt + Push`):** Replace vector Path, Fill, Stroke, and WingLord Gradient effects inside selected After Effects Shape Layer(s) (or update Source Text on selected Text Layers) while preserving Transform keyframes, parenting, track mattes, timeline timing, and user effects. Automatically locks visual geometry to the previous layer center to prevent position jumps.
- **Create Comp from Artboard (`Shift + Match`):** Create and open a new After Effects Composition directly from the active Illustrator Artboard name and dimensions (works even when AE has `No Comp`), backed by synced **Comp FPS** (`24/25/30/60`) and **Comp Duration** (`5s/10s/15s/30s`) defaults in Settings.
- **Push Text as Editable Shapes (`Cmd/Ctrl + Push`):** Non-destructively duplicate selected Illustrator TextFrames in a temporary layer, convert to outlines, transfer glyphs as native AE Shape Layers (respecting Split Layers ON/OFF, fills, strokes, and gradients), and clean up automatically while leaving original editable text untouched in Illustrator.
- **Live Modifier Preview:** Holding `Shift`, `Alt`, or `Cmd/Ctrl` dynamically previews active shortcut modes (`Pre-comp`, `Update`, `Outline`, `Create Comp`) on the Illustrator panel buttons and micro-bar hints with automatic reset on window blur.

## [1.2.4] - 2026-12-09
### Added
- **Vector Gradient Opacity Support (Solid-to-Transparent & Color+Alpha):** Extracted Illustrator `GradientStop.opacity` (`0%` to `100%`) in `ai.jsx` and built an automatic single-layer After Effects vector alpha chain (`WL Alpha Map` Gradient Ramp + `WL Alpha Lock` black Solid Composite + `WL Apply Alpha` Shift Channels + `WL Color` Fill or expression-linked Gradient Ramp) when any stop has opacity below `100%`.

### Fixed
- **Path-Centered Shape Effect Geometry:** Centered Shape Layer path vertices around local shape origin (`offX`/`offY`) with matching layer Position so `Gradient Ramp` and `WL Alpha Map` align accurately to full-bleed and corner shapes and follow layer Position, Scale, and Rotation cleanly.
- **Square & Tall Dock Reflow Fix:** Constrained Wide Short Bar mode to `89px` to `149px` height so square and tall docked panels (`height >= 150px`, e.g. `440x440` sidebars) stay in the clean 2-row stacked layout, added a Compact Stacked range (`89px` to `155px` at `210px` to `339px` width), raised Strip Mode and drawer auto-close threshold to `<= 88px` height.

## [1.2.3] - 2026-12-08
### Changed
- **Reicon Filled Iconography Overhaul:** Replaced all 11 inline UI icons across both Illustrator and After Effects panels with curated Reicon Filled SVGs (MIT), optically sized (`14px` to `16px`) for tactile dark-mode legibility and sharing the unified left-circle arrow across **Pull** and **Send to Ai**.
- **Interactive Dual-Icon Toggles (Split Layers & Include Hidden):** Added a two-state vertical layer-expand toggle for **Split Layers** (`split-off` / `split-on`) alongside the two-state animated eye toggle for **Include Hidden** (`hidden-off` / `hidden-on`), paired with the 2px micro-LED bar for non-color-only state feedback.
- **Full Responsive Docking & Calibrated Strip Modes (AE + AI):** Lowered `AEFT` panel `MinSize` height to `50px` in `manifest.xml` and added full Wide Dock, Full Strip, Medium Strip, Compact Strip, Micro Strip (`180x52`), and MinSize (`160x50`) reflow for both After Effects and Illustrator panels without squished buttons or clipped icons.
- **Accessibility & Contrast Polish:** Lifted `--border-ctrl` to `#727687` so every control border exceeds WCAG 1.4.11 3:1 contrast against all button surfaces, converted transfer overlays into native keyboard-dismissible `<button>` controls, added unique document titles plus `.sr-only` `<h1>` landmarks, and ensured full `aria-label` coverage in icon-only strip widths.

### Fixed
- **Clean Hub Restart Without `EADDRINUSE`:** Waited for async socket teardown and `server.close()` completion before re-binding `127.0.0.1:8099`, and wired `.is-offline` / `.is-hub-offline` classes so the one-click Restart pill stays reachable inside AE Micro Strip.
- **Instant GIF Overlay Caching:** Replaced per-trigger `?t=Date.now()` cache busting with file `mtimeMs`-based versioning (`?v=`) so large animated GIF overlays render instantaneously from cache without repeated decode overhead while still refreshing immediately across both hosts when customized or reset.
- **Single-Threaded Host Queue & Polling Guards:** Serialized `evalHost()` ExtendScript calls in both panels and added in-flight guards to `pollIncomingEvents()` and `checkHub()` to prevent overlapping requests or corrupted AE Undo Groups.
- **Heavy Transfer Stability & Hygiene:** Raised `/push` and `/pull` HTTP timeouts to `60s`, streamed raw exported JSON strings directly without redundant parse/stringify cycles, guaranteed temporary payload cleanup inside `try/finally` blocks, and auto-closed the Settings drawer when resizing into Strip Mode (`<= 72px`).

## [1.2.2] - 2026-12-06
### Changed
- **Default Overlay GIFs Updated:** Replaced the built-in `transfer.gif` and `error.gif` (along with their `client/assets/defaults/` backups used by Settings Reset) with new animated GIF89a overlays.

## [1.2.1] - 2026-12-06
### Fixed
- **Gradient Ramp Alignment & Stroke Preservation:** Corrected `ADBE Ramp` layer-space coordinate offset (`+comp.width/2, +comp.height/2`) in After Effects and preserved solid/dashed strokes on gradient-filled shapes via a parented `[Stroke]` vector layer.
- **Pull Engine Geometry & Safety:** Fixed `PointType.SMOOTH` corrupting broken Bezier handles and Rounded Rectangle corners on AE-to-AI Pull, clamped 32-bpc HDR RGB values to `0..255`, added automatic fallback when Illustrator's active layer is locked/hidden, and added Layer Parenting matrix chains, scaled Stroke Widths, top-to-bottom AE paint precedence, and native `CompoundPathItem` grouping.
- **Group Opacity, Blend Modes & Object Transforms:** Propagated parent `GroupItem` opacity and blend modes to child layers during Push, and extracted `item.matrix` rotation, flip, and scale for rotated `TextFrame` and `PlacedItem` artwork.
- **AE Comp Resolution & Legacy Track Matte:** Removed silent fallback to arbitrary project compositions in `wlGetActiveComp()` and added legacy AE 17–22 `trackMatteType` + paired matte placement fallback when `setTrackMatte()` is unavailable.
- **Send to Ai Reliability & Shell Safety:** Upgraded `/events` handshake to a two-stage timeout (4s AI pickup + 20s import execution) with faster `800ms` AI polling, and replaced shell `cp.exec` in `openAssetsFolder()` with argument-safe `cp.execFile`.
- **PNG Export, Text Runs & UI Polish:** Filtered hidden items consistently in non-split PNG exports, truncated filenames before appending Split PNG sequence suffixes, normalized CRLF line endings with 1,000-char multi-run text support, fixed Settings drawer overflow at `160px` width, cleared stale status messages on drawer close, hardened GIF file descriptor cleanup, and added offline-safe bidirectional Language/Accent sync.

## [1.2.0] - 2026-12-06
### Added
- **Direct "Send to Ai" in After Effects:** Click **Send to Ai** directly in the AE panel to push selected Shape Layers into Illustrator via the local event queue.
- **Upgraded Pull Engine:** Added multi-layer Shape Layer pulling and automatic Bezier conversion for AE parametric **Rectangle** (with roundness), **Ellipse**, and **Polystar** shapes, including nested group and layer transforms.
- **Auto-Select & Smart Placement:** Pushed layers are now placed directly above the active selected layer in the AE timeline and automatically selected.
- **Shift+Push (Pre-comp):** Hold `Shift` while clicking **Push** to automatically wrap pushed layers and their track mattes into a Pre-comp.
- **Shift+PNG (Split PNG):** Hold `Shift` while clicking **PNG** to export each selected Illustrator item as its own transparent PNG layer.
- **PNG Scale `3x`:** Expanded PNG rasterization scale cycle to `1x / 2x / 3x`.
- **Layer Label Color Sync:** Automatically maps Illustrator layer colors to the nearest After Effects timeline label color.
- **In-Settings Custom GIF Picker & Reset:** Browse and replace `transfer.gif` or `error.gif` directly from Settings (backed up in `client/assets/defaults/` for instant Reset).
### Changed
- **Compact Tactile UI Redesign:** Removed the History Log from the AE panel, adopted tactile squircle controls with a recessed switch tray and 2px micro-LED active indicators, and trimmed default panel sizes (`248x176` AE, `248x192` AI).
- **Optically Aligned Host Icons:** Replaced `Ai` / `Ae` header text tags with cropped Illustrator and After Effects app icons aligned to the `WingLord` wordmark ink centroid.
- **Clean Status Copy:** Removed technical port numbers from the UI so status reads `Live`, `No Comp`, or `Offline`.

## [1.1.1] - 2026-12-04
### Changed
- Merged separate `.ae` and `.ai` extensions into a single multi-host CEP bundle (`com.kresnadetea.winglord`) sharing one stylesheet and one `client/assets/` directory.

## [1.1.0] - 2026-12-03
### Added
- Redesigned WCAG AA dark UI with 4 synced accent themes, Berthold Akzidenz Grotesk BE Bold Extended vector wordmark, centered GIF89a transfer overlays, and snappy drawers.

## [1.0.10] - 2026-11-26
### Fixed
- Fixed AE active window focus glitch, hardened Gradient Fill transfer (`CompoundPathItem`, `SpotColor.tint`, `origin`/`matrix`/`rampPoint`), and added clean `beforeunload` CEP shutdown.
