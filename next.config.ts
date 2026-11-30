import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // E2E runs use a separate build dir so they can run alongside `npm run dev`
  distDir: process.env.NEXT_DIST_DIR || ".next",
  reactCompiler: true,
  output: "standalone",
};

export default nextConfig;
