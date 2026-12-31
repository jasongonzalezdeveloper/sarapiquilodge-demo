import { expect, test as base, type Page } from "@playwright/test";

/** Subcarpeta donde se publica (vacía en local). */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Toda prueba falla si la consola muestra errores. */
const test = base.extend<{ errors: string[] }>({
  page: async ({ page }, provide) => {
    const goto = page.goto.bind(page);
    page.goto = (url, options) => goto(`${BASE}${url}`, options);
    await provide(page);
  },
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await use(errors);
      expect(errors, "errores de consola").toEqual([]);
    },
    { auto: true },
  ],
});

async function noOverflow(page: Page) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(extra, `desborde horizontal en ${page.url()}`).toBeLessThanOrEqual(0);
}

async function imagesLoad(page: Page) {
  const sources = await page.locator("img").evaluateAll((all) => all.map((img) => img.getAttribute("src")!));
  for (const src of new Set(sources)) {
    expect((await page.request.get(src)).ok(), `imagen rota: ${src}`).toBe(true);
  }
}

async function login(page: Page, path = "/admin") {
  await page.goto(path);
  await page.getByRole("button", { name: "Acceder" }).click();
}

const amount = (text: string | null) => Number((text ?? "").replace(/\D/g, ""));
const occupancyText = (page: Page) => page.getByTestId("tipo-habitacion").allInnerTexts();

async function pickRoom(page: Page, query = "") {
  await page.goto(`/disponibilidad${query}`);
  await page.getByRole("button", { name: /^Agregar: habitaciones de/ }).first().click();
}

async function bookAsGuest(page: Page, name: string, query = "?llegada=2027-01-11&salida=2027-01-13") {
  await pickRoom(page, query);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("Nombre completo").fill(name);
  await page.getByLabel("WhatsApp").fill("8888 1234");
  await page.getByLabel("Correo").fill("prueba@ejemplo.com");
  await page.getByLabel("Cédula o pasaporte").fill("1-1111-1111");
  await page.getByRole("checkbox", { name: /Acepto que/ }).check();
  await page.getByRole("button", { name: "Revisar y pagar anticipo" }).click();
  await page.getByRole("button", { name: /^Pagar ₡/ }).click();
  await page.getByRole("button", { name: "Aprobar pago (simulado)" }).click();
  await expect(page.getByRole("heading", { name: "¡Reserva confirmada!" })).toBeVisible();
  return (await page.getByTestId("codigo").innerText()).trim();
}

test("ninguna pantalla se desborda ni muestra errores", async ({ page }) => {
  for (const path of ["/", "/disponibilidad", "/tours", "/mi-reserva?codigo=SL-2027-0114", "/politicas", "/privacidad", "/demo"]) {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    await noOverflow(page);
    await imagesLoad(page);
  }
  await login(page);
  for (const path of [
    "/admin/hoy", "/admin/calendario", "/admin/reservas", "/admin/reservas/detalle?id=SL-2027-0114",
    "/admin/reservas/check-in?id=SL-2027-0114", "/admin/reservas/extender?id=SL-2027-0114", "/admin/checkin",
    "/admin/limpieza", "/admin/habitaciones", "/admin/nueva", "/admin/tarifas", "/admin/reportes",
    "/admin/ajustes", "/admin/cierre",
  ]) {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.getByText("Cargando...")).toHaveCount(0);
    await noOverflow(page);
    await page.screenshot({ path: `test-results/capturas/${test.info().project.name}${path.replaceAll(/[/?=]/g, "-")}.png`, fullPage: true });
  }
});

test("el panel pide entrar y se llega desde el pie de la página pública", async ({ page }) => {
  await page.goto("/admin/hoy");
  await expect(page.getByRole("button", { name: "Acceder" })).toBeVisible();
  await page.goto("/");
  await page.getByRole("link", { name: "Acceso administración" }).click();
  await expect(page.getByRole("button", { name: "Acceder" })).toBeVisible();
});

