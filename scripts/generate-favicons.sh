#!/bin/sh
set -eu

# Run from the repository root. The icon is a cream "m_" in IBM Plex Mono on a cobalt square
# (public/image/favicon-source.png, 512x512), the same two inks as the site.
command -v magick >/dev/null 2>&1 || {
  echo 'ImageMagick is required to regenerate the favicons.' >&2
  exit 1
}

src=public/image/favicon-source.png
for size in 16 32; do
  magick "$src" -filter Lanczos -resize "${size}x${size}" -strip "public/favicon-${size}x${size}.png"
done
magick "$src" -filter Lanczos -resize 180x180 -strip public/apple-touch-icon.png
magick "$src" -filter Lanczos -define icon:auto-resize=48,32,16 -strip public/favicon.ico
