import { expect, test as setup } from "@playwright/test";

// Admin de supabase/seed.sql: solo existe en la base local.
setup("ingresar", async ({ page }) => {
  await page.goto("/ingresar");
  await page.getByLabel("Mail").fill("admin@base.local");
  await page.getByLabel("Contraseña", { exact: true }).fill("cacheuta-local");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/\/dia\/\d{4}-\d{2}-\d{2}$/);
  await page.context().storageState({ path: "e2e/.auth/admin.json" });
});
