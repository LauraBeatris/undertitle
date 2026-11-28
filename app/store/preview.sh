#!/bin/bash
# Records the Mac App Store App Preview: a real screen recording of the app, encoded to
# Apple's spec (1920×1080, 30 fps, H.264, stereo AAC, 15 to 30 seconds).
#
#   app/tools/run.sh          (or build app/build some other way first)
#   app/store/preview.sh      writes app/store/app-preview-1.mp4 (about a minute; hands off the mouse)
#
# It records only the throwaway Chrome's windows and Undertitle's windows (capture/record.swift),
# over the site's plain background, so nothing else on the screen gets in. The beats:
#   0 s   "Night Train" plays in a Chrome app window
#   2 s   it pops out into picture-in-picture; lines start on the strip under it
#   7 s   the floating window is dragged across: the strip follows
#   10 s  it's resized by its corner: the strip follows
#   13 s  the pointer rests on it: the strip fades, so the window's own buttons work
#   16 s  the pointer leaves; lines carry on to the end at 22 s
# Like capture.sh, it saves Undertitle's settings and puts them back afterwards. The terminal
# needs Screen Recording and Accessibility permission.
set -euo pipefail
cd "$(dirname "$0")"
STORE=$PWD
APP_DIR=$(cd .. && pwd)
APP=${APP:-$APP_DIR/build/Build/Products/Debug/Undertitle.app}
OUT=${OUT:-$STORE/app-preview-1.mp4}
PORT=${PORT:-9444}
DOMAIN=app.undertitle.Undertitle
WORK=$(mktemp -d)
# The recorded region, in screen points: 1280×720, the bottom-right of the screen, where
# Chrome first puts its floating window.
read -r SW SH <<< "$(osascript -l JavaScript -e 'ObjC.import("AppKit"); const f = $.NSScreen.mainScreen.frame; `${f.size.width} ${f.size.height}`')"
RW=1280; RH=720; RX=$((SW - RW)); RY=$((SH - RH))
[ -d "$APP" ] || { echo "No app at $APP. Build it first (app/tools/run.sh)."; exit 1; }

g() { "$WORK/grab" "$@"; }
stop_fake() { pkill -INT -f "tools/fake-extension.mjs" 2>/dev/null || true; sleep 0.5; }

PREVIOUS=$(pgrep -lf "Undertitle.app/Contents/MacOS/Undertitle" | head -1 | sed -E 's|^[0-9]+ (.*Undertitle\.app)/.*|\1|' || true)
defaults export "$DOMAIN" "$WORK/prefs.plist" 2>/dev/null || true
CHROME_PID=""
restore() {
  stop_fake
  [ -n "$CHROME_PID" ] && kill "$CHROME_PID" 2>/dev/null || true
  pkill -x Undertitle 2>/dev/null || true
  sleep 0.7
  if [ -s "$WORK/prefs.plist" ]; then defaults import "$DOMAIN" "$WORK/prefs.plist"; fi
  [ -n "$PREVIOUS" ] && open "$PREVIOUS" || true
  rm -rf "$WORK"
  echo "Undertitle's settings restored${PREVIOUS:+, $PREVIOUS relaunched}."
}
trap restore EXIT

# The recorder and the pointer helper, compiled: the interpreter takes a second or two to start,
# which would throw the beats off.
swiftc -O -o "$WORK/record" "$STORE/capture/record.swift" 2>/dev/null
swiftc -O -o "$WORK/grab" "$STORE/capture/grab.swift" 2>/dev/null

# Undertitle as someone set up would have it: setup done, so no welcome window; the default size.
pkill -x Undertitle 2>/dev/null || true
sleep 0.7
defaults write "$DOMAIN" setup.seen -bool true
defaults write "$DOMAIN" setup.extensionConnected -bool true
defaults write "$DOMAIN" setup.lineShown -bool true
defaults write "$DOMAIN" textSize medium
defaults write "$DOMAIN" isEnabled -bool true
open "$APP"

# The player: "Night Train" in a Chrome app window (no address bar, so no file path on screen).
CX=$((RX + 70)); CY=$((RY + 60))
open -na "Google Chrome" --args --user-data-dir="$WORK/chrome" --remote-debugging-port="$PORT" \
  --no-first-run --no-default-browser-check --window-position="$CX,$CY" --window-size=860,520 \
  --app="file://$STORE/capture/night-train-video.html?player"
for _ in $(seq 40); do curl -s "localhost:$PORT/json" | grep -q night-train-video && break; sleep 0.25; done
CHROME_PID=$(pgrep -f "user-data-dir=$WORK/chrome" | head -1)
UT_PID=$(pgrep -x Undertitle | head -1)
g move 8 400 8 401 0.1 >/dev/null
sleep 2.5

"$WORK/record" "$WORK/raw.mov" 23 "$RX" "$RY" "$RW" "$RH" "$CHROME_PID" "$UT_PID" &
REC=$!
sleep 2.5

# Pop out, and lines.
node "$APP_DIR/tools/pip-harness/cdp.mjs" "$PORT" pip >/dev/null
node "$APP_DIR/tools/fake-extension.mjs" --size 316x178 --loop > "$WORK/fake.log" 2>&1 &
sleep 5.5

# Drag it up and left, then make it bigger by its corner.
read -r x y w h <<< "$(g frame pip)"
g drag $((x + w / 3)) $((y + h / 3)) $((RX + 470 + w / 3)) $((RY + 150 + h / 3)) 1.4 >/dev/null
sleep 2.2
read -r x y w h <<< "$(g frame pip)"
g drag $((x + w - 1)) $((y + h - 1)) $((x + 640 - 1)) $((y + 360 - 1)) 1.4 >/dev/null
sleep 2

# Rest the pointer on the window (the strip fades), then leave.
read -r x y w h <<< "$(g frame pip)"
g move $((RX + RW - 40)) $((RY + RH - 40)) $((x + w * 3 / 4)) $((y + h / 3)) 0.8 >/dev/null
sleep 2
g move $((x + w * 3 / 4)) $((y + h / 3)) $((RX + RW - 30)) $((RY + RH - 30)) 0.8 >/dev/null
g move 8 400 8 401 0.05 >/dev/null
wait "$REC"
stop_fake

# To App Store spec: constant 30 fps, 1920×1080, H.264 High 4.0 near 11 Mbps, and a silent
# stereo AAC track at 256 kbps and 48 kHz (Apple asks for stereo audio). 22 s from 0.5 s in.
ffmpeg -v error -y -ss 0.5 -i "$WORK/raw.mov" -f lavfi -i anullsrc=r=48000:cl=stereo -t 22 \
  -map 0:v -map 1:a -vf "fps=30,scale=1920:1080:flags=lanczos,format=yuv420p" \
  -c:v libx264 -profile:v high -level 4.0 -preset slow -b:v 11M -maxrate 12M -bufsize 24M \
  -c:a aac -b:a 256k -ar 48000 -ac 2 -movflags +faststart "$OUT"
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,avg_frame_rate,channels,sample_rate -of compact "$OUT"
echo "Wrote $OUT"
