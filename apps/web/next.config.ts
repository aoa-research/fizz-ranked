import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@fizzranked/db", "@fizzranked/email"],
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/studio-play/level-run",
          destination: "/studio-play/index.html",
        },
        {
          source: "/play/:path*",
          destination: "/studio-play/play/:path*",
        },
        {
          source: "/metro-clicks/:path*",
          destination: "/studio-play/metro-clicks/:path*",
        },
      ],
      afterFiles: [
        {
          source: "/studio-play/level-run",
          destination: "/studio-play/index.html",
        },
        {
          source: "/studio-play/level-run/:path*",
          destination: "/studio-play/index.html",
        },
      ],
    };
  },
};

export default nextConfig;
