import { expect, test } from "@playwright/test";
import { SITE } from "../../src/config";

const PAGES = [
  { path: "/", lang: "id", toggle: "EN", other: "/en/", lane: "home" },
  { path: "/en/", lang: "en", toggle: "ID", other: "/", lane: "home" },
  ...["website", "kasir", "pembukuan"].flatMap((lane) => [
    { path: `/${lane}/`, lang: "id", toggle: "EN", other: `/en/${lane}/`, lane },
    { path: `/en/${lane}/`, lang: "en", toggle: "ID", other: `/${lane}/`, lane },
  ]),
];

for (const p of PAGES) {
  test.describe(`page ${p.path}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(p.path);
    });

    test("renders the headline in the right language", async ({ page }) => {
      await expect(page.locator("html")).toHaveAttribute("lang", p.lang);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });

    test("points every WhatsApp button at the right number with a message", async ({ page }) => {
      const links = page.locator('a[href^="https://wa.me/"]');
      expect(await links.count()).toBeGreaterThanOrEqual(2);
      for (const href of await links.evaluateAll((els) => els.map((e) => e.getAttribute("href")))) {
        expect(href).toMatch(new RegExp(`^https://wa\\.me/${SITE.whatsapp}\\?text=.+`));
      }
    });

    test("loads the Umami tracker for the live domain only", async ({ page }) => {
      const tracker = page.locator(`script[src="${SITE.umamiSrc}"]`);
      await expect(tracker).toHaveAttribute("data-website-id", SITE.umamiId);
      await expect(tracker).toHaveAttribute("data-domains", "adyan.admos.id");
    });

    test("tracks every WhatsApp button click with its spot and lane", async ({ page }) => {
      const spots = await page
        .locator('a[href^="https://wa.me/"]:not([data-umami-event-spot="quickstart"])')
        .evaluateAll((els) =>
          els.map((e) => [
            e.getAttribute("data-umami-event"),
            e.getAttribute("data-umami-event-spot"),
            e.getAttribute("data-umami-event-lane"),
          ]),
        );
      expect(spots).toEqual(
        ["header", "hero", "footer", "sticky"].map((spot) => ["wa-click", spot, p.lane]),
      );
    });

    test("prefills the same WhatsApp message on every button of the page", async ({ page }) => {
      const hrefs = await page
        .locator('a[href^="https://wa.me/"]:not([data-umami-event-spot="quickstart"])')
        .evaluateAll((els) => els.map((e) => e.getAttribute("href")));
      expect(new Set(hrefs).size).toBe(1);
      const text = new URL(hrefs[0]!).searchParams.get("text") ?? "";
      if (p.lane !== "home") expect(text).toMatch(p.lane === "kasir" ? /kasir|POS/ : new RegExp(p.lane === "website" ? "website" : "pembukuan|bookkeeping"));
    });

    // Unredacted CV PDF was removed from public/ to prevent NDA/metric leaks.
    test("does not link to the removed CV PDF", async ({ page }) => {
      await expect(page.locator('a[href*="M_Adyan_Rohutomo_CV.pdf"]')).toHaveCount(0);
    });

    test("switches language with the toggle", async ({ page }) => {
      await page.getByRole("link", { name: p.toggle, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${p.other.replace(/\//g, "\\/")}$`));
    });

    test("has no horizontal scroll", async ({ page }) => {
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    // Images inside a link with its own text are decorative (alt=""); every other image needs words.
    test("gives every image alt text", async ({ page }) => {
      const missing = await page.locator("img").evaluateAll((imgs) =>
        imgs
          .filter((img) => {
            const alt = img.getAttribute("alt");
            if (alt === null) return true;
            const link = img.closest("a");
            return !alt.trim() && !(link && link.textContent?.trim());
          })
          .map((img) => img.getAttribute("src")),
      );
      expect(missing).toEqual([]);
    });

    test("tells search engines Adyan is a software engineer behind Admos ERP", async ({ page }) => {
      const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
      const nodes: Array<Record<string, unknown>> = JSON.parse(jsonLd ?? "{}")["@graph"] ?? [];
      expect(nodes.find((n) => n["@type"] === "Person")?.jobTitle).toBe("Software Engineer");
      expect(nodes.find((n) => n["@type"] === "ProfessionalService")?.name).toBe("Admos ERP");
    });

    test("shows the Maps listing name, address and phone in the footer", async ({ page }) => {
      const address = page.locator("footer address");
      await expect(address).toContainText("Admos ERP");
      await expect(address).toContainText("Maguwoharjo");
      await expect(address.locator('a[href^="tel:+62"]')).toBeVisible();
      await expect(page.locator("footer iframe")).toHaveAttribute("src", /google\.com\/maps.*output=embed/);
    });

    test("sets an absolute Open Graph image for link previews", async ({ page }) => {
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        "content",
        new RegExp(`^https://adyan\\.admos\\.id/og-${p.lane === "home" ? "" : `${p.lane}-`}${p.lang}\\.png$`),
      );
    });
  });
}

// The main WhatsApp button must be fully visible before any scrolling, on
// small laptops (1366x768 minus browser chrome) and small phones.
const FOLD_VIEWPORTS = {
  desktop: [
    { width: 1920, height: 950 },
    { width: 1536, height: 730 },
    { width: 1470, height: 776 },
    { width: 1366, height: 650 },
    { width: 1280, height: 650 },
    { width: 1024, height: 650 },
  ],
  mobile: [
    { width: 412, height: 780 },
    { width: 390, height: 664 },
    { width: 360, height: 640 },
  ],
};

for (const p of PAGES) {
  test(`shows the whole hero WhatsApp button on first open at ${p.path}`, async ({ page }, testInfo) => {
    for (const viewport of FOLD_VIEWPORTS[testInfo.project.name as keyof typeof FOLD_VIEWPORTS]) {
      await page.setViewportSize(viewport);
      await page.goto(p.path);
      await page.evaluate(() => document.fonts.ready);
      const box = await page.locator(".hero .cta .button").boundingBox();
      expect(box, `${viewport.width}x${viewport.height}`).not.toBeNull();
      expect(box!.y + box!.height, `${viewport.width}x${viewport.height}`).toBeLessThanOrEqual(viewport.height - 12);
    }
  });
}

// Phones get a bottom WhatsApp bar, but never next to another WhatsApp button.
for (const path of ["/", "/kasir/"]) {
  test(`shows the phone WhatsApp bar only between the hero and footer buttons at ${path}`, async ({ page }, testInfo) => {
    const bar = page.locator(".sticky-wa");
    await page.goto(path);
    if (testInfo.project.name !== "mobile") {
      await expect(bar).toBeHidden();
      return;
    }
    await expect(bar).not.toHaveAttribute("data-shown");
    await page.locator("#faq-title").scrollIntoViewIfNeeded();
    await expect(bar).toHaveAttribute("data-shown", "");
    await expect(bar).toBeInViewport();
    await page.locator(".footer .cta .button").scrollIntoViewIfNeeded();
    await expect(bar).not.toHaveAttribute("data-shown");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(bar).not.toHaveAttribute("data-shown");
  });
}

test("home lane cards open each lane page", async ({ page }) => {
  await page.goto("/");
  const hrefs = await page.locator('a[data-umami-event="lane-open"]').evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  expect(hrefs).toEqual(["/website/", "/kasir/", "/pembukuan/"]);
});

test("shows the bookkeeping and ERP packages with their starting prices", async ({ page }) => {
  await page.goto("/pembukuan/");
  await expect(page.getByRole("article", { name: "Paket Pembukuan" })).toContainText("Rp10 juta");
  await expect(page.getByRole("article", { name: "Paket ERP" })).toContainText("Rp25 juta");
});

// Google's OAuth consent screen links here (Gmail send-only app for pitch emails).
test("privacy page explains the email tool and names a contact", async ({ page }) => {
  await page.goto("/privacy/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Privacy/i);
  await expect(page.getByText(/gmail\.send/)).toBeVisible();
  await expect(page.locator(`a[href="mailto:${SITE.email}"]`).first()).toBeVisible();
});

// The TikTok for Developers app "Admos" links to both pages.
test("terms page explains the TikTok draft tool and links privacy", async ({ page }) => {
  await page.goto("/terms/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Terms/i);
  await expect(page.getByText(/TikTok inbox/)).toBeVisible();
  await expect(page.locator('a[href="/privacy/"]')).toBeVisible();
  await expect(page.locator(`a[href="mailto:${SITE.email}"]`).first()).toBeVisible();
});

test("privacy page names the TikTok scopes", async ({ page }) => {
  await page.goto("/privacy/");
  await expect(page.getByText(/video\.upload/).first()).toBeVisible();
});

test("removed /kelas/ page is not served or linked", async ({ page, request }) => {
  const response = await request.get("/kelas/");
  expect(response.status()).toBe(404);
  for (const path of ["/", "/en/", "/website/", "/kasir/", "/pembukuan/", "/en/rescue/", "/privacy/", "/terms/"]) {
    await page.goto(path);
    await expect(page.locator('a[href*="kelas"]'), path).toHaveCount(0);
  }
});

test("unknown paths return a styled 404 page", async ({ page }) => {
  const res = await page.goto("/this-page-does-not-exist/");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("tidak ditemukan");
  await expect(page.locator('a[href="/"]')).toBeVisible();
});

test("removed CV PDF is not served or linked anywhere", async ({ page, request }) => {
  const response = await request.get("/M_Adyan_Rohutomo_CV.pdf");
  expect(response.status()).toBe(404);
  for (const path of ["/", "/en/", "/website/", "/kasir/", "/pembukuan/", "/en/rescue/"]) {
    await page.goto(path);
    await expect(page.locator('a[href*="M_Adyan_Rohutomo_CV"]'), path).toHaveCount(0);
  }
});

test("/kasir/ hero shows both Admos Laris and custom build paths with captioned mockups", async ({ page }) => {
  await page.goto("/kasir/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Kasir HP & stok");
  await expect(page.locator(".path-ready h2")).toHaveText("Admos Laris");
  const laris = page.locator('a[data-umami-event="laris-click"]');
  await expect(laris).toHaveAttribute("href", "https://laris.admos.id");
  await expect(laris).toHaveText("Coba Admos Laris");
  await expect(laris).toHaveAttribute("data-umami-event-lane", "kasir");
  await expect(page.locator(".hero .cta .button")).toHaveAttribute("data-umami-event-lane", "kasir");
  await expect(page.locator(".hero figcaption")).toBeVisible();
  await expect(page.locator(".hero figcaption")).toContainText("Tampilan Admos Laris di HP (contoh data).");
});

test("/ and /pembukuan/ show the ID SME quick-start callout with otomasi WA tracking", async ({ page }) => {
  for (const path of ["/", "/pembukuan/"]) {
    await page.goto(path);
    await expect(page.locator(".quickstart")).toContainText("Rp 1.250.000");
    await expect(page.locator(".quickstart")).toContainText("Rp 1.000.000");
    await expect(page.locator(".quickstart")).toContainText("Rp 1.999.000");
    const wa = page.locator('a[data-umami-event-spot="quickstart"]');
    await expect(wa).toHaveAttribute("data-umami-event-lane", "otomasi");
    await expect(wa).toHaveAttribute("href", new RegExp(`^https://wa\\.me/${SITE.whatsapp}\\?text=`));
  }
});

test("/en/ links subtly to /en/rescue/ while / does not", async ({ page }) => {
  await page.goto("/en/");
  await expect(page.locator('a[href="/en/rescue/"]')).toBeVisible();
  await page.goto("/");
  await expect(page.locator('a[href="/en/rescue/"]')).toHaveCount(0);
});

test("/en/rescue/ renders fixed-scope sprint tiers, individual JSON-LD, and no horizontal overflow", async ({ page }) => {
  await page.goto("/en/rescue/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("48 hours");
  await expect(page.getByRole("article", { name: /Tier 1/ })).toContainText("$500");
  await expect(page.getByRole("article", { name: /Tier 2/ })).toContainText("$750");
  const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
  expect(jsonLd).toContain('"@type":"AggregateOffer"');
  expect(jsonLd).toContain('"lowPrice":500');
  expect(jsonLd).toContain('"highPrice":750');
  expect(jsonLd).toContain('"priceCurrency":"USD"');
  expect(jsonLd).not.toContain('"minPrice"');
  expect(jsonLd).not.toContain('"maxPrice"');
  expect(jsonLd).not.toContain("6285717913273");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const heroContra = page.locator('.hero a[data-umami-event="contra-click"]');
  await expect(heroContra).toHaveAttribute("href", "https://contra.com/m_adyan_rohutomo_jrf7e1cm");
  await expect(heroContra).toHaveAttribute("target", "_blank");
  await expect(heroContra).toHaveAttribute("rel", /noopener/);
  await expect(heroContra).toHaveAttribute("data-umami-event-spot", "hero");
  await expect(heroContra).toHaveAttribute("data-umami-event-lane", "rescue");
  const tier1Contra = page.getByRole("article", { name: /Tier 1/ }).locator('a[data-umami-event="contra-click"]');
  await expect(tier1Contra).toHaveAttribute(
    "href",
    "https://contra.com/s/36LWrXOk-48-hour-ai-app-and-postgres-rls-production-rescue",
  );
  await expect(tier1Contra).toHaveAttribute("target", "_blank");
  await expect(tier1Contra).toHaveAttribute("rel", /noopener/);
  await expect(tier1Contra).toHaveAttribute("data-umami-event-spot", "tier-1");
  await expect(tier1Contra).toHaveAttribute("data-umami-event-lane", "rescue");
  const tier2Contra = page.getByRole("article", { name: /Tier 2/ }).locator('a[data-umami-event="contra-click"]');
  await expect(tier2Contra).toHaveAttribute(
    "href",
    "https://contra.com/s/rq72UcmX-48-hour-backend-latency-and-aws-cost-rescue",
  );
  await expect(tier2Contra).toHaveAttribute("target", "_blank");
  await expect(tier2Contra).toHaveAttribute("rel", /noopener/);
  await expect(tier2Contra).toHaveAttribute("data-umami-event-spot", "tier-2");
  await expect(tier2Contra).toHaveAttribute("data-umami-event-lane", "rescue");
  await expect(page.locator('a[href*="RM6OEPYk"]')).toHaveCount(0);
  const heroMailto = page.locator('.hero a[data-umami-event="email-click"]');
  await expect(heroMailto).toHaveAttribute("href", new RegExp(`^mailto:${SITE.email.replace(".", "\\.")}\\?`));
  await expect(heroMailto).toHaveAttribute("data-umami-event-lane", "rescue");
  const heroWa = page.locator('.hero a[href^="https://wa.me/"]');
  await expect(heroWa).toHaveAttribute("data-umami-event-lane", "rescue");
  await expect(heroWa).toHaveAttribute("href", new RegExp(`^https://wa\\.me/${SITE.whatsapp}\\?text=`));
});

test("rendered pages contain zero em dashes and zero banned privacy strings", async ({ page }) => {
  const banned = [
    "\u2014",
    "Search Array",
    "Sera Creative Studio",
    "search-array.com",
    "46K users",
    "GMV +11%",
    "GMV per visitor",
    "promo page to order",
    "Pre-launch, piloting",
    "p95 under 90",
    "-99% server errors",
  ];
  for (const path of ["/", "/en/", "/kasir/", "/pembukuan/", "/en/rescue/"]) {
    await page.goto(path);
    const body = await page.evaluate(() => document.body.innerText);
    for (const term of banned) {
      expect(body, `${path}: ${term}`).not.toContain(term);
    }
    if (path !== "/en/rescue/") {
      expect(body, `${path}: Pre-launch`).not.toContain("Pre-launch");
    }
  }
});
