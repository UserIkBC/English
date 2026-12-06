import { expect, test } from "@playwright/test";

test("sin conexión se puede practicar entrando por enlaces", async ({ page, context }) => {
  test.setTimeout(60_000); // la primera visita precachea todas las páginas
  await page.goto("/exam");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.getByRole("link", { name: /Textos breves/ }).click();
  await expect(page.getByRole("heading", { name: "Textos breves" })).toBeVisible();
  await page.getByRole("radio").first().click();
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByText(/of 1 correct/)).toBeVisible();

  await page.getByRole("link", { name: "Exam" }).first().click();
  await page.getByRole("link", { name: /Párrafos que faltan/ }).click();
  await expect(page.getByRole("button", { name: /^Gap 1/ })).toBeVisible();
  await context.setOffline(false);
});
