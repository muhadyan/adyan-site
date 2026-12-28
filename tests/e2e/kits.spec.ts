import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { SITE } from "../../src/config";

const PAGES = [
  { path: "/en/audit/", page: "en-audit" },
  { path: "/en/rescue/", page: "en-rescue" },
] as const;

const TITLES = ["Next.js + Postgres RLS & AI-App Security CI Kit", "pg-rls-guard Pro Kit (Go + Postgres 16)"];
const BODIES = [
  "Zero-dependency Node 22 ESM toolkit with the 10-rule rls-audit CLI (RLS001-RLS007, APP001-APP003), PgBouncer transaction guard, audited break-glass reads, and CSRF/rate-limit route wrappers. Verified 41/41 tests (97.28% line coverage).",
  "Zero-dependency Go 1.24 packages with static and live cmd/rls-audit CLI, startup VerifyAppRole check, HMAC-signed worker envelopes, and cross-tenant isolation tests.",
];
const LINKS = [
  {
    event: "polar-click",
    kit: "nextjs-pg-rls",
    text: "Download Pro Kit ($59)",
    href: "https://buy.polar.sh/polar_cl_WXrhNf1pCXVZ5xKyb8xGBwRk7QJyYmmb1PaVS42pZur",
  },
  {
    event: "kit-github-click",
    kit: "nextjs-pg-rls",
    text: "Free MIT starter on GitHub (v0.1.0, 27/27 tests, 95.86% line / 92.92% branch)",
    href: "https://github.com/muhadyan/nextjs-pg-rls-guard",
  },
  {
    event: "polar-click",
    kit: "go-pg-rls",
    text: "Download Pro Kit ($59)",
    href: "https://buy.polar.sh/polar_cl_20Iugd3gfirqWTXrMOzCfRO5VmJYSAclRAVQu2FQZqj",
  },
  {
    event: "kit-github-click",
    kit: "go-pg-rls",
    text: "Free MIT starter on GitHub (v0.1.0, 95.5% Go test coverage)",
    href: "https://github.com/muhadyan/pg-rls-guard",
  },
];

interface UmamiPayload {
  name?: string;
  data?: Record<string, string>;
}

/**
 * Serves the local build under the live origin so the real tracker runs, and
 * answers its API calls here. Every other host is blocked, popups included.
 */
async function catchUmami(context: BrowserContext, baseURL: string): Promise<UmamiPayload[]> {
  const caught: UmamiPayload[] = [];
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === SITE.url) {
      const response = await route.fetch({ url: new URL(url.pathname + url.search, baseURL).href });
      return route.fulfill({ response });
    }
    // A saved copy of the live tracker (Umami v3), so tests never call stats.admos.id.
    if (url.href === SITE.umamiSrc) return route.fulfill({ path: "tests/e2e/fixtures/umami-tracker.js" });
    if (url.origin === new URL(SITE.umamiSrc).origin) {
      const body = route.request().postDataJSON() as { payload: UmamiPayload } | null;
      if (body) caught.push(body.payload);
      return route.fulfill({ json: {}, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
    }
    return route.abort();
  });
  return caught;
}

const overflow = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const p of PAGES) {
  test(`${p.path} shows the approved kit copy and exact links`, async ({ page }) => {
    await page.goto(p.path);
    const kits = page.locator(".kits");
    await expect(kits.getByRole("heading", { level: 2 })).toHaveText("Self-Serve $59 CI Kits (Go + Next.js/Postgres)");
    await expect(kits.locator(".kits-lead")).toHaveText(
      "Prefer fixing Postgres RLS yourself before booking a sprint? Inspect the free MIT starter on GitHub, then grab the downloadable CI kit if you want automated leak checks.",
    );
    await expect(kits.getByRole("heading", { level: 3 })).toHaveText(TITLES);
    await expect(kits.locator(".chip")).toHaveText(["$59 launch (then $79)", "$59 launch (then $79)"]);
    await expect(kits.locator(".kit-body")).toHaveText(BODIES);
    await expect(kits.locator(".kits-note")).toHaveText(
      "One-time digital source downloads on Polar.sh (launch pricing through January 31, 2027 or first 25 buyers; single-team commercial license; no consulting hours bundled). Plain PostgreSQL 16 RLS compatible with Supabase Postgres, Neon, AWS RDS, and self-hosted Postgres (not hosted Supabase Auth or Edge Functions).",
    );
    expect(await kits.evaluate((el) => el.outerHTML)).not.toContain("\u2014");

    const links = kits.locator("a");
    await expect(links).toHaveCount(LINKS.length);
    for (const [i, want] of LINKS.entries()) {
      const link = links.nth(i);
      await expect(link).toHaveText(want.text);
      for (const [name, value] of Object.entries({
        href: want.href,
        target: "_blank",
        rel: "noopener noreferrer",
        "data-umami-event": want.event,
        "data-umami-event-kit": want.kit,
        "data-umami-event-page": p.page,
        "data-umami-event-placement": "downsell",
      })) {
        await expect(link).toHaveAttribute(name, value);
      }
    }
  });

  test(`${p.path} kit links fire their Umami events`, async ({ context, page, baseURL }) => {
    const caught = await catchUmami(context, baseURL!);
    await page.goto(`${SITE.url}${p.path}`);
    // The tracker sends a page view once it is ready.
    await expect.poll(() => caught.length).toBeGreaterThan(0);
    // Keep the click event but do not open the new tab.
    await page.evaluate(() => window.addEventListener("click", (e) => e.preventDefault()));

    const links = page.locator(".kits a");
    for (let i = 0; i < LINKS.length; i += 1) {
      await links.nth(i).click();
      await expect.poll(() => caught.filter((c) => c.name).length).toBe(i + 1);
    }
    expect(caught.filter((c) => c.name).map(({ name, data }) => ({ name, data }))).toEqual(
      LINKS.map((l) => ({ name: l.event, data: { kit: l.kit, page: p.page, placement: "downsell" } })),
    );
    expect(context.pages()).toHaveLength(1);
  });

  test(`${p.path} kit cards fit every width with 44px targets`, async ({ page }) => {
    await page.goto(p.path);
    await page.evaluate(() => document.fonts.ready);
    for (const [width, columns] of [[320, 1], [390, 1], [767, 1], [768, 2], [1280, 2]] as const) {
      await page.setViewportSize({ width, height: 844 });
      expect(await overflow(page), `${width}px overflow`).toBeLessThanOrEqual(0);
      const layout = await page.locator(".kits").evaluate((el) => ({
        columns: new Set([...el.querySelectorAll(".kit-card")].map((c) => Math.round(c.getBoundingClientRect().left))).size,
        heights: [...el.querySelectorAll("a")].map((a) => a.getBoundingClientRect().height),
        clipped: [...el.querySelectorAll<HTMLElement>(".kit-card, .kit-card *")].filter(
          (n) => getComputedStyle(n).display !== "inline" && n.scrollWidth > n.clientWidth + 1,
        ).length,
      }));
      expect(layout.columns, `${width}px columns`).toBe(columns);
      expect(Math.min(...layout.heights), `${width}px target height`).toBeGreaterThanOrEqual(44);
      expect(layout.clipped, `${width}px clipped text`).toBe(0);
    }
  });
}

test("/en/audit/ print report leaves the kit section out", async ({ page }) => {
  await page.goto("/en/audit/");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".kits")).toBeHidden();
});
