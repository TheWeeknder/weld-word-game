import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev server only: let phones on your home Wi-Fi (e.g. 192.168.1.20) load
  // the game, so you can test multiplayer and the room QR code on a real
  // phone. Has no effect on the production build.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  cacheComponents: true,
  // Old addresses from before "Other modes": /solo (pick a mode) and
  // /friends (create or join a room) both live on /modes now. Permanent, so
  // old links and bookmarks keep working.
  async redirects() {
    return [
      { source: "/solo", destination: "/modes", permanent: true },
      { source: "/friends", destination: "/modes", permanent: true },
    ];
  },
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
