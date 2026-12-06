import { expect, test } from "@playwright/test";

test("desde Hoy se abre la historia del día, se ve una expresión y se marca como leída", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const card = page.getByRole("link", { name: /Historia del día/ });
  await card.click();
  await expect(page).toHaveURL(/\/leer\/s-[a-z0-9-]+$/);

  await page.getByRole("button", { name: /^Ver ficha:/ }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Marcar como leída" }).click();
  await expect(page.getByText("Leída ✓")).toBeVisible();

  await page.goto("/leer", { waitUntil: "networkidle" });
  await expect(page.getByText("Leída", { exact: true })).toHaveCount(1);
});
