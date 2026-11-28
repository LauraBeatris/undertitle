# Mac App Store listing

What goes into each field of App Store Connect, in the order it asks for
them. Paste from here, and change this file first when the listing changes,
so the two never drift. Status: **draft**, nothing submitted yet.

The privacy answers must match [the privacy policy](https://undertitle.app/privacy)
(`site/app/(site)/privacy/page.tsx`), the extension's listing
(`extension/store/listing.md`) and what the code does. Change them together.

Public copy never names a streaming service. Say "the player" or "streaming
sites". That includes the review notes: the reviewer finds the supported site
in the extension's listing and its install dialog.

## Before the first upload

These block the listing, so they come first.

- [ ] **Apple Developer Program, as the company.** Enrollment is under way
      in its own session. Until the team exists there's no App Store Connect
      record and no release signing (`DEVELOPMENT_TEAM: ""` in
      `app/project.yml`).
- [ ] **An app icon.** The app has none yet (no asset catalog or `.icon` in
      `app/Undertitle`), and App Store Connect rejects a build without one.
      On macOS 26 that means an Icon Composer `.icon` file.
- [ ] **Version 1.0.** `MARKETING_VERSION` is `0.1.0`, and the store shows
      it on the listing. Ship `1.0` (and keep `CURRENT_PROJECT_VERSION`
      going up with each upload).
- [ ] **Export compliance.** Add `ITSAppUsesNonExemptEncryption: false` to
      the target's `info.properties` in `app/project.yml`. The app makes no
      outgoing connections and uses plain `ws://` on loopback, so the answer
      is no encryption, and the key skips the question on every upload.
- [ ] **Browser list.** The description names Chrome, Dia, Arc, Brave and
      Edge. Only Dia has been hand tested. Test the other four, or cut the
      list to what passed, before submitting.
- [ ] **The review video** (see App Review below).

## App information

**Name** (30 characters at most):

```text
Undertitle
```

**Subtitle** (30 characters at most):

```text
Subtitles for floating video
```

Other options: `Subtitles that stay with you` (28) or
`Subtitles under floating video` (30, exactly at the limit).

**Category:** Entertainment (primary, matching `LSApplicationCategoryType`),
Utilities (secondary). The Mac App Store has no Accessibility category.

**Content rights:** "No, it does not contain, show, or access third-party
content." The app shows the line the person's own player is already showing.
It doesn't fetch, store or redistribute subtitles.

**Age rating:** answer "None" or "No" to every question. No web access, no
user-generated content, no ads. This comes out at 4+.

**Copyright:**

```text
2026 <the company's legal name>
```

Use the name it's enrolled under.

## Pricing and availability

- **Price:** USD 1.99 as the base price, with other storefronts left to
  Apple's equalized prices.
- **Availability:** all countries and regions.
- **Small Business Program:** apply once the team exists, before the first
  sale, for 15% commission instead of 30%.

## App privacy

**Data collection:** "No, we do not collect data from this app."

Apple counts data as collected when it leaves the device. Undertitle's lines
cross only a WebSocket on `127.0.0.1`, are held in memory while shown, and
are never saved or sent anywhere, so "Data Not Collected" is the true answer.
This answer has to change if the app ever adds crash reporting, analytics or
an update check.

**Privacy policy URL:** `https://undertitle.app/privacy`

## Version page

**Promotional text** (170 characters at most; it can change at any time
without a review):

```text
When a video pops out into picture-in-picture, its subtitles stay behind on the page. Undertitle puts each line back under the floating picture.
```

**Description** (4,000 characters at most):

```text
Undertitle puts subtitles back on picture-in-picture.

When a streaming video pops out into a floating window, its subtitles usually stay behind on the page. Many players draw them as text on the website, not inside the video, so the floating window shows the picture and nothing else. Undertitle lays a Liquid Glass strip under the floating video and shows each line there, in step with the picture.

QUIET BY DESIGN
• Lives in the menu bar. No Dock icon, no window.
• Appears only while a video floats, and goes when it closes.
• Follows the window as you drag it, resize it or swipe between desktops.
• Lets every click through, and fades when your pointer is over the window, so the player's own controls stay in reach.
• Shows exactly the line the player is showing, in the language you picked.
• Three text sizes, set in Atkinson Hyperlegible, a typeface made for easy reading.

HOW IT WORKS
1. Add the free Undertitle extension to your browser. The welcome window walks you through it.
2. Turn subtitles on in the player and start a video.
3. Pop the video out into picture-in-picture. The line appears under the picture.

PRIVATE BY DESIGN
• Lines travel from the extension to the app over a local connection that never leaves your Mac.
• No web addresses, no titles, nothing about what you watch.
• No account, no analytics, no tracking.
• Asks for no permissions: no Screen Recording, no Accessibility.

WHAT YOU NEED
• macOS 26 or later.
• Chrome, Dia, Arc, Brave or Edge, with the free Undertitle extension.
• A supported streaming site, with subtitles turned on in its player.

One purchase. No account, no subscription.

Undertitle is an independent app, not affiliated with any streaming service.
```

**Keywords** (100 characters at most, commas, no spaces after them). Words
already in the name and subtitle are indexed anyway, so they're left out:

```text
captions,pip,picture in picture,closed captions,cc,sdh,overlay,streaming,menu bar,hard of hearing
```

Never put a streaming service's name here. Apple rejects other companies'
trademarks in keywords, and it would break the positioning.

**Support URL:** `https://undertitle.app` (the FAQ and `hello@undertitle.app`
are on that page)

**Marketing URL:** `https://undertitle.app`

**What's New:** not shown for the first version.

## Screenshots

Apple's rules (App Store Connect Help, "Screenshot specifications", checked
28 November 2026): Mac screenshots are 16:10, one of 1280×800, 1440×900,
2560×1600 or 2880×1800. 1 to 10 of them, `.png`, `.jpg` or `.jpeg`, with
**no alpha channel or transparency**. Guideline 2.3.3: they must show the app
in use.

