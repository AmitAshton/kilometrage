#!/bin/sh
# Regenerates public/icons/*.png from scripts/icon.svg (macOS: uses sips).
# The maskable icon shrinks the glyph into the 80% safe zone.
set -e
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
sips -s format png scripts/icon.svg --out "$tmp/full.png" >/dev/null
sed 's|translate(512 580)|translate(512 580) scale(0.75)|; s|cx="512" cy="580" r="44"|cx="512" cy="580" r="33"|' \
  scripts/icon.svg >"$tmp/maskable.svg"
sips -s format png "$tmp/maskable.svg" --out "$tmp/maskable.png" >/dev/null
sips -z 180 180 "$tmp/full.png" --out public/icons/apple-touch-icon.png >/dev/null
sips -z 192 192 "$tmp/full.png" --out public/icons/icon-192.png >/dev/null
sips -z 512 512 "$tmp/full.png" --out public/icons/icon-512.png >/dev/null
sips -z 512 512 "$tmp/maskable.png" --out public/icons/icon-maskable-512.png >/dev/null
rm -r "$tmp"
