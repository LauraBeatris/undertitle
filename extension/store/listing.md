# Chrome Web Store listing

What goes into each field of the Chrome Web Store developer dashboard, in the
order the dashboard asks for it. Paste from here, and change this file first
when the listing changes, so the two never drift.

The privacy answers must match [the privacy policy](https://undertitle.app/privacy)
(`site/app/(site)/privacy/page.tsx`) and what the code does. The store can
take the item down if they disagree, so change all three together.

Public copy never names a streaming service. Say "the player" or "video
sites". The install dialog will still show the player's host, because that
comes from `host_permissions`.

## Package

```bash
npm run package
```

Upload `release/undertitle-<version>.zip`. The script refuses debug and test
builds. Bump `version` in `manifest.json` (and `package.json`) for every
upload after the first; the store rejects a version it has seen.

## Store listing tab

**Description** (the summary under the name comes from `description` in
`manifest.json`, 132 characters at most):

```text
Undertitle puts subtitles back on picture-in-picture.

When a video pops out into a floating window, its subtitles usually stay behind on the page. Undertitle is a small Mac app that draws them on a glass strip right under the floating video. This extension is the other half: it reads the subtitle line the player is showing and hands it to the app.

HOW IT WORKS
• Turn subtitles on in the player and start a video.
• Click the Undertitle button, or press ⌥⇧P, to pop the video out.
• Each line appears on the strip under the floating window, in the language you picked, in time with the picture.

REQUIRES THE UNDERTITLE MAC APP
The extension shows nothing by itself. It needs the Undertitle app running on the same Mac (macOS 26 or later), from the Mac App Store. If the app isn't reachable, the button shows an amber "!".

PRIVATE BY DESIGN
• It reads the subtitle line only while a video is in picture-in-picture, and only on supported video sites.
• It sends that line, the video's current time and the floating window's size to the app over a local connection on your Mac (127.0.0.1). Nothing goes to the internet.
• No web addresses, titles or anything about you. No history, no analytics, no tracking.

Undertitle is an independent app, not affiliated with any streaming service.
```

**Category:** Accessibility

**Language:** English

**Store icon:** `store/store-icon-128.png` (96 px artwork with 16 px of
transparent padding, as the store asks)

**Screenshots** (1280×800), in this order:

1. `store/screenshot-1-floating.png`: the strip on a floating video
2. `store/screenshot-2-how.png`: the extension handing lines to the app
3. `store/screenshot-3-private.png`: everything the extension sends

**Small promo tile** (440×280): `store/promo-tile.png`

All four are restaged from the site's own sections by `store/render.mjs`, so
they show only the invented show "Night Train", never a real service's
player. Rerender them whenever the site's look changes (the instructions are
at the top of the script).

**Official URL:** none (needs a Search Console–verified site; skip for now)

**Homepage URL:** `https://undertitle.app`

**Support URL:** `https://undertitle.app/extension`

**Mature content:** No

## Privacy tab

**Single purpose:**

```text
Undertitle shows a video's subtitles under its picture-in-picture window. The extension reads the subtitle line the video player is showing while its video is in picture-in-picture, and hands it to the Undertitle app on the same Mac over a local connection (127.0.0.1), which draws it under the floating window. The toolbar button pops the player's video in and out of picture-in-picture.
```

**Permission justification, `scripting`:**

```text
Used for two things on the video player's pages only. 1) When the user clicks the toolbar button or presses its shortcut, the extension runs a small function in the player tab that puts the video into picture-in-picture or takes it out. 2) After the extension is installed or updated, it adds its content script to player tabs that were already open, so they work without a reload.
```

**Permission justification, host permission:**

```text
The extension needs access to the video site's player pages to read the subtitle line the player draws on the page while the video is in picture-in-picture, and to toggle picture-in-picture from the toolbar button. It requests only the one site it supports and runs nowhere else.
```

**Remote code:** No, I am not using remote code. (Everything runs from the
two bundled files; the only connection is a WebSocket to the app on
`127.0.0.1`.)

**Data usage, what the extension collects:** tick **Website content** only.
It reads subtitle text from the page and passes it to the app on the same
Mac. It never leaves the device, but the store's categories don't separate
local hand-offs, so disclosing it is the safe answer.

**Certifications:** tick all three (not sold to third parties, not used for
purposes unrelated to the single purpose, not used for creditworthiness or
lending).

**Privacy policy URL:** `https://undertitle.app/privacy`

## Test instructions tab

The "More instructions" field takes 500 characters at most. Leave the
username and password empty.

```text
This extension is the browser half of the Undertitle Mac app, which draws the subtitles. Without the app it shows nothing, and the toolbar button shows an amber "!" on player pages. That is expected.

To check it alone: open a title on the supported video site, turn subtitles on and play. Click the Undertitle button (or Alt+Shift+P): the video pops into picture-in-picture; click again to return. Lines go only to ws://127.0.0.1:38917.
```

## Distribution tab

- **Payments:** free
- **Visibility:** Public
- **Regions:** all regions
- **Publishing:** goes live as soon as it's approved (no deferred
  publishing), decided 22 November 2026

## The listing

- Item ID: `hbjhlndglkflmnnjmkkcdjlfchlnpccb`
- Listing: https://chromewebstore.google.com/detail/undertitle/hbjhlndglkflmnnjmkkcdjlfchlnpccb
- 0.1.0 was submitted on 22 November 2026 and went live on 23 November 2026.
- `EXTENSION_STORE_URL` in `site/lib/site.ts` points at the listing, so
  `/extension` (and the Mac app's setup window) redirects there.
- For the next upload, bump `version` in `manifest.json` and `package.json`,
  run `npm run package`, and upload the zip on the item's Package page.
