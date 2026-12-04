#!/bin/bash
set -e
EXT_DIR="$HOME/Library/Application Support/Adobe/CEP/extensions"
echo "Removing WingLord CEP extension..."
rm -rf "$EXT_DIR/com.kresnadetea.winglord" "$EXT_DIR/com.kresnadetea.winglord.ae" "$EXT_DIR/com.kresnadetea.winglord.ai"
rm -rf "$HOME/Library/Caches/CSXS/cep_cache" 2>/dev/null || true
echo "WingLord has been uninstalled. Please restart After Effects and Illustrator."
read -n 1 -s -r -p "Press any key to close..."
