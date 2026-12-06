# Changelog

All notable changes to **WingLord** are documented in this file.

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
