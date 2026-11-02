import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@fizzranked/auth", "@fizzranked/db", "@fizzranked/email"],
};

export default nextConfig;
