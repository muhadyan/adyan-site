import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test as base, type Page } from "@playwright/test";
import { ADS_URL } from "../../playwright.config";
import { WEBSITE_REPAIR } from "../../src/data/websiteRepair";

const SEND_TO = "AW-0000000000/Test_Label-1";
const REPAIR_BUTTON = '#perbaikan a[data-umami-event-spot="website-perbaikan"]';

/** Every request that leaves this Mac is answered here and noted, popups included. */
const test = base.extend<{ external: string[] }>({
  external: [
    async ({ context }, use) => {
      const seen: string[] = [];
      await context.route(
        (url) => url.hostname !== "localhost",
        (route) => {
          seen.push(route.request().url());
          const script = route.request().resourceType() === "script";
          return route.fulfill({ contentType: script ? "text/javascript" : "text/html", body: "" });
        },
      );
      await use(seen);
    },
    { auto: true },
  ],
});

const waTexts = (page: Page) =>
  page
    .locator('a[href^="https://wa.me/6282138735653"]')
    .evaluateAll((els) => els.map((e) => new URL((e as HTMLAnchorElement).href).searchParams.get("text") ?? ""));

const conversions = (page: Page) =>
  page.evaluate(() =>
    ((window as unknown as { dataLayer?: IArguments[] }).dataLayer ?? [])
      .map((args) => Array.from(args))
      .filter((args) => args[0] === "event"),
  );

const builtFiles = (dir: string) =>
  readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((f) => /\.(html|js)$/.test(f))
    .map((f) => ({ file: f, text: readFileSync(join(dir, f), "utf8") }));

for (const size of [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
]) {
  test(`#perbaikan is complete and fits at ${size.width}px`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto("/website/#perbaikan");
    const section = page.locator("#perbaikan");
    await expect(section.getByRole("heading", { level: 2 })).toHaveText(WEBSITE_REPAIR.title);
    await expect(section.getByRole("heading", { level: 2 })).toBeInViewport();
    const text = (await section.innerText()).replace(/\s+/g, " ");
    expect(text).toContain("Rp 750.000 sampai Rp 1.500.000");
    expect(text).toContain("Rp 2.500.000");
    expect(text).not.toContain("\u2014");

    const button = page.locator(REPAIR_BUTTON);
    await expect(button).toHaveAttribute("data-umami-event", "wa-click");
    await expect(button).toHaveAttribute("data-umami-event-lane", "website");
    const href = new URL((await button.getAttribute("href"))!);
    expect(href.origin + href.pathname).toBe("https://wa.me/6282138735653");
    expect(href.searchParams.get("text")).toBe(WEBSITE_REPAIR.wa);
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const clipped = await section.evaluate((root) =>
      [...root.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().right > innerWidth).length,
    );
    expect(clipped).toBe(0);
  });
}

test("#perbaikan comes after the package cards and only on the Indonesian page", async ({ page }) => {
  await page.goto("/website/");
  const ids = await page.locator("main section h2").evaluateAll((els) => els.map((e) => e.id));
  expect(ids.indexOf("repair-title")).toBe(ids.indexOf("get-title") + 1);
  for (const path of ["/en/website/", "/kasir/", "/pembukuan/"]) {
    await page.goto(path);
    await expect(page.locator("#perbaikan")).toHaveCount(0);
  }
});

for (const [query, ref] of [
  ["?gclid=SecretClick123", "gads"],
  ["?utm_source=google&utm_medium=cpc&utm_campaign=Website%20Jogja!_01", "gads-websitejogja_01"],
] as const) {
  test(`ads visit ${query} tags every WhatsApp button and survives a click`, async ({ page }) => {
    await page.goto(`/website/${query}`);
    const texts = await waTexts(page);
    expect(texts).toHaveLength(5);
    for (const text of texts) expect(text.endsWith(` [ref: ${ref}]`), text).toBe(true);
    expect(texts.join()).not.toContain("SecretClick123");

    await page.locator('a[data-umami-event="lane-open"][href="/kasir/"]').click();
    await page.waitForURL("**/kasir/");
    for (const text of await waTexts(page)) expect(text).toContain(`[ref: ${ref}]`);
  });
}

