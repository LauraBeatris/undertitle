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

  price: "1.99",
  currency: "USD",
  requires: "macOS 26 or later",

  /** A Resend inbox, and the address the waitlist emails come from, so replies land in the same place. */
  email: "hello@undertitle.app",
} as const;
