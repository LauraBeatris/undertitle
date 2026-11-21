# undertitle

*the words stay, even after the tab is gone.*

&nbsp;

### what it is

A quiet Mac app that lays a Liquid Glass subtitle strip over the browser's picture-in-picture window.

When a streaming video pops out into picture-in-picture, its subtitles often stay behind on the page. Many players draw them as text on the website, not inside the video, so the floating window shows the picture and nothing else. Undertitle puts the line back where it belongs, under the picture, in its own type.

It lives in the menu bar. No Dock icon, no window. It only appears while a video floats.

&nbsp;

### how it works

```
1  the extension reads the player's subtitles
       ↓
2  a local connection carries each line to the mac
       ↓
3  the mac app finds the picture-in-picture window
       ↓
4  a liquid glass strip settles over the video
```

The connection is a WebSocket that never leaves your Mac. Only the line, its time in the video, and the size of the floating window cross it: no URLs, titles or ids. The strip shows exactly the line the player is showing, lets every click pass through, and fades when the cursor is over the window, so the browser's own controls stay in reach.

The app asks for no permissions. It finds the floating window by its shape and layer, never by reading window titles, so it needs neither Screen Recording nor Accessibility.

If the player's subtitles are off, nothing shows. The language is whatever the player is set to.

&nbsp;

### where it runs

Streaming sites in Chromium browsers (Chrome, Dia, Arc, Brave, Edge), through one extension. Each service gets its own small subtitle reader, so the list can grow without changing the app. Safari draws its picture-in-picture window differently and may come later.

macOS 26 and later, because the strip is made of Liquid Glass and has no fallback look.

&nbsp;

### price

$1.99 once, on the Mac App Store. No account, no subscription.

&nbsp;

### what's here

| Folder | What it is |
| --- | --- |
| [`app/`](app) | The Mac app. Swift, generated with XcodeGen. Its README covers building, the tests, and trying it without the extension. |
| [`extension/`](extension) | The browser extension. TypeScript, Manifest V3. Its README covers building, loading it unpacked, and the hand test on the real player. |
| [`docs/protocol.md`](docs/protocol.md) | The contract between the two: every frame that crosses the local connection. |
| [`site/`](site) | The landing page at [undertitle.app](https://undertitle.app), with the waitlist, the manifesto and the guide. Next.js. |

Each folder stands on its own, with its own build.

&nbsp;

### status

The app and the extension are both built and tested against fakes: the extension against a fake player page and a fake app, the app against a fake extension and a test picture-in-picture window. The two haven't run together on the real player yet.

The extension has also passed its hand test on the real player in Dia, against a stand-in for the app. With the player's tab hidden, the words kept arriving for 7 minutes, in step with the picture, with no throttling after the five-minute mark. Dia pops the video out by itself when you leave its tab, and that window lasts. The window opened by the button doesn't hold as well. Resizes never reach the extension. Details are in [`extension/README.md`](extension/README.md).

The next step is to run the real app and the extension together on the real player.

Not built yet: onboarding, a settings window, launch at login, the App Store purchase and listing. Only the launch service has a subtitle reader, and Chrome, Arc, Brave and Edge are untested.

The landing page is live and collecting a waitlist in Resend. Everyone on it gets one note on launch day.

&nbsp;

### source

Undertitle is closed source. This repository is private.
