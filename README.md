# WingLord

A compact, zero-dependency Adobe CEP bridge between **Adobe Illustrator** and **Adobe After Effects**, packaged as a single unified multi-host extension (`com.kresnadetea.winglord`).

Developed by **kresnadetea**.

## Core Features

- **Push Vectors to Native Shape Layers:** Transfers paths, compound paths, fills, strokes, caps/joins, and dashed strokes.
- **Push as Image (1x / 2x / 3x):** Rasterizes complex Illustrator artwork into transparent PNGs saved automatically in your Assets Folder and placed at exact Comp coordinates.
- **High-Fidelity Editable Text:** Preserves font, size, fill/stroke colors, tracking, leading, baseline shift, horizontal/vertical scale, caps options, Superscript/Subscript, Auto-Kerning, Character Rotation, paragraph alignment, Area Text boxes, and mixed-style runs.
- **Alpha Track Matte (Clipping Masks):** Builds matte shape layers and links clipped children.
- **Gradient Fill & Blending Modes:** Converts supported Illustrator gradients into native After Effects gradient effects and maps blending modes.
- **Pull & Match Comp:** Pulls native AE Shape Layers back into Illustrator, including supported parametric shapes, or resizes your active artboard to match the active AE Composition.
- **Unified Multi-Host Bundle:** One CEP extension supports both Illustrator and After Effects.

## Showcase

<p align="center">
  <a href="./SHOWCASE.md">
    <img src="./winglord-showcase.png" width="100%" alt="WingLord — Adobe Illustrator to After Effects">
  </a>
</p>

## What's New in v1.3.0

- **Update Layer In-Place (`Alt + Push`):** Update vector paths, fills, strokes, and WingLord Gradient effects inside selected After Effects Shape Layer(s), or update Source Text on selected Text Layers, while preserving Transform keyframes, parenting, track mattes, timeline timing, and user effects. The visual geometry stays anchored to the previous layer center to prevent position jumps.
- **Create Comp from Artboard (`Shift + Match`):** Create and open a new After Effects Composition using the active Illustrator Artboard's name and dimensions, even when After Effects has no active composition. Choose synced default **Comp FPS** (`24 / 25 / 30 / 60`) and **Comp Duration** (`5s / 10s / 15s / 30s`) in Settings.
- **Push Text as Editable Shapes (`Cmd/Ctrl + Push`):** Non-destructively duplicate selected Illustrator text, outline the duplicate, and transfer its glyphs as native AE Shape Layers while respecting Split Layers, fills, strokes, and gradients. The original Illustrator text remains editable.
- **Live Modifier Preview:** Hold `Shift`, `Alt`, or `Cmd/Ctrl` to preview shortcut modes (`Pre-comp`, `Update`, `Outline`, and `Create Comp`) on the Illustrator panel buttons and micro-bar hints. The preview resets when the panel loses focus.

## What's New in v1.2.4

- **Vector Gradient Opacity (Solid-to-Transparent):** Push Illustrator linear and radial gradients with transparent stops (`0%` to `100%` opacity) straight into a single editable After Effects Shape Layer without rasterizing to PNG, complete with path-centered effect coordinates that move and scale with the layer.
- **2D Dock & Strip Mode Polish:** Square and tall docked panels (`>= 150px` tall) now stay cleanly stacked in 2 rows, Wide Bar mode activates strictly on wide-and-short docks (`89px` to `149px` tall), and Strip Mode activates smoothly at `<= 88px` height across both After Effects and Illustrator.

## What's New in v1.2.3

- **Reicon Filled Iconography & Dual-State Toggles:** Upgraded all UI icons to curated Reicon Filled SVGs (MIT) with interactive ON/OFF icon swaps for both **Split Layers** and **Include Hidden**, plus unified **Pull** / **Send to Ai** direction cues.
- **Full Strip & Micro-Strip Docking (AE + AI):** Both After Effects and Illustrator panels now reflow cleanly down to `50px` height across Full Strip, Compact Strip, Micro Strip (`180x52`), and `160x50` minimum bounds.
- **Runtime & Transfer Stability:** Added serialized ExtendScript queues, `60s` heavy-transfer timeouts with raw JSON streaming, clean async Hub restarts, `mtime`-cached instant GIF overlays, guaranteed temp-file cleanup, and auto-closing Settings drawers in Strip Mode.

