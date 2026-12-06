# Changelog

All notable changes to **WingLord** are documented in this file.

## [1.2.2] - 2026-12-06
### Added
- Added bundled baseline copies of `transfer.gif` and `error.gif` under `client/assets/defaults/` for the Settings reset workflow.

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
- **In-Settings Custom GIF Picker & Reset:** Browse and replace `transfer.gif` or `error.gif` directly from Settings, with a Reset control for the bundled defaults.
### Changed
- **Compact Tactile UI Redesign:** Removed the History Log from the AE panel, adopted tactile squircle controls with a recessed switch tray and 2px micro-LED active indicators, and trimmed default panel sizes (`248x176` AE, `248x192` AI).
- **Optically Aligned Host Icons:** Replaced `Ai` / `Ae` header text tags with cropped Illustrator and After Effects app icons aligned to the `WingLord` wordmark ink centroid.
- **Clean Status Copy:** Removed technical port numbers from the UI so status reads `Live`, `No Comp`, or `Offline`.

## [1.1.1] - 2026-12-04
### Changed
- **Unified Single CEP Bundle:** Merged `com.kresnadetea.winglord.ae` and `com.kresnadetea.winglord.ai` into a single multi-host bundle (`com.kresnadetea.winglord`) using host-targeted `<DispatchInfo Host="AEFT|ILST">` entries in `CSXS/manifest.xml`.
- **Single Source of Truth for Assets & CSS:** Eliminated duplicate copies of `transfer.gif`, `error.gif`, and `styles.css`; replacing a GIF in `com.kresnadetea.winglord/client/assets/` now updates both Illustrator and After Effects at once.
- **Installer Migration Cleanup:** Updated `install-mac.command`, `install-win.bat`, and uninstallers to automatically remove legacy `.ae` and `.ai` folders cleanly.

## [1.1.0] - 2026-12-03
### Added
- **Redesigned Panel UI:** High-contrast WCAG AA dark palette with 4 synced accent themes (*Kinetic Lime*, *AE Violet*, *AI Amber*, *Studio White*) across both Illustrator and After Effects panels.
- **Custom Wordmark:** Embedded vector wordmark in **Berthold Akzidenz Grotesk BE Bold Extended** in panel headers and About drawers.
- **Centered GIF Transfer Overlay:** Added bundled `transfer.gif` and `error.gif` animations shown over a dimmed panel scrim with a highlighted bottom status banner, plus click/Esc dismissal and `prefers-reduced-motion` support.
- **Advanced GIF Settings:** Added an ON/OFF toggle for the GIF overlay and a one-click **Copy Path** helper for manual GIF replacement inside `client/assets/`.
- **Direct 1x / 2x PNG Scale Button:** Split PNG action with instant 1x/2x scale switching directly in the main AI panel.
- **Categorized Transfer Log:** Added color-coded `VEC`, `PNG`, `PULL`, `SYS`, and `ERR` badges with subtle entry micro-animations in the AE panel.
- **Snappy Spring Drawers & Horizontal AI Strip:** Upgraded Settings/About drawer transitions and added ultra-compact horizontal strip layout for Illustrator.
### Changed
- Renamed After Effects panel menu & dock title from `WingLord (Hub)` to `WingLord`.
- Preserved 100% of the stable v1.0.10 ExtendScript transfer engine (`ae.jsx` and `ai.jsx`) untouched.

## [1.0.10] - 2026-11-26
### Fixed
- **AE Active Window Focus Glitch:** Removed `app.activeViewer.setActive()` from `wlGetActiveComp()` and disabled aggressive background `evalScript` polling so After Effects never steals focus to the Composition Viewer while docked.
- **Gradient Fill Transfer:** Isolated per-property gradient reads in `ai.jsx`, added `CompoundPathItem` fill/stroke ref scanning, `SpotColor.tint` support, `origin`/`matrix`/`rampPoint` calculation, and hardened `ADBE Ramp` application in `ae.jsx`.
- **Clean CEP Shutdown:** Added `beforeunload` cleanup (`server.close()` and `clearInterval`) to prevent Windows `CEPHtmlEngine.exe` exit errors.

## [1.0.9] - 2026-11-25
### Fixed
- **All Caps & Small Caps Text Import:** Switched to writable `td.fontCapsOption` for AE 24.0+, plus Superscript/Subscript, Auto-Kerning, Character Rotation, and mixed-style character runs (`characterRange`).

## [1.0.8] - 2026-11-24
### Changed
- Updated the Settings header icon to a 6-tooth mechanical gear icon.

## [1.0.7] - 2026-11-24
### Fixed
- Fixed `Host error: Error 24` in `ai.jsx`, hardened PNG output path resolution, and fixed Area Text anchor positioning.

## [1.0.0] - 2026-11-23
### Added
- Initial release of WingLord for Adobe Illustrator and After Effects.
