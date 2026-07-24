import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Minimalni produkcioni build (.next/standalone + server.js) za Docker/Coolify.
  output: "standalone",
};

export default nextConfig;
