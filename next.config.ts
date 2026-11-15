import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Almost every page depends on the signed-in user's session, so the app
  // renders dynamically per request instead of using Cache Components.
  cacheComponents: false,
  // Native SQLite driver must not be bundled.
  serverExternalPackages: ["better-sqlite3", "@prisma/adapter-better-sqlite3"],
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
