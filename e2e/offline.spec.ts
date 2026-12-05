import { expect, test } from "@playwright/test";

test("sin conexión se puede practicar entrando por enlaces", async ({ page, context }) => {
  test.setTimeout(60_000); // la primera visita precachea todas las páginas
  await page.goto("/examen");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.getByRole("link", { name: /Textos breves/ }).click();
  await expect(page.getByRole("heading", { name: "Textos breves" })).toBeVisible();
  await page.getByRole("radio").first().click();
  await page.getByRole("button", { name: "Comprobar" }).click();
  await expect(page.getByText(/de 1 correctas/)).toBeVisible();

  await page.getByRole("link", { name: "Examen" }).first().click();
  await page.getByRole("link", { name: /Párrafos que faltan/ }).click();
  await expect(page.getByRole("button", { name: /^Hueco 1/ })).toBeVisible();
  await context.setOffline(false);
});
