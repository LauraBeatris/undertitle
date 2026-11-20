# Undertitle browser extension

Reads the player's subtitle line off the page while its video is in
picture-in-picture, and sends it to the Undertitle app on the same Mac. The
app draws the strip; the extension only supplies the words.

It works in Chromium browsers: Chrome, Dia, Arc, Brave, Edge.

## What leaves the tab

Only what [the protocol](../docs/protocol.md) names: the subtitle line and its
media time, plus picture-in-picture on/off and the size of that window. No
URLs, hosts, titles or ids. Lines are read only while the video is in
picture-in-picture, and they go to `ws://127.0.0.1:38917`, which is this Mac.
Nothing is stored.

## Build

```bash
npm install
```

```bash
npm run build
```

The unpacked extension lands in `dist/`.

## Test

```bash
npm test
```

That runs the type check, the unit tests (`test/*.test.ts`) and the end-to-end
test (`test/e2e/run.mjs`). The end-to-end test loads the built extension into
a throwaway Chromium profile, against a fake player page and a fake app, and
checks the exact frames for: entering picture-in-picture, a few lines, a
clear, leaving, the app restarting mid picture-in-picture, the service worker
being stopped mid picture-in-picture, and navigating away. It uses free ports
and its own build, so the real app can stay running.

It needs a Chromium from Playwright. If none is found:

```bash
npx playwright-core install chromium
```

## Load it in Dia

1. Run `npm run build`.
2. Open `chrome://extensions` (in Dia too).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and pick `extension/dist`.
5. Pin **Undertitle** from the extensions menu, so its button and badge show.
6. Check `chrome://extensions/shortcuts`. The extension suggests **⌥⇧P** for
   "Toggle picture-in-picture". If the browser didn't take it (another
   extension may hold it), set it there.
7. Reload any player tab that was already open.

After changing the code: `npm run build`, click the reload arrow on the
extension's card, then reload the player tab.

## Use it

- On a player tab, click the Undertitle button or press ⌥⇧P. The video pops
  out into picture-in-picture. Do it again to put it back.
- The button's badge tells you whether the Mac app is reachable. No badge:
  fine. An amber **!**: a video is open but the app isn't answering. Hover the
  button for the sentence.
- The extension connects only while a player tab is open.

## Hand test on the real player

The automated tests never touch the real player. This script does, and it
includes the long hidden-tab stretch that the subtitle spike left open.
About 10 minutes.

You need something listening on the app's port. Either run the Mac app, or,
to see the raw frames, quit the app and run this in a terminal:

```bash
npm run listen
```

It prints every frame with the time and the gap since the last one.

| Step | Do this | Expect |
| --- | --- | --- |
| 1 | Open a title with plenty of dialogue. Turn subtitles on. Play from a talky scene. | Listener: `connected`, then `hello`. No badge on the button. No `line` frames yet. |
| 2 | Click the Undertitle button. | The video pops out. Listener: `pip` with `active: true` and a size, then a `line`. |
| 3 | Watch for 30 seconds. | A `line` for each subtitle, and a `line` with empty text when one clears. Two-speaker lines have `\n` between rows. |
| 4 | Resize the picture-in-picture window. | New `pip` frames with the new size. |
| 5 | Press ⌥⇧P, then ⌥⇧P again. | `pip` `active: false` as the video goes back, then `pip` true and a `line` as it pops out again. |
| 6 | Switch to **another tab in the same window**. Leave the video playing in picture-in-picture for **6 minutes**. Don't touch the player tab. | Lines keep arriving the whole time, on time with the picture. A `ping` every 20 s. No gap longer than the pauses in the dialogue. |
| 7 | Still on the other tab: quit the listener (Ctrl+C) or the app, wait 10 seconds, start it again. | Amber **!** while it's away. Within about 5 seconds of it coming back: `connected`, `hello`, `pip`, the current `line`. |
| 8 | Come back to the player tab. | If the browser ends picture-in-picture on return: `pip` `active: false`. |
| 9 | Pop the video out again, then close the tab. | `pip` `active: false`, then `disconnected`. |
| 10 | Open the player's browse page (no video playing). | Nothing: no connection. |

