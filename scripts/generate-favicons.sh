#!/bin/sh
set -eu

# Run from the repository root. The icon is the m in assets/brand, drawn in the manner of the Carbon Software
# fold: white on cobalt, its folded-under stem fainter. The tab icon has rounded corners; the home-screen icon
# fills its square, as the system rounds that one itself.
command -v magick >/dev/null 2>&1 || {
  echo 'ImageMagick is required to regenerate the favicons.' >&2
  exit 1
}

tile=assets/brand/m-tile.svg
icon=assets/brand/m-icon.svg
for size in 16 32; do
  magick -background none -density 600 "$tile" -filter Lanczos -resize "${size}x${size}" -strip "public/favicon-${size}x${size}.png"
done
magick -background none -density 600 "$icon" -filter Lanczos -resize 180x180 -strip public/apple-touch-icon.png
magick -background none -density 600 "$tile" -filter Lanczos -define icon:auto-resize=48,32,16 -strip public/favicon.ico
