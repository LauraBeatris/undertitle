import type { NextConfig } from "next";
import { EXTENSION } from "./lib/routes";
import { EXTENSION_STORE_URL } from "./lib/site";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,

  /** /extension stands in for the store listing until there is one; see EXTENSION_STORE_URL. */
  async redirects() {
    if (!EXTENSION_STORE_URL) return [];
    return [{ source: EXTENSION, destination: EXTENSION_STORE_URL, permanent: false }];
  },
};

export default nextConfig;