## What's New in v1.2.2

- **Compact Tactile Redesign (Overlord-Inspired):** Removed the passive History Log from After Effects, tightened panel footprints (`248x176` AE, `248x192` AI), introduced tactile squircle controls with a recessed switch tray and 2px micro-LED active indicators, and replaced host text badges with optically aligned Adobe Illustrator and After Effects app icons.
- **Clean Status Bar:** Removed technical port numbers from the interface; the AE panel simply reads `Live`, `No Comp`, or `Offline` (with a one-click Restart recovery pill when offline).
- **Direct "Send to Ai" from After Effects:** Send selected AE Shape Layers straight to Illustrator directly from the AE panel without switching windows first.
- **Upgraded Pull Engine (Multi-Layer + Parametric Shapes):** Pull multiple selected Shape Layers at once and automatically convert AE parametric **Rectangle** (with roundness), **Ellipse**, and **Polystar** shapes plus group/layer transforms into native Illustrator Bezier paths.
- **Auto-Select & Smart Placement:** Pushed layers automatically land directly above your active selected layer in AE and are selected immediately for keyframing.
- **Power Shortcuts (`Shift + Click`):**
  - `Shift + Push`: Automatically wraps all pushed layers (including Track Mattes) into a named **Pre-comp**.
  - `Shift + PNG`: Exports each selected Illustrator item as an individual transparent **Split PNG** layer.
- **PNG Scale `1x / 2x / 3x` & Layer Label Color Sync:** Cycle PNG rasterization up to `3x` and automatically match Illustrator layer colors to the closest After Effects timeline label color.
- **One-Click Custom GIF Picker & Reset:** Replace `transfer.gif` or `error.gif` directly from **Settings** or restore the bundled defaults with **Reset**.
- **v1.2.1 Reliability Fixes:** Improved gradient-ramp alignment and stroke preservation, AE-to-AI geometry and parenting, composition resolution selection, legacy track-matte compatibility, Send to AI reliability, PNG export, text runs, and UI/language synchronization.

## Requirements

- **Adobe After Effects** CC 2020 (17.0) or newer
- **Adobe Illustrator** CC 2020 (24.0) or newer
- Windows or macOS

## Installation

### macOS

1. Fully quit **Adobe After Effects** and **Adobe Illustrator**.
2. Extract `WingLord-v1.3.0.zip`.
3. Double-click `install-mac.command`. If macOS blocks it, open Terminal in the extracted folder and run `chmod +x install-mac.command && ./install-mac.command`.
4. Reopen After Effects and Illustrator, then open **Window > Extensions > WingLord**.

### Windows

1. Fully quit **Adobe After Effects** and **Adobe Illustrator**.
2. Extract `WingLord-v1.3.0.zip`.
3. Run `install-win.bat`.
4. Reopen After Effects and Illustrator, then open **Window > Extensions > WingLord**.

## Repository Structure

```text
WingLord/
├── .github/
│   └── ISSUE_TEMPLATE/
│       ├── bug_report.md
│       └── feature_request.md
├── .gitignore
├── com.kresnadetea.winglord/
│   ├── CSXS/manifest.xml
│   ├── client/
│   │   ├── assets/
│   │   │   ├── defaults/
│   │   │   │   ├── transfer.gif
│   │   │   │   └── error.gif
│   │   │   ├── ae-icon.png
│   │   │   ├── ai-icon.png
│   │   │   ├── transfer.gif
│   │   │   └── error.gif
│   │   ├── ae.html
│   │   ├── ae.js
│   │   ├── ai.html
│   │   ├── ai.js
│   │   └── styles.css
│   └── host/
│       ├── ae.jsx
│       └── ai.jsx
├── install-mac.command
├── install-win.bat
├── uninstall-mac.command
├── uninstall-win.bat
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── README.md
├── SHOWCASE.md
└── winglord-showcase.png
```

## License

MIT License. See [LICENSE](LICENSE) for details.
