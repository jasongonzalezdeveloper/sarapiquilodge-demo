import type { NextConfig } from "next";

// Demo sin backend: todo se calcula en el navegador, por eso no se activa cacheComponents.
const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
