import type { MetadataRoute } from "next";
import { EXTENSION_STORE_URL, SITE } from "@/lib/site";

/** No lastModified: a date that changes on every build tells crawlers nothing and keeps this route dynamic. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE.url, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE.url}/waitlist`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE.url}/guides/subtitles-in-picture-in-picture`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE.url}/manifesto`, changeFrequency: "yearly", priority: 0.5 },
    // Once the extension is in a store, /extension only redirects there, and a redirect doesn't belong in a sitemap.
    ...(EXTENSION_STORE_URL
      ? []
      : [{ url: `${SITE.url}/extension`, changeFrequency: "monthly" as const, priority: 0.6 }]),
  ];
}
