import { defineConfig, devices } from "@playwright/test";

// e2e local: `pnpm e2e` (lefthook) resetea la base local y corre esto. Una sola base → un worker, en serie.
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  retries: 0,
  reporter: "list",
  timeout: 60_000,
  use: {
    baseURL: "http://localhost:3100",
    timezoneId: "America/Argentina/Buenos_Aires",
    locale: "es-AR",
    viewport: { width: 1280, height: 800 },
    trace: "retain-on-failure",
  },
  // Contra un build: el 404 de /reservas/nueva desde el día solo aparecía ahí.
  webServer: {
    command: "pnpm build && pnpm start -p 3100",
    url: "http://localhost:3100/ingresar",
    reuseExistingServer: false,
    timeout: 180_000,
    // Una variable exportada en la terminal le gana a .env.local: se fija la base local para la app bajo prueba.
    env: { NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321" },
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "chromium",
      testMatch: /\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 }, storageState: "e2e/.auth/admin.json" },
    },
  ],
});