test("ads tag reaches the pages with their own loader and their rebuilt links", async ({ page }) => {
  await page.goto("/website/?gclid=x&utm_campaign=jogja_web");
  for (const path of ["/cek-hpp/", "/en/rescue/", "/en/audit/"]) {
    await page.goto(path);
    const texts = await waTexts(page);
    expect(texts.length, path).toBeGreaterThan(0);
    for (const text of texts) expect(text.match(/\[ref:/g), `${path}: ${text}`).toHaveLength(1);
    // The checklist message on /cek-hpp/ already names its own source, so that ref stays.
    const own = path === "/cek-hpp/" ? "[ref: audit-excel]" : "[ref: gads-jogja_web]";
    expect(texts.join(), path).toContain(own);
  }
});

test("a pitch link keeps its code and wins over gclid", async ({ page }) => {
  await page.goto("/website/?utm_medium=pitch&utm_content=k7x2ab&gclid=x");
  for (const text of await waTexts(page)) expect(text).toMatch(/\[ref: k7x2ab\]$/);
  await page.goto("/website/?gclid=x");
  for (const text of await waTexts(page)) expect(text).toMatch(/\[ref: k7x2ab\]$/);
});

test("a normal visit gets no tag", async ({ page }) => {
  await page.goto("/website/");
  expect((await waTexts(page)).join()).not.toContain("[ref:");
});

test("Google Ads off: no Google tag in any built file and no request", async ({ page, external }) => {
  const files = builtFiles("dist");
  expect(files.length).toBeGreaterThan(10);
  expect(files.filter((f) => /googletagmanager|gtag|dataLayer|AW-\d/.test(f.text)).map((f) => f.file)).toEqual([]);

  await page.goto("/website/?gclid=x");
  await page.locator(REPAIR_BUTTON).click();
  await expect.poll(() => external.filter((u) => u.startsWith("https://wa.me/")).length).toBe(1);
  expect(external.filter((u) => /googletagmanager|doubleclick|googleadservices/.test(u))).toEqual([]);
  expect(await page.evaluate(() => "gtag" in window || "dataLayer" in window)).toBe(false);
});

test("Google Ads on: loads gtag.js once and sends one conversion per WhatsApp tap", async ({ page, external }) => {
  await page.goto(`${ADS_URL}/website/?gclid=x`);
  expect(external.filter((u) => u.includes("googletagmanager"))).toEqual([
    "https://www.googletagmanager.com/gtag/js?id=AW-0000000000",
  ]);
  expect(await conversions(page)).toEqual([]);

  const popup = page.waitForEvent("popup");
  // The icon inside the button: a tap on a child must count too.
  await page.locator(`${REPAIR_BUTTON} svg`).click();
  await popup;
  expect(await conversions(page)).toEqual([["event", "conversion", { send_to: SEND_TO }]]);
  await expect.poll(() => external.some((u) => u.startsWith("https://wa.me/6282138735653"))).toBe(true);

  await page.locator('a[data-umami-event="lane-open"]').first().click();
  await page.waitForURL("**/kasir/");
  expect(await conversions(page)).toEqual([]);
});

test("Google Ads on: WhatsApp still opens when gtag.js is blocked", async ({ page, context }) => {
  await context.route("https://www.googletagmanager.com/**", (route) => route.abort());
  await page.goto(`${ADS_URL}/website/`);
  const popup = page.waitForEvent("popup");
  await page.locator(REPAIR_BUTTON).click();
  expect((await popup).url()).toContain("wa.me/6282138735653");
});

test("Google Ads on: every page with a WhatsApp button has the tag", () => {
  const pages = builtFiles("dist-ads").filter((f) => f.file.endsWith(".html"));
  const withButton = pages.filter((f) => f.text.includes('data-umami-event="wa-click"'));
  expect(withButton.length).toBeGreaterThanOrEqual(11);
  expect(withButton.filter((f) => !f.text.includes(SEND_TO)).map((f) => f.file)).toEqual([]);
});
