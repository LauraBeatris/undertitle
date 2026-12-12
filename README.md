<p><img src="docs/media/mark.svg" width="56" alt="The Undertitle mark: a dark picture with a light subtitle strip along its foot."></p>

# undertitle

*the words stay, even after the tab is gone.*

<p><img src="docs/media/floating.png" width="100%" alt="A video floating in picture-in-picture over a browser window whose Mail tab is in front. A glass strip along the foot of the picture carries the subtitle: “Did you hear that?” “It's only the rain.”"></p>

&nbsp;

### what it is

A quiet Mac app that lays a Liquid Glass subtitle strip over the browser's picture-in-picture window.

When a streaming video pops out into picture-in-picture, its subtitles often stay behind on the page. Many players draw them as text on the website, not inside the video, so the floating window shows the picture and nothing else. Undertitle puts the line back where it belongs, under the picture, in its own type.

It lives in the menu bar. No Dock icon, no window. It only appears while a video floats.

<p><img src="docs/media/menu.png" width="320" alt="Undertitle's menu, open under its menu bar icon: an on and off switch, three text sizes, the extension connected, a video floating in Google Chrome, and a switch to open at login."></p>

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

<p><a href="app/store/app-preview-1.mp4"><img src="docs/media/preview.webp" width="100%" alt="A recording of the app. A show called Night Train plays in a browser window, then pops out into a small floating window, and each subtitle line appears on a glass strip under the picture. The strip stays with the window while it is dragged and resized, and fades while the pointer rests on it."></a></p>

The app itself, recorded, with an invented show. The [full recording](app/store/app-preview-1.mp4) is sharper.

The connection is a WebSocket that never leaves your Mac. Only the line, its time in the video, and the size of the floating window cross it: no URLs, titles or ids. The strip shows exactly the line the player is showing, lets every click pass through, and fades when the cursor is over the window, so the browser's own controls stay in reach.

<p><img src="docs/media/private.png" width="760" alt="Everything the extension sends the app, listed as it crosses the local connection: a hello, the floating window's size, four subtitle lines with their times, and a ping. No web address, no title, no account."></p>

The app asks for no permissions. It finds the floating window by its shape and layer, never by reading window titles, so it needs neither Screen Recording nor Accessibility.

If the player's subtitles are off, nothing shows. The language is whatever the player is set to.

&nbsp;

### where it runs

Streaming sites in Chromium browsers (Chrome, Dia, Arc, Brave, Edge), through one extension. Each service gets its own small subtitle reader, so the list can grow without changing the app. Safari draws its picture-in-picture window differently and may come later.

macOS 26 and later, because the strip is made of Liquid Glass and has no fallback look.

&nbsp;

### price

$1.99 once, on the Mac App Store. No account, no subscription.

Or build it yourself from this repository, for free.

&nbsp;

### what's here

| Folder | What it is |
| --- | --- |
| [`app/`](app) | The Mac app. Swift, generated with XcodeGen. Its README covers building, the tests, and trying it without the extension. |
| [`extension/`](extension) | The browser extension. TypeScript, Manifest V3. Its README covers building, loading it unpacked, and the hand test on the real player. |
| [`docs/protocol.md`](docs/protocol.md) | The contract between the two: every frame that crosses the local connection. |
| [`docs/media/`](docs/media) | The pictures on this page, cut from the store's own by `make.sh`. |
| [`site/`](site) | The landing page at [undertitle.app](https://undertitle.app), with the waitlist and the guide. Next.js. |

Each folder stands on its own, with its own build.

&nbsp;

### status

The app and the extension are both built and tested against fakes: the extension against a fake player page and a fake app, the app against a fake extension and a test picture-in-picture window.

The extension has also passed its hand test on the real player in Dia, against a stand-in for the app. With the player's tab hidden, the words kept arriving for 7 minutes, in step with the picture, with no throttling after the five-minute mark. Dia pops the video out by itself when you leave its tab, and that window lasts. Resizes never reach the extension. Details are in [`extension/README.md`](extension/README.md).

The two have now run together on the real player in Dia, and every step passed. The strip appeared within 150 ms of the pop-out and kept to the window's foot through drags, resizes and desktop swipes, which the app follows on its own. It came back within 3 seconds of the app restarting mid-video. Details are in [`app/README.md`](app/README.md).

The app now walks people through setting it up: a window that ticks off adding the extension and floating a first video as it sees them happen, with an "Open at login" switch. Its "Add the extension" button opens undertitle.app/extension, which sends people to the extension's Chrome Web Store listing.

It also has a settings window: the text size, seen on the real strip, the extension's status, and opening at login.

The extension is in the Chrome Web Store. The Mac app is not out yet: it is coming to the Mac App Store as 1.0. Only the launch service has a subtitle reader, and Chrome, Arc, Brave and Edge are untested.

The landing page is live and collecting a waitlist in Resend. Everyone on it gets one note on launch day.

&nbsp;

### source

Undertitle is open source, under the [MIT license](LICENSE). Read it, build it, change it.

The Mac App Store build is this same code, signed and kept up to date for you. If you publish a fork, please give it its own name and icon.

To help, see [CONTRIBUTING.md](CONTRIBUTING.md).
