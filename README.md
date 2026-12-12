# undertitle

*the words stay, even after the tab is gone.*

<p><img src="docs/media/floating.png" width="100%" alt="A video floating in picture-in-picture over a browser window whose Mail tab is in front. A glass strip along the foot of the picture carries the subtitle: “Did you hear that?” “It's only the rain.”"></p>

&nbsp;

### what it is

A quiet Mac app that lays a Liquid Glass subtitle strip over the browser's picture-in-picture window.

Many streaming players draw subtitles on the page, not inside the video, so when the video pops out the words stay behind. Undertitle puts them back under the picture.

It lives in the menu bar and only appears while a video floats.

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

Nothing leaves your Mac. Only the line, its time and the window's size cross the connection, and the app asks for no permissions.

&nbsp;

### where it runs

Streaming sites in Chromium browsers (Chrome, Dia, Arc, Brave, Edge), on macOS 26 and later.

&nbsp;

### status

The extension is in the Chrome Web Store. The Mac app is coming to Homebrew; until then, build it from this repository, as [`app/README.md`](app/README.md) describes.

It has been tested on the real player in Dia. Only the launch service has a subtitle reader so far.

&nbsp;

### what's here

| Folder | What it is |
| --- | --- |
| [`app/`](app) | The Mac app. Swift. |
| [`extension/`](extension) | The browser extension. TypeScript, Manifest V3. |
| [`docs/protocol.md`](docs/protocol.md) | Every frame that crosses the local connection. |
| [`site/`](site) | The landing page at [undertitle.app](https://undertitle.app). Next.js. |

Each folder has its own README and build.

&nbsp;

### source

Open source, under the [MIT license](LICENSE). If you publish a fork, please give it its own name and icon. To help, see [CONTRIBUTING.md](CONTRIBUTING.md).
