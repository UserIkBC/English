import { expect, test } from "@playwright/test";

test("desde Examen se abre el simulacro de Reading con reloj y primera tarea", async ({ page }) => {
  await page.goto("/exam", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Reading mock exam/ }).click();
  await expect(page).toHaveURL(/\/exam\/mock\/reading$/);
  await page.getByRole("button", { name: "Start mock exam" }).click();
  await expect(page.getByText(/Task 1 of 11/)).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText(/^(40:00|39:5\d)$/);
  await page.getByRole("radio").first().click();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText(/Task 2 of 11/)).toBeVisible();
});

test("desde Examen se abre el simulacro de Listening con audio de 2 escuchas", async ({ page }) => {
  await page.goto("/exam", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Listening mock exam/ }).click();
  await expect(page).toHaveURL(/\/exam\/mock\/listening$/);
  await expect(page.getByText(/twice/)).toBeVisible();
  await page.getByRole("button", { name: "Start mock exam" }).click();
  await expect(page.getByText(/Task 1 of 9/)).toBeVisible();
  await expect(page.getByRole("group", { name: "Audio" })).toContainText("of 2");
  await page.getByRole("radio").first().click();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText(/Task 2 of 9/)).toBeVisible();
});
