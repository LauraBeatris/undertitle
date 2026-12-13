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

The app is signed to run locally (ad hoc, no team). Releases are signed with Developer ID and
notarized by `tools/release.sh`; see `../docs/releasing.md`.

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

Swift Testing, 60 tests, for the parts with no window server in them: frame decoding, the
`Origin` rule, the protocol's rules including the 45 s timeout, the picture-in-picture
heuristic, coordinate conversion, strip layout, the polling policy, and setup's steps and
pop-out tip. The test bundle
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

**2. The fake extension.** It connects with the store extension's `Origin`, as the
extension's service worker would, and plays lines from the invented show "Night Train".

```bash
node tools/fake-extension.mjs                    # the scene once: one row, two rows, a long line, gaps
node tools/fake-extension.mjs --loop             # keep replaying it
node tools/fake-extension.mjs --hold "A line"    # one line until Ctrl-C (\n for a second row)
node tools/fake-extension.mjs --size 640x360     # the window size the "page" reports
node tools/fake-extension.mjs --silent 60        # then say nothing: the app closes it at 45 s
node tools/rejected-origin.mjs                   # web origins and no origin must be refused
node tools/rejected-origin.mjs --release         # a release must refuse other extensions too
```

The strip should sit 18 pt above the foot of the floating window, follow it when it moves or
resizes, fade while the pointer is over the window, and go away on `pip` false, on
disconnect, when the window closes, and after 45 s of silence.

## Hand test with the extension: Dia, 21 November 2026

The real app and the real extension (a plain build, not a debug one), on the real player in
Dia, read from the app's log. Same steps as the extension's hand test, with the app in place
of the listener.

| Step | Result |
| --- | --- |
| Pop out by leaving the tab | ✓ The extension's `pip` frame arrived, and the app found Dia's window 116 ms later, the only candidate. The strip followed Dia's pop-out animation frame by frame. |
| Lines | ✓ Each line and each clear in step with the player, two-speaker lines as two rows. |
| Drag, resize, swipe desktops | ✓ 450 samples, every one with the strip 18 pt above the foot and centred to within half a point. Polled at about 60 Hz while moving. No lag, wobble or flicker by eye. |
| Hover and click | ✓ The strip dims to 16% under the pointer and goes clear during a click or drag. The window's own buttons work. |
| Text size | ✓ Takes effect at once, and survives a restart. |
| Back to the player tab | ✓ `pip` false, and the strip goes. |
| Pop out with the button | ✓ Found 150 ms after the pop-out. This time the window held, through a tab switch too. |
| Quit the app for 10 s mid-video | ✓ The extension reconnected 2.3 s after the app was back, replayed `pip` and the line, and the app found the same window 12 ms later. |

What it shows:

- **Resizes don't need the extension.** Dia never reports them (see the extension's Known
  gaps), but the app follows the window itself, so the strip keeps up anyway.
- **The reported size is off by 1.176×, and it doesn't matter.** Dia reports 546×307 for a
  642×361 window. That's far outside the 2 pt tolerance, but Dia is a known browser and its
  window was the only candidate each time. It would only matter with two floating windows
  at once.
- **A refused connection looks like a broken extension.** While the app isn't running, each
  retry adds `ERR_CONNECTION_REFUSED` to the extension's Errors list in
  `chrome://extensions`. The browser logs it, so the extension can't catch it. Worth
  knowing for support.

## How it works

```
Undertitle/
  Core/        pure values and rules, no AppKit; everything here is unit tested
    Frame.swift         protocol v1 frames and the Origin rule
    Hub.swift           who is connected, whose video floats, the current line, the 45 s rule
    PiPHeuristic.swift  recognising the picture-in-picture window in the window list
    Geometry.swift      window-server coordinates to AppKit's
    StripLayout.swift   the three sizes, the inset, the width cap, the corner radius
    Setup.swift         the two setup steps, and the pop-out tip for each browser
    ExtensionStatus.swift  what settings says about the extension
    Tuning.swift        fade timings and the polling policy
  Server/      the WebSocket listener (Network.framework)
  PiP/         reading the window list, and the tracker
  Strip/       the panel, the glass, and the preview the windows show at their top
  Menu/        the menu bar menu
  Setup/       the setup window
  Settings/    the settings window, and the size picker it shares with the menu
  AppWindow.swift       the one kind of window the app opens
  LoginItem.swift       opening at login, through the system's login items
  AppModel.swift        ties the socket, the tracker, the strip and the settings together
```

**The socket.** `ws://127.0.0.1:38917`, bound to loopback. The `Origin` header is checked
during the WebSocket handshake: anything but the extension's own origin, as the Chrome Web
Store publishes it, is refused before a socket opens. That keeps out web pages, and other
extensions, which could otherwise put their own text on the strip. An unpacked build of the
extension has a different id, so a debug build of the app (what `tools/run.sh` makes) lets
any extension in; a release doesn't. The protocol itself is described in `../docs/protocol.md`.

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

**Setting up.** One of the app's two windows. It opens by itself at launch until the person
closes it once; after that the menu offers "Finish setting up…" until setup is done, so a
launch at login never pops it up. Two steps tick themselves: the extension checking in, and
the first line on the strip (`Core/Setup.swift`). Both are remembered, so the first stays
ticked while no player tab is open. The pop-out tip follows the default browser: in Dia,
switch tabs; elsewhere, the toolbar button or ⌥⇧P. "Add the extension" opens
`https://undertitle.app/extension`, so the store link can change without a new app.

**Settings.** "Settings…" in the menu, or ⌘, while it's open. The real strip over a stand-in
picture, at the size picked under it; the extension; opening at login; and a line on privacy,
the version and the contact address. The on/off switch stays in the menu only, one click away
while a video floats. The extension reads as connected, "not connected right now" once it has
been seen (it only checks in while a video page is open), or "not added yet"
(`Core/ExtensionStatus.swift`). Its button opens the same page as setup's.

**Opening at login.** Off until the person turns it on, in the setup window, settings or the menu.
`SMAppService.mainApp`; if macOS wants approval, the Login Items settings open.

To see setup again from the start:

```bash
defaults delete app.undertitle.Undertitle setup.seen
defaults delete app.undertitle.Undertitle setup.extensionConnected
defaults delete app.undertitle.Undertitle setup.lineShown
```

## Not built yet

In-app updates. Homebrew updates the app; a downloaded disk image does not update itself.