The five below are 2880×1800 RGB PNGs with no alpha, uploaded in this order.
Each one is the real app, captured from the screen. The picture is the
invented show "Night Train", a canvas video floated by a throwaway Chrome
profile. No real service, player or title appears.

| # | File | Headline | Line under it |
| --- | --- | --- | --- |
| 1 | `screenshot-1-floating.png` | Subtitles that stay with the picture. | Pop a video out, and each line follows it onto a glass strip. |
| 2 | `screenshot-2-follows.png` | It goes where the window goes. | Drag it, resize it, swipe between desktops. The strip keeps its place. |
| 3 | `screenshot-3-setup.png` | Ready in two steps. | Add the extension, float a video. Each step ticks itself as it happens. |
| 4 | `screenshot-4-menu.png` | One click away, in the menu bar. | It says what it sees: the extension connected, and the floating video found. |
| 5 | `screenshot-5-private.png` | Nothing leaves your Mac. | All the extension tells the app: the line, its time and the window's size. |

What's real and what's staged:

- **Real:** the floating video window, and the strip over it, at 720×405 and
  480×270; the welcome window with both steps ticked; the open menu showing
  "Connected" and "Video floating"; and the frames in shot 5, exactly as
  `tools/fake-extension.mjs` sent them.
- **Staged:** the soft desktop they sit on, the plain browser window behind
  shot 1, the menu bar in shot 4 (only Undertitle's glyph and a clock), the
  arrow in shot 2, and the headlines.

The welcome window's tip names Dia because Dia was the default browser when
it was captured. Make Chrome the default before running `capture.sh` if the
tip should name the toolbar button and ⌥⇧P instead.

To remake them when the app or the site changes:

```bash
app/tools/run.sh                 # build app/build
app/store/capture.sh             # real captures into app/store/capture/raw (about a minute; hands off the mouse)
node app/store/render.mjs        # lay out and write screenshot-*.png (or: render.mjs hero)
```

`capture.sh` saves Undertitle's settings first, and when it finishes it
restores them and relaunches whichever copy was running. The terminal needs
Screen Recording and Accessibility permission: it drags the floating window
into place with the real pointer and clicks the menu bar glyph open.
`stage.html` is the layout. Open `stage.html?shot=menu` in a browser to see
one shot.

## App Preview

One preview, `app-preview-1.mp4`: 22 s, 1920×1080, 30 fps, H.264 High at
about 8 Mbps, with a silent stereo AAC track at 256 kbps and 48 kHz. 22 MB.

It's a real screen recording of the app. ScreenCaptureKit records only the
throwaway Chrome's windows and Undertitle's own, over the site's plain
background, so the desktop, the menu bar and every other app stay out. The
pointer is real.

| Time | What happens |
| --- | --- |
| 0 to 2 s | "Night Train" plays in a Chrome app window. |
| 2.5 s | It pops out into picture-in-picture, and the first line is on the strip. |
| 7 to 11 s | The floating window is dragged up and left. The strip goes with it. |
| 11 to 14 s | It's resized by its corner, to 640×360. The strip follows. |
| 17 to 19 s | The pointer rests on the window: the strip fades and the window's own controls show. |
| 19 to 22 s | The pointer leaves. Lines carry on. |

**Poster frame: set it to 0:21** ("The last train leaves at ten past two.").
Apple's default is 5 s, which falls in a gap between lines and shows a
floating video with no strip.

Chrome's own controls appear while the pointer is over the window. They
read "File on your device" and "LIVE", because the video is a local canvas
stream. That's the browser's real UI, and it names no service.

To remake it:

```bash
app/tools/run.sh                 # build app/build
app/store/preview.sh             # about a minute; hands off the mouse
```

Apple's specs for Mac (App Store Connect Help, "App preview
specifications", checked 28 November 2026). Each is met by the file above:

- Up to 3 per language, 1920×1080 landscape, 15 to 30 seconds.
- 30 fps at most. H.264 (`.mov`, `.m4v` or `.mp4`, 10 to 12 Mbps target,
  High Profile Level 4.0 at most) or ProRes 422 HQ.
- Stereo audio: AAC at 256 kbps, 44.1 or 48 kHz, every track enabled.
  500 MB at most. The poster frame defaults to 5 s.
- Guideline 2.3.4 and the App Previews page: "previews may only use video
  screen captures of the app itself", with no people or hands on a device.
  They play muted by default.

**Why not the teaser:** `marketing/teaser` is a rendered film, not a screen
capture. It has a restaged desktop, depth of field, a voice, and stock footage
of a person, which breaks 2.3.4. It's also 30.3 s long, over the 30 s limit.

## App Review

**Sign-in required:** No. The app has no account.

**Contact:** your name, phone number and email. App Review calls or writes
here if something's unclear.

**Attachment:** a screen recording (under two minutes) on a real Mac,
going through the steps in the notes below on the supported site with
subtitles on. It has to cover the step a reviewer may not be able to do
themselves, which is playing a title on a subscription service. Recorded by
hand, because it has to show the real service. The shot list and checklist
follow.

### The review video

**Before recording**

- [ ] Use the release build that's being submitted, not a debug build.
- [ ] Make **Google Chrome the default browser** (System Settings → Desktop &
      Dock → Default web browser). Then the welcome window's tip reads
      "click Undertitle in the browser's toolbar, or press ⌥⇧P", matching
      the notes. With Dia as the default it says to switch tabs.
- [ ] Remove the Undertitle extension from Chrome, so the recording can show
      it being added. Keep Chrome signed in to the streaming service.
- [ ] Reset Undertitle to a first launch:
      `defaults delete app.undertitle.Undertitle` (this clears every setting).
- [ ] Quiet the screen. Turn on Do Not Disturb and quit other apps. Hide
      desktop icons. Close other Chrome tabs and hide the bookmarks bar
      (⌘⇧B). Don't show the profile picker or anything personal on the
      service.
- [ ] Find a title with subtitles and a scene with steady dialogue. Have its
      page open and paused, so the recording skips the service's home page.
- [ ] Set the display to its default resolution, so text stays readable
      when scaled to 1080p.

**Shot list** (about 1:45, every step from the notes)

| Time | What's on screen | Covers |
| --- | --- | --- |
| 0:00 to 0:10 | Open Undertitle from Applications. The welcome window opens and the glyph appears in the menu bar. Click the glyph: "Waiting for the browser extension". Close the menu. | first launch, menu bar |
| 0:10 to 0:30 | Click **Add the extension**. Its Chrome Web Store page opens. Click **Add to Chrome**, then confirm. | step 1 |
| 0:30 to 0:45 | Switch to the title's tab. Turn subtitles on in the player and press play. The welcome window ticks "Add the browser extension". | step 2 |
| 0:45 to 1:05 | Click Undertitle in Chrome's toolbar. The video floats, and the line appears on the glass strip under it. The welcome window ticks "Float a video". Let three or four lines change. | step 3 |
| 1:05 to 1:25 | Drag the floating window across the screen, then resize it by a corner: the strip follows. Move the pointer onto the window: the strip fades. Click its pause button, then play again. | step 4 |
| 1:25 to 1:40 | Open the menu: "Showing lines over the floating video", Extension **Connected**, Google Chrome **Video floating**. Switch the text size to large, then back. | step 5 |
| 1:40 to 1:50 | Press ⌥⇧P (or go back to the tab) to end picture-in-picture. The strip goes. Stop recording. | the strip goes |

**Recording**

- Press ⌘⇧5 and choose **Record Entire Screen**, so the menu bar is in the
  shot.
- Under **Options**: Microphone **None**. **Show Mouse Clicks** on. Floating
  thumbnail off. Save to Desktop. macOS saves a `.mov`.
- No narration. The notes explain the steps.

**After recording**

The service's logo has to be blurred wherever it shows: on the player page,
and on the title card if it plays. Note the box around it in screen pixels
(x, y, width, height), then trim, blur, scale to 1080p and encode in one go:

```bash
# START/END in seconds; X,Y,W,H is the logo's box in the recording's pixels.
ffmpeg -ss START -to END -i Recording.mov \
  -filter_complex "[0:v]crop=W:H:X:Y,boxblur=24:4[logo];[0:v][logo]overlay=X:Y,scale=1920:-2,fps=30[v]" \
  -map "[v]" -c:v libx264 -crf 22 -preset slow -pix_fmt yuv420p -an -movflags +faststart \
  undertitle-review.mp4
```

If the logo shows in two places, chain a second crop, blur and overlay, or
use `enable='between(t,A,B)'` on the overlay to blur only while it's on
screen. Watch the result through once. Check for the logo, for anything
personal (account name, avatar, notifications) and for the strip being
readable. Then attach `undertitle-review.mp4` under App Review Information →
Attachment.

Apple publishes no format or size limit for review attachments. App Review
watches them in a browser, so an H.264 `.mp4` at 1080p is the safe choice
(about 20 to 40 MB for two minutes at CRF 22). Developer forums report
uploads stuck at "Processing" and fixed by a lowercase `.mp4` extension. If
it still won't upload, put a private, unlisted link to the video in the
review notes instead, and never a public one.

**Notes** (4,000 characters at most):

```text
Undertitle is a menu-bar app. It has no Dock icon and no main window. On first launch a welcome window opens. After that the app lives behind its glyph in the menu bar, a small screen with a line under it.

WHAT IT DOES
When a browser video is put into picture-in-picture, many streaming players keep drawing their subtitles on the web page, so the floating window has none. Undertitle draws the current subtitle line on a click-through strip under the floating window.

THE COMPANION EXTENSION
The app works with a free browser extension of ours, published on the Chrome Web Store: https://chromewebstore.google.com/detail/undertitle/hbjhlndglkflmnnjmkkcdjlfchlnpccb
The extension reads the subtitle line the player is showing and sends it to the app over a WebSocket on 127.0.0.1:38917. This is why the app has the com.apple.security.network.server entitlement. The server binds to the loopback interface only and accepts connections only from browser extensions (Origin chrome-extension://). The app makes no outgoing network connections.

HOW TO TRY IT
1. Open Undertitle. In the welcome window, click "Add the extension". It opens the extension's Chrome Web Store page. Add it to Google Chrome.
2. In Chrome, open a title on the supported video site (shown on the extension's store page and in its install dialog). Turn subtitles on in the player and play.
3. Click the Undertitle button in Chrome's toolbar, or press Option-Shift-P. The video pops out into picture-in-picture, and the current subtitle line appears on a glass strip under the floating window.
4. Drag and resize the floating window: the strip follows. Move the pointer over the window: the strip fades so the window's own buttons work.
5. The welcome window ticks off each step as it happens. The menu's Connection section shows the extension as Connected and the floating video as found.

Step 2 needs a subscription to that streaming service, so the attached screen recording shows every step on a real Mac.

Without the extension, the menu reads "Waiting for the browser extension" and nothing else happens. That's expected.

PERMISSIONS
None. The app finds the picture-in-picture window in the window server's list (CGWindowListCopyWindowInfo) by its layer, size and owning browser. It never reads window titles, so it needs neither Screen Recording nor Accessibility.

OPEN AT LOGIN
Off until the person turns it on with the "Open at login" switch in the welcome window, the menu or Settings. It uses SMAppService.

CONTENT
Undertitle doesn't download, store or redistribute subtitles. It shows only the line the person's own player is already showing, while it shows it, and keeps nothing.
```
