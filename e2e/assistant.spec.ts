import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 800 } });

/** A UI message stream (the AI SDK's SSE format) with one client-side tool call. */
const toolStream = (toolName: string, input: unknown) =>
  [
    { type: "start" },
    { type: "start-step" },
    { type: "tool-input-available", toolCallId: `call-${toolName}`, toolName, input },
    { type: "finish-step" },
    { type: "finish" },
  ]
    .map((c) => `data: ${JSON.stringify(c)}\n\n`)
    .join("") + "data: [DONE]\n\n";

async function mockAi(page: Page, body: string) {
  const calls: unknown[] = [];
  await page.route("**/api/ai/status", (r) => r.fulfill({ json: { signedIn: true, configured: true, used: 2, limit: 50 } }));
  await page.route("**/api/ai/chat", async (r) => {
    calls.push(r.request().postDataJSON());
    await r.fulfill({ body, headers: { "content-type": "text/event-stream", "x-vercel-ai-ui-message-stream": "v1" } });
  });
  return calls;
}

async function ask(page: Page, text: string) {
  await page.getByRole("button", { name: "Open assistant" }).click();
  const panel = page.getByRole("complementary", { name: "Assistant" });
  await expect(panel.getByText("AI today: 2 / 50")).toBeVisible();
  await panel.getByLabel("Message").fill(text);
  await panel.getByRole("button", { name: "Send" }).click();
  return panel;
}

test("ask the assistant to add albeit, confirm, and find it in the deck", async ({ page }) => {
  const calls = await mockAi(page, toolStream("addToDeck", { terms: [{ term: "albeit", translation: "aunque" }] }));
  await page.goto("/vocab", { waitUntil: "networkidle" });
  const panel = await ask(page, "Añade albeit a mi mazo");
  await expect(panel.getByText("Add to your deck?")).toBeVisible();
  await panel.getByRole("button", { name: "Confirm" }).click();
  await expect(panel.getByText("Added 1 word.")).toBeVisible();
  await expect(page.getByText("word due today · 1 in your deck")).toBeVisible();
  expect(calls).toHaveLength(1);
});

test("ask for a practice and land on /vocab/practice?…", async ({ page }) => {
  const calls = await mockAi(page, toolStream("startPractice", { filters: { categories: ["idiom"] } }));
  await page.goto("/vocab", { waitUntil: "networkidle" });
  await ask(page, "Quiero practicar idioms");
  await expect(page).toHaveURL(/\/vocab\/practice\?category=idiom$/);
  expect(calls).toHaveLength(1);
  expect(JSON.stringify(calls[0])).toContain("/vocab");
});
