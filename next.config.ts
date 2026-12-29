import type { NextConfig } from "next";

// Demo sin backend: todo se calcula en el navegador, por eso no se activa cacheComponents.
// Sale como archivos estáticos (carpeta out/) para publicarse en GitHub Pages.
const nextConfig: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  trailingSlash: true,
  images: { unoptimized: true },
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
