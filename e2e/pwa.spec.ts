import { expect, test } from "@playwright/test";

test("el manifest permite instalar la app a pantalla completa", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.ok()).toBe(true);
  const m = await res.json();
  expect(m.display).toBe("standalone");
  expect(m.name).toBe("English");
  const sizes = m.icons.map((i: { sizes: string }) => i.sizes);
  expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  for (const icon of m.icons) {
    expect((await request.get(icon.src)).ok(), icon.src).toBe(true);
  }
});

test("la página declara el icono de iOS y el modo app", async ({ page, request }) => {
  await page.goto("/");
  const href = await page.locator('link[rel="apple-touch-icon"]').first().getAttribute("href");
  expect(href).toBeTruthy();
  expect((await request.get(href!)).ok()).toBe(true);
  await expect(page.locator('meta[name="mobile-web-app-capable"], meta[name="apple-mobile-web-app-capable"]')).toHaveCount(1);
});

test("el service worker se sirve sin caché y la app abre sin conexión", async ({ page, context, request }) => {
  const sw = await request.get("/sw.js");
  expect(sw.ok()).toBe(true);
  expect(sw.headers()["cache-control"]).toContain("no-cache");

  await page.goto("/exam");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.goto("/exam/reading/r-short-mc");
  await page.goto("/exam");
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Exam", exact: true })).toBeVisible();
  await context.setOffline(false);
});

test("vocabulary review opens offline after only visiting the home page", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  const pages: [string, string][] = [
    ["/vocab/review", "Review"],
    ["/vocab/legal", "Legal English"],
    ["/vocab/mine", "Your own words"],
    ["/vocab/practice", "Practice"],
  ];
  for (const [path, title] of pages) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: title, exact: true }), path).toBeVisible();
  }
  await context.setOffline(false);
});
