import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Don't generate AGENTS.md (instructions for AI coding tools) on every `next dev`.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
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
