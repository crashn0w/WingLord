#!/bin/bash
set -e
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
EXT_DIR="$HOME/Library/Application Support/Adobe/CEP/extensions"
echo "=========================================="
echo " Installing WingLord v1.1.1 (macOS)"
echo "=========================================="
mkdir -p "$EXT_DIR"
rm -rf "$EXT_DIR/com.kresnadetea.winglord.ae" "$EXT_DIR/com.kresnadetea.winglord.ai" "$EXT_DIR/com.kresnadetea.winglord"
cp -R "$SCRIPT_DIR/com.kresnadetea.winglord" "$EXT_DIR/"
for v in 9 10 11 12 13 14 15 16; do
  defaults write "com.adobe.CSXS.$v" PlayerDebugMode 1 >/dev/null 2>&1 || true
done
rm -rf "$HOME/Library/Caches/CSXS/cep_cache" 2>/dev/null || true
killall cfprefsd 2>/dev/null || true
echo ""
echo "WingLord v1.1.1 installed successfully!"
echo "Legacy separate bundles (if any) were cleaned up automatically."
echo "Please restart Adobe After Effects and Adobe Illustrator."
echo "Open via: Window > Extensions > WingLord"
read -n 1 -s -r -p "Press any key to close..."
