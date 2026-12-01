import type { NextConfig } from "next";

// cacheComponents apagado: todo el panel depende de quién está logueado (decisión de la entrega 1).
const nextConfig: NextConfig = {
  // En dev Next imprime los argumentos de cada Server Action: contraseñas y datos personales.
  logging: { serverFunctions: false },
  experimental: {
    // Comprobantes de hasta 3 MB más el sobrante del multipart.
    serverActions: { bodySizeLimit: "4mb" },
  },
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
