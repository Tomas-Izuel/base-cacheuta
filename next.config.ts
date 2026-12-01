import type { NextConfig } from "next";

// cacheComponents apagado: todo el panel depende de quién está logueado (decisión de la entrega 1).
const nextConfig: NextConfig = {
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
