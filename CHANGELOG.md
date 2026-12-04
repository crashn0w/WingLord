# Changelog

All notable changes to **WingLord** are documented in this file.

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
