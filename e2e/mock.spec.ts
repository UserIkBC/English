import { expect, test } from "@playwright/test";

test("desde Examen se abre el simulacro de Reading con reloj y primera tarea", async ({ page }) => {
  await page.goto("/examen", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Simulacro de Reading/ }).click();
  await expect(page).toHaveURL(/\/examen\/simulacro\/reading$/);
  await page.getByRole("button", { name: "Empezar simulacro" }).click();
  await expect(page.getByText(/Tarea 1 de 11/)).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText(/^(40:00|39:5\d)$/);
  await page.getByRole("radio").first().click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByText(/Tarea 2 de 11/)).toBeVisible();
});

test("desde Examen se abre el simulacro de Listening con audio de 2 escuchas", async ({ page }) => {
  await page.goto("/examen", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Simulacro de Listening/ }).click();
  await expect(page).toHaveURL(/\/examen\/simulacro\/listening$/);
  await expect(page.getByText(/dos veces/)).toBeVisible();
  await page.getByRole("button", { name: "Empezar simulacro" }).click();
  await expect(page.getByText(/Tarea 1 de 9/)).toBeVisible();
  await expect(page.getByRole("group", { name: "Audio" })).toContainText("de 2");
  await page.getByRole("radio").first().click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByText(/Tarea 2 de 9/)).toBeVisible();
});
