import type { NextConfig } from "next";
import { EXTENSION } from "./lib/routes";
import { EXTENSION_STORE_URL } from "./lib/site";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,

  async redirects() {
    return [
      // The manifesto was retired; old links land on the home page instead of a 404.
      { source: "/manifesto", destination: "/", permanent: true },
      // The waitlist is closed; links that were shared land on the home page.
      { source: "/waitlist", destination: "/", permanent: true },
      // /extension stands in for the store listing until there is one; see EXTENSION_STORE_URL.
      ...(EXTENSION_STORE_URL ? [{ source: EXTENSION, destination: EXTENSION_STORE_URL, permanent: false }] : []),
    ];
  },
};

export default nextConfig;
