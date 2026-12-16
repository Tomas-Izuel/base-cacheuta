import { expect, test, type Locator, type Page } from "@playwright/test";

// Los flujos que no pueden faltar, en serie sobre la base local recién reseteada (`pnpm e2e`): el 6 y el 8 usan lo
// que cargan los anteriores. Datos ficticios; plan en docs/pipelines/2026-12-16-e2e-playwright/00-plan.md.
test.describe.configure({ mode: "serial" });

const HOY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
// shortcut: fechas atadas a la temporada del seed (2026-12-01 a 2027-03-31); si el seed cambia de temporada, moverlas.
const FUERA = "2027-04-10";
const TEMPORADA = "2027-01-15";
const PROMO_DIA = "2027-01-16";

/** `formatMoney` separa el $ con un espacio duro: se busca con \s. `monto` es para meter en otra regex. */
const monto = (pesos: number) => `\\$\\s${pesos.toLocaleString("es-AR").replaceAll(".", "\\.")}`;
/** Un importe solo, como lo muestra `<Money>`. */
const plata = (pesos: number) => new RegExp(`^${monto(pesos)}$`);

/** Lateral y barra de celular repiten enlaces y textos: el que se ve. */
const visible = (l: Locator) => l.filter({ visible: true }).first();

/** El cajón de una reserva, por su titular (con "Cobrar" abierto queda debajo, aria-hidden). */
const reservaDe = (page: Page, titular: string) =>
  page.getByRole("dialog").filter({ has: page.getByRole("heading", { name: titular }) });

const nuevaReserva = (page: Page) => page.getByRole("dialog", { name: "Nueva reserva" });

async function titular(dialog: Locator, nombre: string, personas: number) {
  await dialog.getByLabel("Nombre y apellido de quien reserva").fill(nombre);
  await dialog.getByLabel("Teléfono").fill("261 555 0101");
  await dialog.getByLabel("Cantidad de personas").fill(String(personas));
}

/** Hora libre (sin horarios de plantilla): los dos Select de Base UI abren sus opciones en un portal. */
async function hora(page: Page, dialog: Locator, h: string, m: string) {
  await dialog.getByRole("combobox", { name: "Hora" }).click();
  await page.getByRole("option", { name: h, exact: true }).click();
  await dialog.getByRole("combobox", { name: "Minutos" }).click();
  await page.getByRole("option", { name: m, exact: true }).click();
}

async function guardar(page: Page, dialog: Locator, fecha: string) {
  await dialog.getByRole("button", { name: "Guardar reserva" }).click();
  await expect(page.getByText("Reserva guardada")).toBeVisible();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(new RegExp(`/dia/${fecha}`));
}

test("1 · reserva en un día puntual fuera de temporada", async ({ page }) => {
  await page.goto(`/dia/${FUERA}`);
  const main = page.getByRole("main");
  await expect(main.getByText("No hay salidas este día")).toBeVisible();
  await main.getByRole("link", { name: "Cargar una reserva" }).click();

  // La regresión del 404: desde el día, /reservas/nueva abre el cajón.
  const dialog = nuevaReserva(page);
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/reservas\/nueva\?/);

  await dialog.getByRole("button", { name: /^Rappel/ }).click();
  await hora(page, dialog, "10", "30");
  await titular(dialog, "Prueba Fuera", 2);
  await expect(dialog.getByText(plata(36_000))).toBeVisible();
  await expect(dialog.getByText(plata(10_800))).toBeVisible();
  await guardar(page, dialog, FUERA);

  await expect(page.getByRole("link", { name: /Rappel.*2 de 8/ })).toBeVisible();
});

