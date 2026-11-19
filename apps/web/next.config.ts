import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@fizzranked/db", "@fizzranked/email"],
};

export default nextConfig;
