# undertitle · site

The landing page. Next.js, one static route, no Tailwind.

```bash
npm install
npm run dev
```

- `app/page.tsx` lays out the sections; `app/globals.css` holds the tokens and every style.
- `components/hero-stage.tsx` is the interactive desktop: switch to Mail and the video flies into picture-in-picture.
- `lib/subtitles.ts` is the shared clock, so every strip on the page shows the same line at the same time.
- `app/icon.svg` is the favicon source: a dark picture with a light subtitle strip. After changing it, run `npm run icons` to regenerate `app/favicon.ico` and `app/apple-icon.png`.
- `components/waitlist-form.tsx` posts to `joinWaitlist` in `app/actions.ts`, which saves the address as a Resend contact and sends a `waitlist.joined` event. That event starts the "Undertitle waitlist welcome" automation in Resend, which sends the welcome note in English or Portuguese from the templates `undertitle-waitlist-welcome-en` and `-pt`. Edit the copy there. `.env.example` lists the two variables it reads.
