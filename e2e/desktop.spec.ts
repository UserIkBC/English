import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 800 } });

test("en el ordenador la navegación es una barra lateral", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Secciones" });
  await expect(nav.getByText("English", { exact: true })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Legal English" })).toBeVisible();
  const box = (await nav.boundingBox())!;
  expect(box.x).toBe(0);
  expect(box.height).toBeGreaterThan(700);
  const main = (await page.locator("main").boundingBox())!;
  expect(main.x).toBeGreaterThanOrEqual(box.width);
});

test("en el ordenador el texto queda a la izquierda y las preguntas a la derecha", async ({ page }) => {
  await page.goto("/examen/reading/r-mc-5");
  const passage = (await page.locator('[data-pane="passage"]').boundingBox())!;
  const answers = (await page.locator('[data-pane="answers"]').boundingBox())!;
  expect(passage.x + passage.width).toBeLessThanOrEqual(answers.x);
  expect(Math.abs(passage.y - answers.y)).toBeLessThan(5);
});

test("a 950px la barra lateral no tapa el contenido", async ({ page }) => {
  await page.setViewportSize({ width: 950, height: 800 });
  await page.goto("/examen");
  const nav = (await page.getByRole("navigation", { name: "Secciones" }).boundingBox())!;
  const first = (await page.getByRole("link", { name: /Textos breves/ }).boundingBox())!;
  expect(first.x).toBeGreaterThanOrEqual(nav.width);
});
