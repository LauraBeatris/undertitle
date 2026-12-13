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

For the Chrome Web Store:

```bash
npm run package
```

That builds and zips it into `release/undertitle-<version>.zip`, and refuses a
debug or test build. What goes in each field of the store's dashboard is in
[`store/listing.md`](store/listing.md).

## Test

```bash
npm test
```

That runs the type check, the unit tests (`test/*.test.ts`) and the end-to-end
test (`test/e2e/run.mjs`). The end-to-end test loads the built extension into
a throwaway Chromium profile, against a fake player page and a fake app, and
checks the exact frames for: entering picture-in-picture, a few lines, a
clear, leaving, the app restarting mid picture-in-picture, the service worker
being stopped mid picture-in-picture, navigating away, and an update mid
picture-in-picture. It uses free ports and its own build, so the real app can
stay running.

It loads the extension through the DevTools protocol, not `--load-extension`.
Since Chrome 157, an extension loaded from the command line disappears for
good when it's reloaded, which made the update untestable. The update itself
is a higher version loaded over the old one from the same folder, the way a
store update arrives. It passes on Chromium 148, 157 and 159.

It needs a Chromium from Playwright. If none is found:

```bash
npx playwright-core install chromium
```

## Debug builds

For hand tests only. Never load one for everyday use or ship one.

```bash
UNDERTITLE_DEBUG=1 npm run build
```

A debug build also sends `debug` frames, which are not part of the protocol.
Only a debug build creates them, and only a relay built that way lets them
through. Run it against `npm run listen`, not the app. Each frame holds fixed
names, counts and true/false values, never anything from the page.

| `event` | When | Tells you |
| --- | --- | --- |
| `enter`, `leave` | picture-in-picture starts or ends | for a leave, the `cause`: `leave-event` (the browser ended it), `video-swapped`, `no-player`, `pagehide` or `stopped` |
| `tick` | every 15 s while floating | gaps longer than 15 s mean the browser is slowing the hidden tab |
| `resize`, `size-drift` | the window's resize event, or a size change without one | whether the app hears about resizes |
| `page` | the probe noticed something | see below |

Every frame also says what the browser has in picture-in-picture (`pip`:
`ours`, `other` or `none`), how many videos the page has, and whether the tab
is hidden.

**The probe** (`src/page-probe.ts`) runs in the page's own world, before the
player's scripts, because the content script can't see the player's calls. Its
`page` frames carry `what`:
- **The player's own calls:** `page-exit-pip`, `page-request-pip`,
  `page-pause-pip-video`
- **The browser calling the player's media session handlers:**
  `session-play`, `session-pause`. These come from a button on the floating
  window or a media key.
- **The video's events:** `video-pause`, `video-emptied`,
  `video-enter-pip`, `video-leave-pip`, and others
- **The tab:** `hidden`, `visible`

`ms` is the time since the tab was hidden.

`UNDERTITLE_NO_AUTO_PIP=1` leaves out the automatic picture-in-picture handler,
to tell its effects apart from the browser's.

`npm run test:debug` checks a debug build end to end against the fake player.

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

An unpacked build gets an id of its own, and a release of the Mac app only lets in
the extension from the Chrome Web Store. Run a debug build of the app with it
(`app/tools/run.sh`), which lets any extension in.

After changing the code: `npm run build`, click the reload arrow on the
extension's card, then reload the player tab.

## Use it

- On a player tab, click the Undertitle button or press ⌥⇧P. The video pops
  out into picture-in-picture. Do it again to put it back.
- In Dia, you can also just switch to another tab while the video plays. Dia
  pops it out by itself, and that window lasts. It closes when you come back
  to the player's tab.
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

### Results: Dia, 20–21 November 2026

Run against `npm run listen` with a debug build. The final 7-minute stretch was
driven by an agent with no one touching the Mac.

| Step | Result |
| --- | --- |
| 1–3 | ✓ Lines arrive and clear as expected, two-speaker lines as two rows. |
| 2 | ✓ The button and ⌥⇧P each worked first time. The window they open is shaky in Dia, though (see below). |
| 4 | ✗ Resizing the floating window gives no resize event, and its reported size never changes. |
| 5 | ✓ ⌥⇧P out, in and out again. Lines resume each time. |
| 6 | ✓ **7 minutes hidden, 208 lines.** 35 of those came after the 5-minute mark. Ticks stayed exactly 15 s apart. The clock and the video's time stayed within half a second of each other. Every gap matched a pause in the dialogue. |
| 7 | ✓ Reconnects within a second when the listener restarts. |

