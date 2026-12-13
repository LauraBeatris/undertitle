## Protocol v1 (the contract with the app)

- Transport: WebSocket, text frames, one JSON object per frame. The Mac app listens on `ws://127.0.0.1:38917` (loopback only). The extension's service worker is the client.
- Origin: the app only accepts connections whose `Origin` header is the extension's, as the Chrome Web Store publishes it: `chrome-extension://hbjhlndglkflmnnjmkkcdjlfchlnpccb`. A debug build of the app also accepts any other `chrome-extension://` origin, so an unpacked build of the extension can connect.
- Extension → app:
  - `{"type":"hello","protocol":1,"extension":"0.1.0"}` first frame after the socket opens.
  - `{"type":"pip","active":true,"width":382,"height":215}` on `enterpictureinpicture`, and again whenever the PiP window resizes. `width`/`height` are the `PictureInPictureWindow` size in CSS px.
  - `{"type":"pip","active":false}` on `leavepictureinpicture`, and when the tab closes or navigates away while PiP was active.
  - `{"type":"line","text":"…","t":1234.56}` each time the player's subtitle line changes while PiP is active. `text` is `""` when the line clears; `"\n"` separates rows. `t` is `video.currentTime` in seconds.
  - `{"type":"ping"}` every 20 s while connected.
- App → extension:
  - `{"type":"welcome","protocol":1,"app":"1.0"}` in reply to `hello`. `app` is the app's version (`MARKETING_VERSION`).
  - `{"type":"pong"}` in reply to `ping`.
- Rules:
  - `line` frames are only sent between `pip` active true and false. Nothing else about the page is ever sent: no URLs, hosts, titles or ids.
  - On connect or reconnect while PiP is active, the extension sends `hello`, then `pip`, then the current `line`.
  - The app hides the strip on `pip` false, on socket close, or after 45 s without any frame.
  - Both sides ignore unknown types and unknown fields.
  - `debug` frames are not part of the protocol. Only a debug build of the extension sends them, for hand tests against `npm run listen`. See "Debug builds" in `extension/README.md`.
  - The latest `pip` active true wins if two tabs compete.
