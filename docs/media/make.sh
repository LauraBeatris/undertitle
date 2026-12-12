#!/bin/bash
# Cuts the pictures in the root README from the store's own, which are made from the real app
# (app/store/capture.sh, render.mjs and preview.sh). Run it again after those change.
#
#   docs/media/make.sh      writes floating.png, menu.png, private.png, preview.webp and mark.svg here
#
# A store screenshot is 2880×1800 with a headline. The README wants only the picture under the
# headline, smaller, with see-through rounded corners, so it sits on GitHub's light page and its
# dark one alike. The store files themselves are left as they are: they're what gets uploaded.
#
# GitHub doesn't play a video file from a README, so the App Preview becomes an animated WebP:
# all 22 seconds of it, at 15 frames a second and 1280×720. The same thing as a GIF came to 7 MB
# at a smaller size, with hard corners.
#
# Needs ffmpeg, and img2webp (`brew install webp`).
set -euo pipefail
cd "$(dirname "$0")"
OUT=$PWD
ROOT=$(cd ../.. && pwd)
STORE=$ROOT/app/store
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

# A white rounded rectangle on black, soft at the edge, to become a picture's alpha.
#   mask <file> <width> <height> <radius>
mask() {
  local r=$4
  ffmpeg -v error -y -f lavfi -i "color=black:s=${2}x${3},format=gray,geq=lum='255*clip($r+0.5-hypot(max(max($r-X-0.5,X+0.5-(W-$r)),0),max(max($r-Y-0.5,Y+0.5-(H-$r)),0)),0,1)'" \
    -frames:v 1 "$1"
}

# A piece of a store screenshot, its corners rounded, scaled down to a width.
#   cut <screenshot> <x> <y> <width> <height> <radius> <output width> <name>
cut() {
  mask "$WORK/mask.png" "$4" "$5" "$6"
  ffmpeg -v error -y -i "$STORE/$1" -i "$WORK/mask.png" \
    -filter_complex "[0]crop=$4:$5:$2:$3,format=rgba[c];[1]format=gray[m];[c][m]alphamerge,scale=$7:-1:flags=lanczos" \
    -frames:v 1 -pred mixed -compression_level 9 "$OUT/$8"
  echo "wrote $8"
}

# The numbers come from app/store/stage.html, which lays a shot out at 1440×900 and renders it at
# twice that. The wall the windows sit on is at 160, 212, 1120×640 with a 28 pt radius.
cut screenshot-1-floating.png 320 424 2240 1280 56 1680 floating.png
# The wall's top right corner: the menu bar and the menu under it, at the size it is on screen.
cut screenshot-4-menu.png 1920 424 640 700 56 640 menu.png
# The card of frames, with the hairline around it. Its height follows the frames it lists
# (app/store/capture/raw/frames.js): if that list changes, measure the card again.
cut screenshot-5-private.png 478 446 1924 1126 46 1520 private.png

# The App Preview, frame by frame, then as one animated WebP that loops. A key frame at least
# every 17 frames keeps the plain background clean after a window has moved across it.
mask "$WORK/mask.png" 1280 720 32
ffmpeg -v error -y -i "$STORE/app-preview-1.mp4" -i "$WORK/mask.png" \
  -filter_complex "[0:v]fps=15,scale=1280:720:flags=lanczos,format=rgba[v];[1]format=gray[m];[v][m]alphamerge" \
  "$WORK/f%04d.png"
img2webp -loop 0 -kmin 9 -kmax 17 -lossy -q 80 -m 4 -d 67 "$WORK"/f*.png -o "$OUT/preview.webp" > /dev/null
echo "wrote preview.webp"

# The mark, as the site has it.
cp "$ROOT/site/app/icon.svg" "$OUT/mark.svg"
echo "wrote mark.svg"

ls -l "$OUT" | awk 'NR > 1 { printf "%8.0f KB  %s\n", $5 / 1024, $NF }'
