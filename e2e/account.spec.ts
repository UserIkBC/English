import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 800 } });

test("desde la barra lateral se llega a la cuenta y el formulario valida", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Account" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole("heading", { name: "Account" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Enter your email and your password.");
});

test("sin sesión la API de sincronización se niega", async ({ request }) => {
  const res = await request.post("/api/sync", { data: { attempts: [] } });
  expect(res.status()).toBe(401);
});

test("sin sesión la API de historias leídas se niega", async ({ request }) => {
  const res = await request.post("/api/sync/reads", { data: { reads: [] } });
  expect(res.status()).toBe(401);
});

test("sin sesión la API de simulacros se niega", async ({ request }) => {
  const res = await request.post("/api/sync/mocks", { data: { mocks: [] } });
  expect(res.status()).toBe(401);
});

test("without a session the vocabulary sync API refuses", async ({ request }) => {
  const res = await request.post("/api/sync/vocab", { data: { cards: [], reviews: [], custom: [], reports: [] } });
  expect(res.status()).toBe(401);
});

test("without a session the AI status says signedIn false", async ({ request }) => {
  const res = await request.get("/api/ai/status");
  expect(res.status()).toBe(200);
  expect((await res.json()).signedIn).toBe(false);
});

test("without a session the writing and AI chats sync APIs refuse", async ({ request }) => {
  expect((await request.post("/api/sync/writing", { data: { writings: [], since: 0 } })).status()).toBe(401);
  expect((await request.post("/api/sync/ai-chats", { data: { chats: [], since: 0 } })).status()).toBe(401);
});

test("without a session the AI chat, examples and grading APIs refuse", async ({ request }) => {
  expect((await request.post("/api/ai/chat", { data: { messages: [] } })).status()).toBe(401);
  expect((await request.post("/api/ai/examples", { data: { itemId: "v-pv-put-off" } })).status()).toBe(401);
  expect((await request.post("/api/ai/grade-writing", { data: { promptId: "w2-x", text: "a" } })).status()).toBe(401);
});
