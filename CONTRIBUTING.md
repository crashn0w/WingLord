# Contributing to WingLord

Thank you for your interest in improving **WingLord**!

## Reporting Bugs

Please open an issue using the **Bug Report** template and include:
- Operating system (Windows / macOS)
- Adobe After Effects & Illustrator versions
- Exact error message shown in the panel status bar or Transfer Log
- Minimal steps to reproduce

## Development Notes

- ExtendScript host files (`host/ae.jsx` and `host/ai.jsx`) must stay **ES3-compatible** (`var`, `function`, no `let`/`const` or arrow functions).
- CEP client panels (`client/ae.js` and `client/ai.js`) run inside Chromium with Node.js enabled (`--enable-nodejs`, `--mixed-context`).
- After editing `CSXS/manifest.xml` or `.jsx` host scripts, restart After Effects / Illustrator to reload cleanly.
