# WingLord

A fast, zero-dependency CEP bridge between **Adobe Illustrator** and **Adobe After Effects** powered by a local HTTP hub (`127.0.0.1:8099`).

Developed by **kresnadetea**.

## What's New in v1.1.1

- **Unified Single CEP Bundle:** Merged `com.kresnadetea.winglord.ae` and `com.kresnadetea.winglord.ai` into a single multi-host extension (`com.kresnadetea.winglord`) with one `CSXS/manifest.xml`, one shared `styles.css`, and a single shared `client/assets/` source for `transfer.gif` and `error.gif`.
- **Automatic Legacy Cleanup:** Running `install-mac.command` or `install-win.bat` automatically removes older separate `.ae` / `.ai` extension folders so there are no duplicate menu entries.
- **Redesigned Studio UI (v1.1.x):** High-contrast dark workspace with 4 synced accent themes (*Kinetic Lime*, *AE Violet*, *AI Amber*, *Studio White*), **Berthold Akzidenz Grotesk BE Bold Extended** vector wordmark, centered GIF transfer overlays, direct `1x / 2x` PNG scale toggle, categorized Transfer Log, and snappy spring drawers.

## Showcase

<p align="center">
  <a href="https://github.com/user-attachments/assets/b25bc8e6-a908-47bd-a856-eaf5d3adadb8">
    <img src="./winglord-showcase.png" width="520" alt="Watch the WingLord showcase">
  </a>
</p>

## Core Transfer Features

- **Push Vectors to Native Shape Layers:** Transfers paths, compound paths, fills, strokes, caps/joins, and dashed strokes.
- **Push as Image (1x / 2x):** Rasterizes complex Illustrator artwork into transparent PNGs saved automatically in your Assets Folder and placed at exact Comp coordinates.
- **High-Fidelity Editable Text:** Preserves font, size, fill/stroke colors, tracking, leading, baseline shift, horizontal/vertical scale, All Caps / Small Caps (`fontCapsOption`), Superscript/Subscript, Auto-Kerning, Character Rotation, paragraph alignment/indentation, Area Text boxes, and mixed-style runs (AE 24.3+).
- **Alpha Track Matte (Clipping Masks):** Automatically builds disabled `[Matte]` shape layers and links clipped children via `setTrackMatte`.
- **Gradient Fill & Blending Modes:** Converts linear/radial gradients (including `CompoundPathItem`, `SpotColor` tint, `origin`, `matrix`, and `rampPoint`) to native AE **Gradient Ramp** effects and maps all 15 blending modes.
- **Pull & Match Comp:** Pull native AE Shape Layers back into Illustrator or resize your active artboard to match the active AE Composition.

## Requirements

- **Adobe After Effects** CC 2020 (17.0) or newer
- **Adobe Illustrator** CC 2020 (24.0) or newer
- Windows or macOS

## Installation

### Windows

1. Close **After Effects** and **Illustrator**.
2. Extract `WingLord-v1.1.1.zip`.
3. Run `install-win.bat` (cleans legacy bundles, enables `PlayerDebugMode`, clears stale `cep_cache`, and installs the unified extension).
4. Reopen **After Effects** and **Illustrator**, then open `Window > Extensions > WingLord`.

### macOS

1. Close **After Effects** and **Illustrator**.
2. Extract `WingLord-v1.1.1.zip`.
3. Double-click `install-mac.command` (or run `chmod +x install-mac.command && ./install-mac.command` in Terminal).
4. Reopen **After Effects** and **Illustrator**, then open `Window > Extensions > WingLord`.

## Customizing the Transfer Overlay GIF (Advanced)

Both Illustrator and After Effects now load animations from **one shared folder**:

1. Open **Settings** in either panel and click **Copy Path** under *Transfer GIF Overlay*.
2. Replace `transfer.gif` (and optionally `error.gif`) once inside:
   - `com.kresnadetea.winglord/client/assets/`
3. Reopen the panels (or restart AE/Illustrator) to load your custom animation in both apps.

## Repository Structure

```text
WingLord-v1.1.1/
├── com.kresnadetea.winglord/
│   ├── CSXS/
│   │   └── manifest.xml
│   ├── client/
│   │   ├── assets/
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

MIT License — see [LICENSE](LICENSE) for details.
