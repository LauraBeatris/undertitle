#!/bin/bash
# Captures the real app's windows for the store screenshots into capture/raw/, then render.mjs
# lays them out. Run it again when the app's look changes:
#
#   app/tools/run.sh          (or build app/build some other way first)
#   app/store/capture.sh
#   node app/store/render.mjs
#
# What it does, on this Mac's real screen (takes about a minute; leave the mouse alone):
#  - saves Undertitle's settings, restarts it with setup not done, so the welcome window opens;
#  - opens a throwaway Chrome profile on capture/night-train-video.html (the invented show
#    "Night Train", drawn on a canvas) and floats it in picture-in-picture;
#  - drags the floating window to a fixed place and size with the real pointer;
#  - plays lines with tools/fake-extension.mjs, so the welcome window ticks both steps;
#  - grabs only Undertitle's windows and the floating video (capture/grab.swift), never the
#    rest of the screen;
#  - puts Undertitle's settings back and relaunches the app that was running before.
#
# The terminal needs Screen Recording and Accessibility permission. Nothing here touches a
# real browser profile or a real streaming service.
set -euo pipefail
cd "$(dirname "$0")"
STORE=$PWD
APP_DIR=$(cd .. && pwd)
APP=${APP:-$APP_DIR/build/Build/Products/Debug/Undertitle.app}
RAW=$STORE/capture/raw
PORT=${PORT:-9444}
DOMAIN=app.undertitle.Undertitle
WORK=$(mktemp -d)
mkdir -p "$RAW"
[ -d "$APP" ] || { echo "No app at $APP. Build it first (app/tools/run.sh)."; exit 1; }

g() { swift "$STORE/capture/grab.swift" "$@"; }
fake() { node "$APP_DIR/tools/fake-extension.mjs" "$@"; }
stop_fake() { pkill -INT -f "tools/fake-extension.mjs" 2>/dev/null || true; sleep 0.8; }

# Undertitle's settings and whichever copy was running, to put back at the end.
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

# A fresh start: setup not done, the default size, so the welcome window opens by itself.
pkill -x Undertitle 2>/dev/null || true
sleep 0.7
defaults write "$DOMAIN" setup.extensionConnected -bool false
defaults write "$DOMAIN" setup.lineShown -bool false
defaults delete "$DOMAIN" setup.seen 2>/dev/null || true
defaults write "$DOMAIN" textSize medium
defaults write "$DOMAIN" isEnabled -bool true
open "$APP"

# The picture: a throwaway Chrome profile, floated in picture-in-picture over DevTools.
open -na "Google Chrome" --args --user-data-dir="$WORK/chrome" --remote-debugging-port="$PORT" \
  --no-first-run --no-default-browser-check --window-position=60,80 --window-size=900,600 \
  "file://$STORE/capture/night-train-video.html"
for _ in $(seq 40); do curl -s "localhost:$PORT/json" | grep -q night-train-video && break; sleep 0.25; done
CHROME_PID=$(pgrep -f "user-data-dir=$WORK/chrome" | head -1)
sleep 1.5
node "$APP_DIR/tools/pip-harness/cdp.mjs" "$PORT" pip sleep=1200 >/dev/null

# Puts the floating window's top left at $1,$2 and makes it $3×$4 points: drag it by its
# picture to move it, then by its bottom-right corner to size it.
place() {
  local x y w h
  read -r x y w h <<< "$(g frame pip)"
  g drag $((x + w / 4)) $((y + h / 4)) $(($1 + w / 4)) $(($2 + h / 4)) >/dev/null
  sleep 0.6
  read -r x y w h <<< "$(g frame pip)"
  g drag $((x + w - 1)) $((y + h - 1)) $((x + $3 - 1)) $((y + $4 - 1)) >/dev/null
  sleep 0.8
  read -r x y w h <<< "$(g frame pip)"
  [ "$w" = "$3" ] && [ "$h" = "$4" ] || { echo "floating window is ${w}x${h}, wanted $3x$4"; exit 1; }
}

: > "$WORK/meta"
grab() { g "$@" | tee -a "$WORK/meta" | grep -v '^meta' || true; }

# 1. Large, with a two-speaker line: the hero, the welcome window ticked, and the menu.
place 400 300 720 405
fake --size 720x405 --hold '— Did you hear that?\n— It’s only the rain.' > "$WORK/fake-large.log" 2>&1 &
sleep 2.5
grab pip "$RAW/pip-large.png"
grab window "Set up" "$RAW/setup.png"
osascript -e 'tell application "System Events" to tell process "Undertitle" to click menu bar item 1 of menu bar 2' >/dev/null
sleep 1.2
grab menu "$RAW/menu.png"
osascript -e 'tell application "System Events" to key code 53'
stop_fake

# 2. Smaller and somewhere else, with an earlier line: where the window was.
place 200 160 480 270
fake --size 480x270 --hold 'The last train leaves at ten past two.' > "$WORK/fake-small.log" 2>&1 &
sleep 2.5
grab pip "$RAW/pip-small.png"
stop_fake

# 3. The scene played for a few lines, to show what crosses the connection.
fake --size 720x405 > "$WORK/fake-scene.log" 2>&1 &
sleep 7
stop_fake

# What render.mjs needs besides the images: each capture's size, and the frames as sent.
node - "$WORK/meta" "$WORK/fake-scene.log" "$RAW" <<'EOF'
const fs = require('node:fs');
const [meta, log, raw] = process.argv.slice(2);
const sizes = {};
for (const l of fs.readFileSync(meta, 'utf8').split('\n')) {
  const [tag, name, fw, fh, iw, ih] = l.split(' ');
  if (tag === 'meta') sizes[name] = { w: +fw, h: +fh, imageW: +iw, imageH: +ih };
}
const frames = fs.readFileSync(log, 'utf8').split('\n').filter((l) => l.includes(' → ')).map((l) => JSON.parse(l.split(' → ')[1]));
// Every kind of message, once: hello, pip, the first few lines (a clear among them), and the keep-alive.
const shown = [...frames.filter((f) => f.type !== 'line').slice(0, 2), ...frames.filter((f) => f.type === 'line').slice(0, 4), { type: 'ping' }];
fs.writeFileSync(`${raw}/sizes.js`, `// Written by capture.sh. Sizes in points.\nwindow.SIZES = ${JSON.stringify(sizes, null, 2)};\n`);
fs.writeFileSync(`${raw}/frames.js`, `// Written by capture.sh from tools/fake-extension.mjs's log: the frames exactly as sent.\nwindow.FRAMES = ${JSON.stringify(shown, null, 2)};\n`);
console.log('wrote sizes.js and frames.js');
EOF
echo "Captured into $RAW. Now: node $STORE/render.mjs"