Things worth writing down:

- In step 6, any stretch where lines stopped or came late, and after how many
  minutes. Chromium throttles timers harder in tabs hidden for 5 minutes; the
  spike saw no throttling in 22 seconds.
- In step 2, whether the button and ⌥⇧P both worked first time. Picture-in-
  picture needs the click's "user activation" to reach the page. The automated
  test can't prove that part (see below).
- In step 6, whether switching tabs pops the video out by itself when it
  wasn't already (see "Automatic picture-in-picture").

To watch the service worker: `chrome://extensions` → Undertitle → **service
worker**. Don't leave that inspector open during step 6; an open inspector
keeps the worker alive and hides restarts.

## How it's put together

| File | Job |
| --- | --- |
| `src/protocol.ts` | Builds and checks every frame. Nothing reaches the socket except through it. |
| `src/relay.ts` | Owns the socket: connects while a player tab exists, retries (0.5 s doubling to 5 s), pings every 20 s, replays `pip` and the current `line` after `hello`, and lets the latest tab to enter picture-in-picture win. No `chrome.*`, so it's unit-tested. |
| `src/background.ts` | Service worker. Wires ports, the toolbar button and the badge to the relay. |
| `src/player-content.ts` | Content script. Waits for the video, keeps `disablePictureInPicture` cleared, follows picture-in-picture, watches the subtitle element while in it. |
| `src/readers/reader.ts` | The reader interface and text normalisation. |
| `src/readers/timed-text.ts` | The reader for the launch player. |
| `src/content.ts` | Entry: runs the content script with that reader. |

**Adding a service.** Write a reader (four small functions: is this a player
page, find the video, find the subtitle element, read the line), add an entry
file like `src/content.ts`, and give it its own `content_scripts` block and
host permission in `manifest.json`. Nothing else changes.

**Surviving service-worker stops.** The browser stops an idle MV3 service
worker after about 30 seconds. While connected, the 20 s ping and the line
traffic keep it alive. If it's stopped anyway, nothing is lost: the content
script holds its tab's state, notices its port drop, reconnects (which starts
the worker) and resends `pip` and the current line; the worker reconnects the
socket and replays them after `hello`. While the app isn't running, the worker
is allowed to idle out and is restarted the same way.

**Permissions.** `scripting` (to run the toggle in the player tab on a click)
and host access to the player's site. The socket to `127.0.0.1` needs none.

## Automatic picture-in-picture

The content script registers a `mediaSession` `enterpictureinpicture` action
handler for the player's video. Browsers that support it can then pop the
video out on their own when you switch tabs, without the button.

What was found: registering the handler from the content script is clean (one
call, no page-world script), and it does no harm where the action is unknown.
Whether a browser acts on it could **not** be verified here: headless Chromium
never hides a tab, so the test can't trigger it, and it wasn't tried on the
real player. Chrome is understood to offer this only for a tab that is playing
with sound, and to ask before the first time. Dia may have its own behaviour.
Treat it as a bonus until step 6 of the hand test says otherwise; the button
and ⌥⇧P are the supported way in.

## Known gaps

- **Only tested against the fake player.** Everything the end-to-end test
  covers ran in headless Chromium against `test/e2e/player.html`. Not yet run
  on the real player or in Dia: the subtitle element's selector in this build,
  the toolbar click and ⌥⇧P, picture-in-picture window resize, the 6-minute
  hidden stretch, and automatic picture-in-picture.
- **User activation.** The test presses the toolbar button through the
  DevTools protocol, and headless Chromium also allowed picture-in-picture
  without any click, so it can't show that a real click's activation reaches
  the page. The spike's popup button used the same route and worked in Dia.
- **Already in picture-in-picture when the extension loads.** The extension
  can't learn the window's size after the fact, so it stays quiet until the
  next time the video enters picture-in-picture.
- **Other browsers.** Chrome, Arc, Brave and Edge are untested.
