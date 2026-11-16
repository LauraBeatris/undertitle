import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/** No lastModified: a date that changes on every build tells crawlers nothing and keeps this route dynamic. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE.url, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE.url}/waitlist`, changeFrequency: "monthly", priority: 0.8 },
  ];
}
