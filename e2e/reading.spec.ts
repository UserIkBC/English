import { expect, test } from "@playwright/test";

test("practicar párrafos que faltan en móvil", async ({ page }) => {
  await page.goto("/exam", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Párrafos que faltan/ }).click();
  await expect(page.getByRole("heading", { name: "Párrafos que faltan" })).toBeVisible();

  for (let n = 1; n <= 5; n++) {
    await page.getByRole("button", { name: new RegExp(`^Gap ${n}`) }).click();
    const free = page.locator('button[aria-disabled="false"]').filter({ hasNotText: /^Gap/ });
    await free.first().click();
  }

  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByText(/of 5 correct/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Next" })).toBeVisible();
});

test("la barra de pestañas no tapa el botón de comprobar", async ({ page }) => {
  await page.goto("/exam/reading/r-short-mc");
  await page.getByRole("radio").first().click();
  const btn = page.getByRole("button", { name: "Check" });
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await expect(page.getByText(/of 1 correct/)).toBeVisible();
});