test("2 · reserva para hoy", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(new RegExp(`/dia/${HOY}`));
  await visible(page.getByRole("link", { name: "Nueva reserva" })).click();

  const dialog = nuevaReserva(page);
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/reservas/nueva\\?fecha=${HOY}`));
  // Trekking no tiene horarios en el seed: siempre pide la hora, haya o no temporada.
  await dialog.getByRole("button", { name: /^Trekking/ }).click();
  await hora(page, dialog, "18", "30");
  await titular(dialog, "Prueba Hoy", 2);
  await expect(dialog.getByText(plata(30_000))).toBeVisible();
  await guardar(page, dialog, HOY);

  await expect(page.getByRole("link", { name: /Trekking.*2 de 15/ })).toBeVisible();
});

test("3 · reserva desde un horario de la temporada (el +)", async ({ page }) => {
  await page.goto(`/dia/${TEMPORADA}`);
  await page.getByRole("link", { name: "Agregar reserva a Rafting de las 12:00" }).click();

  const dialog = nuevaReserva(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: /^Rafting/ })).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.getByRole("button", { name: /^12:00/ })).toHaveAttribute("aria-pressed", "true");
  await titular(dialog, "Prueba Temporada", 3);
  await expect(dialog.getByText(plata(84_000))).toBeVisible();
  await guardar(page, dialog, TEMPORADA);

  await expect(page.getByRole("link", { name: /Rafting.*3 de 24/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Agregar reserva a Rafting de las 12:00" })).toHaveCount(0);
});

test("5 · reserva con adicionales", async ({ page }) => {
  await page.goto(`/dia/${TEMPORADA}`);
  await page.getByRole("link", { name: "Agregar reserva a Cabalgata de las 14:30" }).click();

  const dialog = nuevaReserva(page);
  await expect(dialog).toBeVisible();
  // Las personas antes del adicional: su cantidad se precarga con ellas.
  await titular(dialog, "Prueba Extras", 2);
  await dialog.getByRole("checkbox", { name: /Transporte/ }).check();
  await expect(dialog.getByLabel("Para cuántas personas")).toHaveValue("2");
  await expect(dialog.getByText(plata(65_000))).toBeVisible();
  await guardar(page, dialog, TEMPORADA);

  // La reserva se abre en el cajón interceptado ([id]): sigue funcionando al lado de "nueva".
  await page.getByRole("link", { name: /Cabalgata.*2 de 12/ }).click();
  await page.getByRole("link", { name: /Prueba Extras/ }).click();
  const reserva = reservaDe(page, "Prueba Extras");
  await expect(reserva).toBeVisible();
  await expect(page).toHaveURL(/\/reservas\/\d+/);
  await expect(reserva.getByText(/Transporte/)).toBeVisible();
  await expect(reserva.getByText(plata(65_000)).first()).toBeVisible();
});

test("4 · reserva con una promo", async ({ page }) => {
  await page.goto("/ajustes/promos");
  await page.getByRole("button", { name: "Agregar promo" }).click();
  const promo = page.getByRole("dialog", { name: "Agregar promo" });
  await promo.getByLabel("Nombre").fill("Promo E2E");
  await promo.getByLabel("¿Para hasta cuántas personas?").fill("4");
  await promo.getByLabel("Precio de la promo, para todo el grupo").fill("100.000");
  for (const item of ["Rafting", "Cabalgata", "Almuerzo"]) await promo.getByRole("checkbox", { name: new RegExp(item) }).check();
  await promo.getByRole("button", { name: "Agregar promo" }).click();
  await expect(promo).toBeHidden();
  await expect(page.getByText("Promo E2E")).toBeVisible();

  await page.goto(`/dia/${PROMO_DIA}`);
  await visible(page.getByRole("link", { name: "Nueva reserva" })).click();
  const dialog = nuevaReserva(page);
  await expect(dialog).toBeVisible();
  await dialog.getByRole("group", { name: "¿Es una promo?" }).getByRole("button", { name: /Promo E2E/ }).click();
  await dialog.getByRole("group", { name: "Horario de Rafting" }).getByRole("button", { name: /^12:00/ }).click();
  await dialog.getByRole("group", { name: "Horario de Cabalgata" }).getByRole("button", { name: /^14:30/ }).click();
  await titular(dialog, "Prueba Promo", 2);
  await expect(dialog.getByText("Incluido en la promo")).toBeVisible();
  await expect(dialog.getByText(plata(100_000))).toBeVisible();
  await expect(dialog.getByText(plata(129_000))).toBeVisible();
  await guardar(page, dialog, PROMO_DIA);

  // Una reserva por actividad, cada una en su salida.
  await expect(page.getByRole("link", { name: /Rafting.*2 de 24/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Cabalgata.*2 de 12/ })).toBeVisible();

  // Se cobra por pack: un monto, repartido entre las dos reservas.
  await page.getByRole("link", { name: /Rafting.*2 de 24/ }).click();
  await page.getByRole("link", { name: /Prueba Promo/ }).click();
  const reserva = reservaDe(page, "Prueba Promo");
  await expect(reserva).toBeVisible();
  await reserva.getByRole("button", { name: /^Cobrar/ }).click();
  const cobro = page.getByRole("dialog", { name: /Cobrar/ });
  await cobro.getByRole("button", { name: "Efectivo" }).click();
  await cobro.getByRole("button", { name: /Registrar pago de \$\s100\.000/ }).click();
  await expect(page.getByText("El pago quedó cargado.")).toBeVisible();
  await expect(reserva.getByText("Todo cobrado").first()).toBeVisible();
});

test("6 · cobrar la seña y después el resto", async ({ page }) => {
  await page.goto(`/dia/${HOY}`);
  await page.getByRole("link", { name: /Trekking.*2 de 15/ }).click();
  await page.getByRole("link", { name: /Prueba Hoy/ }).click();
  const reserva = reservaDe(page, "Prueba Hoy");
  await expect(reserva).toBeVisible();

  // Seña por transferencia, con comprobante.
  await reserva.getByRole("button", { name: /^Cobrar/ }).click();
  let cobro = page.getByRole("dialog", { name: /Cobrar/ });
  await cobro.getByLabel("¿Cuánto paga?").fill("9.000");
  await cobro.getByRole("button", { name: "Transferencia" }).click();
  await expect(cobro.getByText("Banco de ejemplo")).toBeVisible();
  await cobro.locator('input[type="file"]').setInputFiles({
    name: "comprobante.png",
    mimeType: "image/png",
    // PNG de 1×1.
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64"),
  });
  await expect(cobro.getByText("comprobante.png")).toBeVisible();
  await cobro.getByRole("button", { name: /Registrar pago de \$\s9\.000/ }).click();
  await expect(page.getByText("El pago quedó cargado.")).toBeVisible();
  await expect(reserva.getByText("Seña cubierta")).toBeVisible();
  await expect(reserva.getByRole("button", { name: "Ver comprobante" })).toBeVisible();

  // El resto, en efectivo: el cobro ya viene con el saldo.
  await reserva.getByRole("button", { name: /^Cobrar \$\s21\.000/ }).click();
  cobro = page.getByRole("dialog", { name: /Cobrar/ });
  await cobro.getByRole("button", { name: "Efectivo" }).click();
  await cobro.getByRole("button", { name: /Registrar pago de \$\s21\.000/ }).click();
  await expect(reserva.getByText("Todo cobrado").first()).toBeVisible();
  // Saldo derivado en cero: no queda nada para cobrar.
  await expect(reserva.getByRole("button", { name: /^Cobrar/ })).toHaveCount(0);
});

test("7 · anotar bajadas", async ({ page }) => {
  await page.goto(`/dia/${HOY}`);
  await visible(page.getByRole("link", { name: "Guías" })).click();
  await page.getByRole("link", { name: "Anotar bajadas" }).click();
  await page.getByRole("button", { name: "Anotar bajadas de Guía Ejemplo Uno" }).click();
  const bajadas = page.getByRole("dialog", { name: "Bajadas de Guía Ejemplo Uno" });
  await bajadas.getByRole("spinbutton", { name: "Bajadas del día de Rafting" }).fill("3");
  await expect(bajadas.getByText(new RegExp(`3 bajadas · ${monto(45_000)}`))).toBeVisible();
  await bajadas.getByRole("button", { name: "Guardar bajadas" }).click();
  await expect(page.getByText("Bajadas guardadas.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Corregir bajadas de Guía Ejemplo Uno" })).toBeVisible();
});

test("8 · ver el balance", async ({ page }) => {
  await page.goto(`/dia/${HOY}`);
  await visible(page.getByRole("link", { name: "Balance" })).click();
  await expect(page).toHaveURL(/\/balance/);
  // 30.000 de la reserva de hoy (flujo 6) + 100.000 del pack de la promo (flujo 4), cobrados hoy.
  await expect(page.getByText(new RegExp(`Entraron ${monto(130_000)}`))).toBeVisible();
  // Las bajadas del flujo 7, todavía sin pagar.
  await expect(page.getByText(new RegExp(`${monto(45_000)} de bajadas de guías`))).toBeVisible();

  await page.getByRole("link", { name: "Ingresos", exact: true }).click();
  await expect(page.getByRole("link", { name: /Prueba Hoy/ }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Prueba Promo/ }).first()).toBeVisible();
});
