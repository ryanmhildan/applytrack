import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Almost every page depends on the signed-in user's session, so the app
  // renders dynamically per request instead of using Cache Components.
  cacheComponents: false,
  // Keep the Postgres driver out of the server bundle.
  serverExternalPackages: ["pg", "@prisma/adapter-pg"],
  experimental: {
    serverActions: {
      // Profile photos up to 5 MB (src/lib/avatar.ts) plus multipart overhead.
      bodySizeLimit: "6mb",
    },
  },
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
