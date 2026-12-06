import { expect, test } from "@playwright/test";

const CASES: [string, RegExp][] = [
  ["/leer", /\/read$/],
  ["/examen", /\/exam$/],
  ["/examen/simulacro/reading", /\/exam\/mock\/reading$/],
  ["/examen/reading/r-short-mc", /\/exam\/reading\/r-short-mc$/],
  ["/notas", /\/notes$/],
  ["/cuenta", /\/account$/],
];

for (const [from, to] of CASES) {
  test(`old Spanish route ${from} redirects to the English one`, async ({ page }) => {
    await page.goto(from);
    await expect(page).toHaveURL(to);
  });
}
