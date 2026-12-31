import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

/** This computer's own addresses, so a phone on the same Wi-Fi can open the development site. */
const here = Object.values(networkInterfaces())
  .flatMap((list) => list ?? [])
  .filter((n) => n.family === "IPv4" && !n.internal)
  .map((n) => n.address);

/** Proves to Google that the old address is ours. It has to answer there, or Search Console can't be told about the move. */
const proof = "google5cf586d124ce5440\\.html";

const nextConfig: NextConfig = {
  // The site lived on Vercel's address before it had its own. Links to it still work.
  redirects: async () => [
    {
      source: `/:path((?!${proof}$).*)`,
      has: [{ type: "host", value: "afterhourslabs\\.vercel\\.app" }],
      destination: "https://www.afterhourslabs.space/:path",
      permanent: true,
    },
  ],
  allowedDevOrigins: here,
  agentRules: false,
  experimental: { agentUpgrade: false, agentFeedback: false },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
