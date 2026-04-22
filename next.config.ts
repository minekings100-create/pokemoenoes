import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Pin Turbopack project root. Fixes a Windows/Git-Bash edge case where
  // Turbopack walks too far up the tree and tries to resolve tailwindcss
  // from C:\Users\pc instead of the project dir.
  turbopack: {
    root: path.resolve(process.cwd()),
  },
};

export default nextConfig;
