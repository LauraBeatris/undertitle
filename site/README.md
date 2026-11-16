# undertitle · site

The landing page. Next.js, one static route, no Tailwind.

```bash
npm install
npm run dev
```

- `app/page.tsx` lays out the sections; `app/globals.css` holds the tokens and every style.
- `components/hero-stage.tsx` is the interactive desktop: switch to Mail and the video flies into picture-in-picture.
- `lib/subtitles.ts` is the shared clock, so every strip on the page shows the same line at the same time.