test("en celular hay accesos rápidos y menú hamburguesa", async ({ page, isMobile }) => {
  test.skip(!isMobile, "solo celular");
  await login(page, "/admin/hoy");
  const quick = page.getByRole("navigation", { name: "Accesos rápidos" });
  await expect(quick.getByRole("link", { name: "Hoy" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("link", { name: "Check-in rápido" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Nueva reserva" })).toBeVisible();

  await page.getByRole("button", { name: "Abrir menú" }).click();
  await page.getByRole("navigation", { name: "Panel" }).getByRole("link", { name: "Tarifas" }).click();
  await expect(page.getByRole("heading", { name: "Tarifas", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Abrir menú" })).toBeVisible();

  for (const path of ["/", "/disponibilidad", "/mi-reserva"]) {
    await page.goto(path);
    await page.getByRole("button", { name: "Abrir menú" }).click();
    await expect(page.getByRole("navigation", { name: "Menú" }).getByRole("link", { name: "Mi reserva" })).toBeVisible();
    await noOverflow(page);
  }
});

test("1 y 8: reservar y pagar aparece en el panel, persiste y se puede reiniciar", async ({ page }) => {
  await page.goto("/disponibilidad?llegada=2027-01-11&salida=2027-01-13");
  const before = await occupancyText(page);
  const code = await bookAsGuest(page, "Prueba Huésped");

  await page.goto("/disponibilidad?llegada=2027-01-11&salida=2027-01-13");
  expect(await occupancyText(page)).not.toEqual(before);

  await login(page, "/admin/hoy");
  await expect(page.getByTestId("llegada").filter({ hasText: "Prueba Huésped" })).toBeVisible();
  await page.goto("/admin/calendario");
  await expect(page.locator(`a[href="${BASE}/admin/reservas/detalle/?id=${code}"]`).first()).toBeAttached();
  await page.goto("/admin/reservas");
  await expect(page.getByTestId("reserva").filter({ hasText: "Prueba Huésped" })).toBeVisible();

  await page.reload();
  await expect(page.getByTestId("reserva").filter({ hasText: "Prueba Huésped" })).toBeVisible();

  await page.goto("/demo");
  await page.getByRole("button", { name: "Reiniciar datos de ejemplo" }).click();
  await page.getByRole("button", { name: "Sí, reiniciar" }).click();
  await page.goto("/admin/reservas");
  await expect(page.getByTestId("reserva").first()).toBeVisible();
  await expect(page.getByText("Prueba Huésped")).toHaveCount(0);
});

test("2: se resuelve la extensión pendiente y se ve en Mi reserva", async ({ page }) => {
  await login(page, "/admin/reservas/extender?id=SL-2027-0114");
  await expect(page.getByTestId("opcion").first()).toBeVisible();
  await page.getByRole("button", { name: "Confirmar y avisar por WhatsApp" }).click();
  await expect(page.getByText(/^Aprobado:/)).toBeVisible();
  await page.goto("/mi-reserva?codigo=SL-2027-0114");
  await expect(page.getByText("Extensión aprobada")).toBeVisible();
});

test("2b: la solicitud hecha por el huésped llega al panel y se puede rechazar", async ({ page }) => {
  await page.goto("/mi-reserva?codigo=SL-2027-0106");
  await page.getByRole("button", { name: "Solicitar extensión" }).click();
  await expect(page.getByText("Solicitud enviada, pendiente de respuesta")).toBeVisible();
  await login(page, "/admin/reservas/extender?id=SL-2027-0106");
  await page.getByRole("button", { name: "Avisar que no hay disponibilidad" }).click();
  await expect(page.getByText(/^No hay disponibilidad/)).toBeVisible();
  await page.goto("/mi-reserva?codigo=SL-2027-0106");
  await expect(page.getByText("Respuesta a su solicitud")).toBeVisible();
});

test("3: check-in normal y rápido cambian estados y montos", async ({ page }) => {
  await login(page, "/admin/checkin");
  const pending = await page.getByTestId("llegada").count();
  expect(pending).toBe(3);
  await page.getByTestId("llegada").filter({ hasText: "Carlos Mora" }).click();
  await page.getByRole("checkbox", { name: "Identificación verificada" }).check();
  await page.getByRole("checkbox", { name: "Llave entregada" }).check();
  await page.getByRole("button", { name: "Completar check-in" }).click();
  await expect(page).toHaveURL(/\/admin\/hoy/);
  await expect(page.getByTestId("llegada")).toHaveCount(2);
  await page.goto("/mi-reserva?codigo=SL-2027-0114");
  await expect(page.getByTestId("saldo")).toContainText("₡0");
});

test("4: check-out manda la habitación a limpieza y se puede marcar lista", async ({ page }) => {
  await login(page, "/admin/hoy");
  await page.getByTestId("salida").filter({ hasText: "Familia Vega" }).getByRole("link", { name: /check-out/i }).click();
  await page.getByRole("checkbox", { name: "Llave devuelta" }).check();
  await page.getByRole("button", { name: /completar check-out/i }).click();
  await expect(page.getByText(/Check-out listo/)).toBeVisible();
  await page.goto("/admin/limpieza");
  const room = page.getByTestId("limpieza-106");
  await room.getByRole("button", { name: "Empezar limpieza" }).click();
  await room.getByRole("button", { name: "Marcar lista" }).click();
  await expect(room).toContainText("✓ Lista");
});

test("5: crear una reserva por teléfono", async ({ page }) => {
  await login(page, "/admin/nueva");
  await page.getByLabel("Nombre").fill("Llamada Prueba");
  await page.getByLabel("Teléfono / WhatsApp").fill("8888 4321");
  await page.getByLabel("Cómo llegó").selectOption("telefono");
  await page.getByRole("checkbox", { name: /^Hab\./ }).first().check();
  await page.getByRole("button", { name: "Ya pagó por SINPE" }).click();
  await expect(page).toHaveURL(/\/admin\/reservas\/detalle\/\?id=SL-2027-\d{4}/);
  await expect(page.getByText("Llamada Prueba").first()).toBeVisible();
});

test("6: el cierre bloquea la página pública y reabrir la restaura", async ({ page }) => {
  await login(page, "/admin/cierre");
  await page.getByRole("button", { name: "Activar cierre y bloquear fechas" }).click();
  await page.getByRole("button", { name: "Sí, activar el cierre" }).click();
  await expect(page.getByText("El hospedaje está cerrado.")).toBeVisible();

  await page.goto("/");
  await expect(page.getByText(/El río creció/)).toBeVisible();
  await noOverflow(page);
  await page.goto("/disponibilidad?llegada=2027-01-11&salida=2027-01-13");
  await expect(page.getByText(/Estamos cerrados/)).toBeVisible();
  await expect(page.getByTestId("tipo-habitacion")).toHaveCount(0);

  await page.goto("/admin/cierre");
  await page.getByRole("button", { name: "Reabrir hospedaje" }).click();
  await page.goto("/disponibilidad?llegada=2027-01-11&salida=2027-01-13");
  await expect(page.getByTestId("tipo-habitacion").first()).toBeVisible();
});

test("7: una tarifa nueva cambia el precio de la siguiente reserva", async ({ page }) => {
  await pickRoom(page, "?llegada=2027-01-11&salida=2027-01-13&personas=1");
  const before = amount(await page.getByTestId("total").textContent());
  await login(page, "/admin/tarifas");
  await page.getByLabel("1 persona", { exact: false }).first().fill("20000");
  await page.getByRole("button", { name: "Guardar tarifas" }).click();
  await expect(page.getByText("Tarifas guardadas.", { exact: false })).toBeVisible();
  await pickRoom(page, "?llegada=2027-01-11&salida=2027-01-13&personas=1");
  expect(amount(await page.getByTestId("total").textContent())).toBeGreaterThan(before);
});

test("9: filtrar por aire y ducha, y cambiar una habitación cambia los resultados", async ({ page }) => {
  const url = "/disponibilidad?llegada=2027-02-01&salida=2027-02-03&aire=1&ducha=1";
  await page.goto(url);
  await expect(page.getByTestId("tipo-habitacion").first()).toBeVisible();
  const cards = await occupancyText(page);
  expect(cards.length).toBeGreaterThan(0);
  for (const card of cards) {
    expect(card).not.toMatch(/sin aire|ventilador|sin ducha|baño compartido/i);
  }
  await login(page, "/admin/habitaciones");
  await page.getByTestId("habitacion-101").getByRole("button", { name: /editar/i }).click();
  await page.getByRole("checkbox", { name: /aire/i }).uncheck();
  await page.getByRole("button", { name: /^Guardar/ }).click();
  const warning = page.getByRole("button", { name: "Guardar de todas formas" });
  if (await warning.isVisible()) await warning.click();
  await page.goto(url);
  await expect(page.getByTestId("tipo-habitacion").first()).toBeVisible();
  expect(await occupancyText(page)).not.toEqual(cards);
});

test("10: el total cambia con personas y comidas", async ({ page }) => {
  await pickRoom(page, "?llegada=2027-02-01&salida=2027-02-03&personas=1");
  const total = async () => amount(await page.getByTestId("total").textContent());
  const one = await total();
  await page.getByRole("button", { name: "Agregar: personas en total" }).click();
  const two = await total();
  expect(two).toBeGreaterThan(one);
  await page.getByRole("checkbox", { name: /Desayuno/ }).check();
  expect(await total()).toBe(two + 2 * 2 * 3500);
});

test("11: cada tour abre su detalle con el mensaje de WhatsApp", async ({ page }) => {
  await page.goto("/tours");
  const hrefs = await page.locator(`a[href^="${BASE}/tours/"]`).evaluateAll((all) => all.map((a) => a.getAttribute("href")!));
  // Sin la subcarpeta (goto la agrega) y sin el enlace a la lista misma.
  const links = [...new Set(hrefs.map((h) => h.slice(BASE.length)).filter((h) => h !== "/tours/"))];
  expect(links.length).toBe(7);
  for (const href of links) {
    await page.goto(href);
    const title = (await page.locator("h1").innerText()).trim();
    const whatsapp = page.getByRole("link", { name: "Consultar por WhatsApp" });
    await expect(whatsapp).toBeVisible();
    expect(decodeURIComponent((await whatsapp.getAttribute("href"))!)).toContain(title.replace(/^Tour (de |en )/i, "").toLowerCase());
    await noOverflow(page);
  }
});

test("los formularios vienen llenos: se reserva sin escribir nada", async ({ page }) => {
  await pickRoom(page, "?llegada=2027-01-11&salida=2027-01-13");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Revisar y pagar anticipo" }).click();
  await page.getByRole("button", { name: /^Pagar ₡/ }).click();
  await page.getByRole("button", { name: "Aprobar pago (simulado)" }).click();
  await expect(page.getByRole("heading", { name: "¡Reserva confirmada!" })).toBeVisible();

  await page.goto("/mi-reserva");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByTestId("saldo")).toBeVisible();

  await login(page, "/admin/nueva");
  await page.getByRole("button", { name: "Ya pagó por SINPE" }).click();
  await expect(page).toHaveURL(/\/admin\/reservas\/detalle\/\?id=SL-2027-\d{4}/);

  await page.goto("/admin/habitaciones");
  await page.getByRole("button", { name: "Nueva habitación" }).click();
  await expect(page.getByLabel("Número")).toHaveValue("109");
  await page.getByLabel("Piso").selectOption("2");
  await expect(page.getByLabel("Número")).toHaveValue("207");
});