What happens in Dia:

- **Dia opens its own floating window when the tab is hidden.** It calls the
  player's play handler and opens picture-in-picture within 30 ms of the tab
  being hidden, with or without the extension's automatic handler. That
  window is the one that lasts.
- **It closes when the tab is back in view.** That's how automatic
  picture-in-picture is meant to work. Switching back to Dia while the player
  is the tab in front counts as well. Every closure the probe saw came with
  the tab becoming visible, or with someone using the window's buttons.
- **The player never ends it.** Across every run, the probe saw no call from
  the player to exit picture-in-picture and no pause it made on its own.
- **A window opened by the button or ⌥⇧P doesn't last.** Each time, Dia
  marked the page hidden about 1 s after the pop-out. Once, the window closed
  2 s after opening while the tab was still in front. Earlier, Dia closed it
  and opened its own when the tab was hidden.
- **Sizes are in different units.** The reported size was 1.176× smaller than
  the window on screen in every run (783×440 against 921×518), probably page
  zoom. The shape matches.

A plain video page served as the control: picture-in-picture opened by hand
there stayed up with the tab hidden.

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
| `src/page-probe.ts` | Debug builds only. Runs in the page's own world and notes what the player does (see "Debug builds"). |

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

**Surviving installs and updates.** The browser adds content scripts only to
pages loaded after an install or update. A copy left in a tab from before an
update is cut off from the extension: `chrome.runtime.id` goes away and every
extension call throws. So on install and update, the service worker puts a
fresh copy into each open player tab. The old copy notices it's cut off, stops
without an error, and leaves the page's media session to the new copy. The
new copy speaks from the next picture-in-picture on, because it can't learn
the size of a window that was already open (see Known gaps). The end-to-end
test updates the extension mid picture-in-picture to check this.

Found in the hand test: before this, an update left open player tabs silent
until they were reloaded, and the old copy logged "Extension context
invalidated" as an uncaught error.

**Permissions.** `scripting` (to run the toggle in the player tab on a click,
and to put the script back into open player tabs after an update) and host
access to the player's site. The socket to `127.0.0.1` needs none.

## Automatic picture-in-picture

The content script registers a `mediaSession` `enterpictureinpicture` action
handler for the player's video. Browsers that support it can then pop the
video out on their own when you switch tabs, without the button.

Registering the handler from the content script is clean: one call, no
page-world script, and it does no harm where the action is unknown.

**In Dia it isn't needed.** Dia opens picture-in-picture by itself when a
playing video's tab is hidden, with or without this handler. A build with the
handler left out (`UNDERTITLE_NO_AUTO_PIP=1`) behaved the same. In the hand
test, switching tabs was the most dependable way in, more so than the button
(see the results).

**In Chrome it's untested.** Chrome is understood to offer this only for a
tab that is playing with sound, and to ask before the first time.

## Known gaps

- **No resizes in Dia.** The floating window's `resize` event never fires,
  and its size never updates, so the app only gets the size from the
  pop-out. That size is in page units, 1.176× smaller than the window on
  screen in Dia. In practice this is harmless: the app follows the window
  on its own, and the strip kept up with every resize in the joint hand
  test (see `app/README.md`).
- **The button's window doesn't last in Dia.** A window opened by the
  button or ⌥⇧P can close within seconds, or be replaced when the tab is
  hidden. Dia's own window, opened when the tab is hidden, is the one that
  lasts. See the hand test results.
- **User activation, in the automated test.** The test presses the toolbar
  button through the DevTools protocol, and headless Chromium also allowed
  picture-in-picture without any click. So the test can't show that a real
  click's activation reaches the page. On the real player in Dia, the button
  and ⌥⇧P both worked.
- **Already in picture-in-picture when the extension loads.** The extension
  can't learn the window's size after the fact, so it stays quiet until the
  next time the video enters picture-in-picture.
- **Other browsers.** Chrome, Arc, Brave and Edge are untested.
