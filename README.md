# WingLord

A compact, zero-dependency Adobe CEP bridge between **Adobe Illustrator** and **Adobe After Effects**, packaged as a single unified multi-host extension (`com.kresnadetea.winglord`).

Developed by **kresnadetea**.

## What's New in v1.2.0

- **Compact Tactile Redesign (Overlord-Inspired):** Removed the passive History Log from After Effects, tightened panel footprints (`248x176` AE, `248x192` AI), introduced tactile squircle controls with a recessed switch tray and 2px micro-LED active indicators, and replaced host text badges with optically aligned Adobe Illustrator and After Effects app icons.
- **Clean Status Bar:** Removed technical port numbers from the interface; the AE panel simply reads `Live`, `No Comp`, or `Offline` (with a one-click Restart recovery pill when offline).
- **Direct "Send to Ai" from After Effects:** Send selected AE Shape Layers straight to Illustrator directly from the AE panel without switching windows first.
- **Upgraded Pull Engine (Multi-Layer + Parametric Shapes):** Pull multiple selected Shape Layers at once and automatically convert AE parametric **Rectangle** (with roundness), **Ellipse**, and **Polystar** shapes plus group/layer transforms into native Illustrator Bezier paths.
- **Auto-Select & Smart Placement:** Pushed layers automatically land directly above your active selected layer in AE and are selected immediately for keyframing.
- **Power Shortcuts (`Shift + Click`):**
  - `Shift + Push`: Automatically wraps all pushed layers (including Track Mattes) into a named **Pre-comp**.
  - `Shift + PNG`: Exports each selected Illustrator item as an individual transparent **Split PNG** layer.
- **PNG Scale `1x / 2x / 3x` & Layer Label Color Sync:** Cycle PNG rasterization up to `3x` and automatically match Illustrator layer colors to the closest After Effects timeline label color.
- **One-Click Custom GIF Picker & Reset:** Replace `transfer.gif` or `error.gif` directly from **Settings** (shared across both AI and AE inside the single bundle) or restore the built-in animations with **Reset**.

## Installation

### macOS

1. Fully quit **Adobe After Effects** and **Adobe Illustrator**.
2. Extract `WingLord-v1.2.2.zip`.
3. Double-click `install-mac.command` (cleans legacy separate bundles, enables `PlayerDebugMode`, clears `cep_cache`, and installs `com.kresnadetea.winglord`).
4. Reopen After Effects and Illustrator, then open `Window > Extensions > WingLord`.

### Windows

1. Fully quit **Adobe After Effects** and **Adobe Illustrator**.
2. Extract `WingLord-v1.2.2.zip`.
3. Run `install-win.bat`.
4. Reopen After Effects and Illustrator, then open `Window > Extensions > WingLord`.

## Repository Structure

```text
WingLord-v1.2.2/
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
└── README.md
```

## License

MIT License. See [LICENSE](LICENSE) for details.
