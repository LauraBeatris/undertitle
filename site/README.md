# undertitle · site

The landing page at [undertitle.app](https://undertitle.app). Next.js, no Tailwind.

```bash
npm install
npm run dev
```

It needs no environment variables. `.env.example` lists the one optional setting.

### routes

- `/`: the landing page, in `app/(site)/page.tsx`.
- `/guides/subtitles-in-picture-in-picture`: the guide for people searching for the problem.
- `/privacy`: the privacy policy. The extension's store listing links to it.
- `/extension`: redirects to the extension's store listing; see `EXTENSION_STORE_URL` in `lib/site.ts`.
- `/waitlist`: redirects to `/`. The waitlist is closed, and the link was shared.

Every page shares `app/(site)/layout.tsx`: the menu bar, the footer and the call-to-action strip. The strip and the closing section on each page link to the source on GitHub, until there is a Mac App Store link to put there.

### where things live

- `app/globals.css` holds the tokens and every style.
- `lib/site.ts` is the one source for the name, domain, price, requirements and contact address. The SEO tags, sitemap, structured data and price card all read from it.
- `lib/routes.ts` names the internal paths.
- `components/hero-stage.tsx` is the interactive desktop: switch to Mail and the video flies into picture-in-picture.
- `lib/subtitles.ts` is the shared clock, so every strip on the page shows the same line at the same time.
- `lib/share-card.tsx` draws the Open Graph images. Each page passes its own line for the strip.
- `app/icon.svg` is the favicon source: a dark picture with a light subtitle strip. After changing it, run `npm run icons` to regenerate `app/favicon.ico` and `app/apple-icon.png`.

### email

The site sends no email and collects no addresses. The waitlist it used to have is closed.

`public/email/logo.png` is the logo Undertitle's emails load from undertitle.app, so it has to stay at that path.
