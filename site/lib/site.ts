import { EXTENSION } from "./routes";

/**
 * One source for the facts every search engine, social card and structured-data block repeats.
 * Change the domain here (or set NEXT_PUBLIC_SITE_URL) and the canonical URL, sitemap, robots
 * and Open Graph tags all follow.
 */
export const SITE = {
  name: "Undertitle",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://undertitle.app",

  /** Under 60 characters, so the whole title shows in search results. */
  title: "Undertitle: subtitles for picture-in-picture on your Mac",
  /** Under 160 characters, so search results don't cut it off. */
  description:
    "Undertitle puts subtitles back on your browser's picture-in-picture window: a Liquid Glass strip for macOS that shows each line under the floating video.",
  tagline: "Subtitles that stay with the picture.",

  requires: "macOS 26 or later",

  /** A Resend inbox, and the address Undertitle's emails come from, so replies land in the same place. */
  email: "hello@undertitle.app",

  /** The public source: the Mac app, the extension and this site, under the MIT license. */
  repo: "https://github.com/LauraBeatris/undertitle",

  /** How the Mac app installs. The page shows it and copies it as written. */
  brew: "brew install --cask laurabeatris/tap/undertitle",
} as const;

/**
 * Where the browser extension is listed. The Mac app's setup window opens undertitle.app/extension,
 * so the listing can move without shipping a new app.
 *
 * Empty while the extension isn't in a store: /extension is a page that says so and points to the source.
 * Paste the store URL here and /extension becomes a temporary (307) redirect to it, set up in next.config.ts,
 * and drops out of the sitemap. Temporary, so browsers don't cache it if the listing changes later.
 */
export const EXTENSION_STORE_URL: string =
  "https://chromewebstore.google.com/detail/undertitle/hbjhlndglkflmnnjmkkcdjlfchlnpccb";

/**
 * Where the site's own links to the extension go. Once it's in a store, straight to the listing: linking /extension
 * would send crawlers through the redirect on every page, and Search Console flags it as "Page with redirect".
 * /extension stays for the Mac app's setup window.
 */
export const EXTENSION_LINK: string = EXTENSION_STORE_URL || EXTENSION;
