import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 800 } });

const feedback = {
  overall: { scale: 183, cefr: "C1" },
  criteria: {
    content: { score: 4, comment: "Ideas relevantes" },
    communicativeAchievement: { score: 4, comment: "Registro adecuado" },
    organisation: { score: 3, comment: "Faltan conectores" },
    language: { score: 4, comment: "Buen rango" },
  },
  errors: [{ quote: "depends of", correction: "depends on", explanation: "Depend va con on.", kind: "grammar" }],
  strengths: ["Ideas claras"],
  nextLevel: ["Usa más conectores", "Varía las estructuras"],
};

test("write a part 2 essay and see the feedback", async ({ page }) => {
  let graded: { promptId: string; text: string } | null = null;
  await page.route("**/api/ai/status", (r) => r.fulfill({ json: { signedIn: true, configured: true, used: 0, limit: 50 } }));
  await page.route("**/api/ai/grade-writing", async (r) => {
    graded = r.request().postDataJSON();
    await r.fulfill({ json: feedback });
  });

  await page.goto("/exam", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Part 2 · Essay/ }).click();
  await expect(page).toHaveURL(/\/exam\/writing\/2$/);

  const essay = "In my opinion, the answer depends of many factors. ".repeat(6);
  await page.getByLabel("Your answer").fill(essay);
  await expect(page.getByText(/Under the recommended 250 words\./)).toBeVisible();
  await page.getByRole("button", { name: "Get feedback" }).click();

  await expect(page.getByText("C1 · 183")).toBeVisible();
  await expect(page.getByText("AI estimate — not an official Cambridge score.")).toBeVisible();
  await page.getByRole("button", { name: "depends of" }).first().click();
  await expect(page.getByText("Depend va con on.")).toBeVisible();
  expect(graded!.text).toBe(essay);
  expect(graded!.promptId).toMatch(/^w2-/);

  await page.goto("/exam/writing");
  await expect(page.getByRole("button", { name: "C1 · 183" })).toBeVisible();
});
