import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

/** This computer's own addresses, so a phone on the same Wi-Fi can open the development site. */
const here = Object.values(networkInterfaces())
  .flatMap((list) => list ?? [])
  .filter((n) => n.family === "IPv4" && !n.internal)
  .map((n) => n.address);

const nextConfig: NextConfig = {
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
