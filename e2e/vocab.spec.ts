import { expect, test } from "@playwright/test";

test("add 10 legal terms, review one, and see the summary", async ({ page }) => {
  await page.goto("/vocab/legal", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Add 10 new" }).click();
  await expect(page.getByText("10 of 201 in your deck")).toBeVisible();

  await page.goto("/vocab", { waitUntil: "networkidle" });
  await expect(page.getByText("words due today · 10 in your deck")).toBeVisible();
  await expect(page.getByLabel("Due today")).toContainText("10");

  await page.getByRole("link", { name: "Review now" }).click();
  await page.getByRole("radio", { name: "Recall" }).click();
  await page.getByRole("textbox", { name: "Your answer" }).fill("no idea");
  await page.getByRole("button", { name: "Check" }).click();
  await page.getByRole("button", { name: "Again" }).click();
  await expect(page.getByText("1 reviewed · 0 correct")).toBeVisible();
});

test("add an expression from a story and find it under that story", async ({ page }) => {
  await page.goto("/read", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /min/ }).first().click();
  await expect(page).toHaveURL(/\/read\/(s-[a-z0-9-]+)$/);
  const storyId = page.url().split("/").pop()!;

  const first = page.getByRole("button", { name: /^See card:/ }).first();
  const term = ((await first.getAttribute("aria-label")) ?? "").replace("See card: ", "");
  await first.click();
  await page.getByRole("dialog").getByRole("button", { name: "Add to vocabulary" }).click();
  await expect(page.getByRole("dialog").getByText("In your vocabulary ✓")).toBeVisible();

  await page.goto(`/vocab?origin=story:${storyId}`, { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: "From this story" })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(term, "i") }).first()).toBeVisible();
});

test("practise the phrasal verbs with get, add the missed ones and keep the filters", async ({ page }) => {
  await page.goto("/vocab/practice?category=phrasal-verb&verb=get");
  await expect(page.getByTestId("match-count")).toHaveText(/^[1-9]\d* entr/);
  await page.getByRole("button", { name: "None" }).click();
  await page.getByLabel("Meaning (EN → ES)").check();
  const start = page.getByRole("button", { name: "Start" });
  await expect(start).toBeEnabled();
  await start.click();
  for (let i = 0; i < 50; i++) {
    if (await page.getByText(/correct of/).isVisible()) break;
    await page.getByRole("button", { name: "Show answer" }).click();
    await page.getByRole("button", { name: "Missed it" }).click();
    await page.getByRole("button", { name: /^(Next|See results)$/ }).click();
  }
  await expect(page.getByText(/^0 correct of [1-9]/)).toBeVisible();
  await page.getByRole("button", { name: "Add all missed to my deck" }).click();
  await expect(page.getByText("In your deck ✓").first()).toBeVisible();

  await page.goto("/vocab/practice");
  await expect(page.getByLabel("Verb")).toHaveValue("get");
  await expect(page.getByRole("group", { name: "Type" }).getByRole("button", { name: "Phrasal verbs" })).toHaveAttribute("aria-pressed", "true");
});
