# undertitle · site

The landing page at [undertitle.app](https://undertitle.app). Next.js, plain CSS.

```bash
npm install
npm run dev
```

No environment variables are needed.

### good to know

- `lib/site.ts` holds the site's facts: name, domain, contact address, repository. Change them there.
- `app/globals.css` holds every style.
- After changing `app/icon.svg`, run `npm run icons`.
- `public/email/logo.png` has to stay at that path: Undertitle's emails load it from undertitle.app.
