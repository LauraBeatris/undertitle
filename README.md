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

The connection is a WebSocket that never leaves your Mac. The strip shows exactly the line the player is showing, lets every click pass through, and fades when the cursor is over the window, so the browser's own controls stay in reach.

If the player's subtitles are off, nothing shows. The language is whatever the player is set to.

&nbsp;

### where it runs

Streaming sites in Chromium browsers (Chrome, Dia, Arc, Brave, Edge), through one extension. Each service gets its own small subtitle reader.
macOS 26 and later.

&nbsp;

### status

Early exploration. No app yet. The landing page lives in [`site/`](site).

The next step is a small spike extension that logs each subtitle line from a streaming player while the video plays in picture-in-picture with its tab in the background, to learn whether the words keep arriving when no one is looking.
