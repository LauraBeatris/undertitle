# undertitle · site

The landing page at [undertitle.app](https://undertitle.app). Next.js, no Tailwind.

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` to make the waitlist save addresses. Without it, the form still works and logs the address instead.

### routes

- `/`: the landing page, in `app/(site)/page.tsx`.
- `/manifesto`: why Undertitle exists.
- `/guides/subtitles-in-picture-in-picture`: the guide for people searching for the problem.
- `/waitlist`: a focused page for shared links, with one picture, one line and the form. It sits outside the `(site)` group on purpose, so it has no menu bar or footer.

Home, the manifesto and the guides share `app/(site)/layout.tsx`: the menu bar, the footer and the call-to-action strip.

### where things live

- `app/globals.css` holds the tokens and every style.
- `lib/site.ts` is the one source for the name, domain, price, requirements and contact address. The SEO tags, sitemap, structured data and price card all read from it.
- `lib/routes.ts` names the internal paths.
- `components/hero-stage.tsx` is the interactive desktop: switch to Mail and the video flies into picture-in-picture.
- `lib/subtitles.ts` is the shared clock, so every strip on the page shows the same line at the same time.
- `lib/share-card.tsx` draws the Open Graph images. Each page passes its own line for the strip.
- `app/icon.svg` is the favicon source: a dark picture with a light subtitle strip. After changing it, run `npm run icons` to regenerate `app/favicon.ico` and `app/apple-icon.png`.

### the waitlist

`components/waitlist-form.tsx` posts to `joinWaitlist` in `app/actions.ts`. It rate-limits by IP (`lib/rate-limit.ts`), saves the address as a Resend contact in the waitlist segment, and sends a `waitlist.joined` event. That event starts the "Undertitle waitlist welcome" automation in Resend, which sends the welcome note in English or Portuguese from the templates `undertitle-waitlist-welcome-en` and `-pt`. Edit the copy there, not here. `.env.example` lists the two variables it reads.

`public/email/logo.png` is the logo those templates load from undertitle.app, so it has to stay at that path.
