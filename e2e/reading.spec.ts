import { expect, test } from "@playwright/test";

test("practicar párrafos que faltan en móvil", async ({ page }) => {
  await page.goto("/examen", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Párrafos que faltan/ }).click();
  await expect(page.getByRole("heading", { name: "Párrafos que faltan" })).toBeVisible();

  for (let n = 1; n <= 5; n++) {
    await page.getByRole("button", { name: new RegExp(`^Hueco ${n}`) }).click();
    const free = page.locator('button[aria-disabled="false"]').filter({ hasNotText: /^Hueco/ });
    await free.first().click();
  }

  await page.getByRole("button", { name: "Comprobar" }).click();
  await expect(page.getByText(/de 5 correctas/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Siguiente" })).toBeVisible();
});

test("la barra de pestañas no tapa el botón de comprobar", async ({ page }) => {
  await page.goto("/examen/reading/r-short-mc");
  await page.getByRole("radio").first().click();
  const btn = page.getByRole("button", { name: "Comprobar" });
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await expect(page.getByText(/de 1 correctas/)).toBeVisible();
});
