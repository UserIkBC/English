import { expect, test } from "@playwright/test";

test("desde Hoy se abre la historia del día, se ve una expresión y se marca como leída", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const card = page.getByRole("link", { name: /Story of the day/ });
  await card.click();
  await expect(page).toHaveURL(/\/read\/s-[a-z0-9-]+$/);

  await page.getByRole("button", { name: /^See card:/ }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Mark as read" }).click();
  await expect(page.getByText("Read ✓")).toBeVisible();

  await page.goto("/read", { waitUntil: "networkidle" });
  await expect(page.getByText("Read ✓", { exact: true })).toHaveCount(1);
});
