# Undertitle for Mac

A menu-bar-only app. The browser extension sends it the player's subtitle line over a local
WebSocket; the app finds the browser's picture-in-picture window and keeps a click-through
Liquid Glass strip over its foot, showing exactly that line.

No Dock icon, no main window, no account. It asks for no permissions: no Screen Recording,
no Accessibility.

## Requirements

- macOS 26 or later, Xcode 27 (Swift 6.4)
- XcodeGen: `brew install xcodegen`
- Node 22 or later, for the test scripts only

## Build and run

The Xcode project is generated from `project.yml` and is not checked in.

```bash
cd app
xcodegen
xcodebuild -project Undertitle.xcodeproj -scheme Undertitle -derivedDataPath build build
open build/Build/Products/Debug/Undertitle.app
```

`tools/run.sh` does all of that and restarts the app if it is already running. Launch it with
`open`, not by running the binary from a terminal: through LaunchServices the app runs
sandboxed with its own permissions, which is what users get.

The app is signed to run locally (ad hoc, no team). Release signing is not set up here.

A screen-with-a-line glyph appears in the menu bar. The menu has the on/off switch, the text
size, and what the app can see: whether the extension is connected and whether a video is
floating.

To watch what it is doing:

```bash
/usr/bin/log stream --level debug --predicate 'subsystem == "app.undertitle.Undertitle"'
```

Categories: `server` (connections), `frames` (each frame, never the subtitle text), `tracker`
(finding the window), `geometry` (the window's frame against the strip's, in AppKit screen
points).

## Tests

```bash
xcodebuild -project Undertitle.xcodeproj -scheme Undertitle -derivedDataPath build test
```

Swift Testing, 51 tests, for the parts with no window server in them: frame decoding, the
`Origin` rule, the protocol's rules including the 45 s timeout, the picture-in-picture
heuristic, coordinate conversion, strip layout and the polling policy. The test bundle
compiles `Undertitle/Core` itself and has no host app, so running the tests never launches
the app or takes its port.

## Trying it without the extension

Two things are needed: a real picture-in-picture window, and something speaking the protocol.

**1. A picture-in-picture window.** `tools/pip-harness` opens one in a throwaway browser
profile: a local page that plays a canvas as a video, driven over the DevTools protocol.
Never point it at a real profile.

```bash
open -na "Google Chrome" --args --user-data-dir="$(mktemp -d)" --remote-debugging-port=9333 \
  --no-first-run --no-default-browser-check "file://$PWD/tools/pip-harness/video.html"
node tools/pip-harness/cdp.mjs 9333 pip
```

More steps for `cdp.mjs`: `aspect=960x720` (the window resizes to 4:3), `exitpip`, `docpip`
and `docclose` (a document picture-in-picture window), `sleep=1000`.

**2. The fake extension.** It connects with `Origin: chrome-extension://test`, as the
extension's service worker would, and plays lines from the invented show "Night Train".

```bash
node tools/fake-extension.mjs                    # the scene once: one row, two rows, a long line, gaps
node tools/fake-extension.mjs --loop             # keep replaying it
node tools/fake-extension.mjs --hold "A line"    # one line until Ctrl-C (\n for a second row)
node tools/fake-extension.mjs --size 640x360     # the window size the "page" reports
node tools/fake-extension.mjs --silent 60        # then say nothing: the app closes it at 45 s
node tools/rejected-origin.mjs                   # web origins and no origin must be refused
```

The strip should sit 18 pt above the foot of the floating window, follow it when it moves or
resizes, fade while the pointer is over the window, and go away on `pip` false, on
disconnect, when the window closes, and after 45 s of silence.

## How it works

```
Undertitle/
  Core/        pure values and rules, no AppKit; everything here is unit tested
    Frame.swift         protocol v1 frames and the Origin rule
    Hub.swift           who is connected, whose video floats, the current line, the 45 s rule
    PiPHeuristic.swift  recognising the picture-in-picture window in the window list
    Geometry.swift      window-server coordinates to AppKit's
    StripLayout.swift   the three sizes, the inset, the width cap, the corner radius
    Tuning.swift        fade timings and the polling policy
  Server/      the WebSocket listener (Network.framework)
  PiP/         reading the window list, and the tracker
  Strip/       the panel and the glass
  Menu/        the menu bar menu
  AppModel.swift        ties the socket, the tracker, the strip and the settings together
```

**The socket.** `ws://127.0.0.1:38917`, bound to loopback. The `Origin` header is checked
during the WebSocket handshake: anything that doesn't start with `chrome-extension://` is
refused before a socket opens. The protocol itself is described in `../docs/protocol.md`.

**Finding the window.** When the extension says a video is floating, the app reads the window
list once and picks the browser window that floats above normal windows (layer 3), is
video-shaped and small. If there are several, the size the page reported decides. Titles are
never read, which is why no Screen Recording permission is needed.

**Following it.** That one window is then polled by id: ten times a second at rest, and at
the display's refresh rate while its frame is changing or a mouse button is down over it. The
pointer's position is checked thirty times a second, which costs next to nothing. If the
window disappears the strip goes at once and the app looks again; the window comes back with
the same id when the video floats again.

**The strip.** A borderless, non-activating panel that ignores the mouse, at the window's own
level and ordered directly above it, on every Space. It is the same size as the window; the
glass is laid out at its foot. Clear Liquid Glass with a dark veil under white type: regular
glass re-renders whenever the picture behind it changes brightness, which over video cost
about 5% of a core, against about 0.5% this way.

## Not built yet

Onboarding, a settings window, launch at login, the App Store purchase and metadata.
