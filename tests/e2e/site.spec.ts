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
  for (const path of ["/", "/en/", "/website/", "/kasir/", "/pembukuan/", "/cek-hpp/", "/en/rescue/", "/en/audit/", "/privacy/", "/terms/"]) {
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
  for (const path of ["/", "/en/", "/website/", "/kasir/", "/pembukuan/", "/cek-hpp/", "/en/rescue/", "/en/audit/"]) {
    await page.goto(path);
    await expect(page.locator('a[href*="M_Adyan_Rohutomo_CV"]'), path).toHaveCount(0);
  }
});

test("/kasir/ hero keeps unified WA CTA, Laris door, avatar above y=430 on 390x844, and captioned mockups", async ({
  page,
}, testInfo) => {
  await page.goto("/kasir/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Kasir HP & stok rapi untuk toko, bazar, dan jualan online.",
  );
  const heroLaris = page.locator('.hero a[data-umami-event="laris-click"]');
  await expect(heroLaris).toHaveAttribute("href", "https://laris.admos.id");
  await expect(heroLaris).toHaveText("Coba Admos Laris");
  await expect(heroLaris).toHaveAttribute("data-umami-event-lane", "kasir");
  const heroWa = page.locator(".hero .cta .button");
  await expect(heroWa).toHaveAttribute("data-umami-event-lane", "kasir");
  await expect(heroWa).toContainText("Tanya kecocokan alur kasir via WA");
  await expect(page.locator(".sticky-wa .label")).toHaveText("Tanya Kasir via WA");
  await expect(page.locator(".hero figcaption")).toBeVisible();
  await expect(page.locator(".hero figcaption")).toContainText("Tampilan Admos Laris di HP (contoh data).");

  if (testInfo.project.name === "mobile") {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    const avatar = await page.locator(".hero .trust .face").boundingBox();
    expect(avatar).not.toBeNull();
    expect(avatar!.y + avatar!.height).toBeLessThanOrEqual(430);
    const shotPanel = await page.locator(".hero .phones").boundingBox();
    expect(shotPanel).not.toBeNull();
    expect(shotPanel!.y).toBeLessThan(844 - 160);
  }
});

test("/pembukuan/ shows outcome H1, accounting-trial-click, and 2-door comparison", async ({ page }) => {
  await page.goto("/pembukuan/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Laporan laba rugi dan arus kas rapi tanpa rekap nota tiap malam.",
  );
  await expect(page.locator(".hero")).toContainText("draf jurnal");
  const trial = page.locator('a[data-umami-event="accounting-trial-click"]');
  await expect(trial).toHaveAttribute("href", "https://accounting.admos.id");
  await expect(trial).toHaveAttribute("data-umami-event-lane", "pembukuan");
  await expect(page.locator(".doors")).toContainText("Custom Pembukuan mulai Rp10 jt / ERP Rp25 jt");
  const checkerLink = page.locator('a[href="/cek-hpp/"]');
  await expect(checkerLink).toBeVisible();
  await expect(checkerLink).toHaveAttribute("data-umami-event", "cek-hpp-open");
  await expect(checkerLink).toHaveAttribute("data-umami-event-spot", "pembukuan");
});

test("/ places Quickstart below Founder Story and Ummu Alfatih testimonial", async ({ page }) => {
  await page.goto("/");
  const order = await page.evaluate(() => {
    const why = document.querySelector("#why-title");
    const showcase = document.querySelector("#showcase-title");
    const quickstart = document.querySelector("#quickstart-title");
    return {
      hasAll: Boolean(why && showcase && quickstart),
      whyBeforeQuick: Boolean(why && quickstart && why.compareDocumentPosition(quickstart) & Node.DOCUMENT_POSITION_FOLLOWING),
      showcaseBeforeQuick: Boolean(
        showcase && quickstart && showcase.compareDocumentPosition(quickstart) & Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    };
  });
  expect(order).toEqual({ hasAll: true, whyBeforeQuick: true, showcaseBeforeQuick: true });
});

test("hero phone screenshots have 0% horizontal clipping on 390x844", async ({ page }, testInfo) => {
  if (testInfo.project.name !== "mobile") return;
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/", "/website/", "/kasir/", "/pembukuan/", "/en/"]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const ratios = await page.locator(".hero .phones li img").evaluateAll((imgs) =>
      imgs.map((el) => {
        const img = el as HTMLImageElement;
        const rect = img.getBoundingClientRect();
        const naturalRatio = img.naturalWidth / img.naturalHeight;
        const renderedRatio = rect.width / rect.height;
        return { alt: img.alt, naturalRatio, renderedRatio, diff: Math.abs(renderedRatio - naturalRatio) };
      }),
    );
    expect(ratios.length, path).toBe(2);
    for (const r of ratios) {
      expect(r.diff, `${path}: ${r.alt}`).toBeLessThan(0.01);
    }
  }
});

test("pitch-code persists across pages and appends [ref: code] to wa.me links", async ({ page }) => {
  await page.goto("/?utm_source=threads&utm_medium=pitch&utm_content=k7x2ab");
  await page.goto("/kasir/");
  const waLinks = await page.locator('a[href^="https://wa.me/"]').evaluateAll((els) =>
    els.map((el) => ({
      href: el.getAttribute("href") ?? "",
      code: el.getAttribute("data-umami-event-code") ?? "",
    })),
  );
  expect(waLinks.length).toBeGreaterThanOrEqual(4);
  for (const link of waLinks) {
    expect(link.code).toBe("k7x2ab");
    expect(new URL(link.href).searchParams.get("text")).toMatch(/\[ref: k7x2ab\]$/);
  }
});

test("all 3 ID lane pages include Ummu Alfatih proof, VP Business trust line, 3 FAQs, and lane JSON-LD", async ({
  page,
}) => {
  for (const lane of ["website", "kasir", "pembukuan"]) {
    await page.goto(`/${lane}/`);
    await expect(page.locator(".lane-proof")).toContainText("Ummu Alfatih");
    await expect(page.locator(".lane-proof")).toContainText("VP Business");
    await expect(page.locator(".lane-proof")).toContainText("tahun ke-5");
    await expect(page.locator("details")).toHaveCount(3);
    const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
    const graph = (JSON.parse(jsonLd ?? "{}")["@graph"] ?? []) as Array<Record<string, unknown>>;
    expect(graph.some((n) => n["@type"] === "Service"), lane).toBe(true);
    expect(graph.some((n) => n["@type"] === "FAQPage"), lane).toBe(true);
    expect(graph.find((n) => n["@type"] === "ProfessionalService")?.telephone, lane).toBe("+6285717913273");
  }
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

test("/en/rescue/ renders fixed-scope sprint tiers, individual JSON-LD, mobile sticky bar, and no horizontal overflow", async ({
  page,
}, testInfo) => {
  await page.goto("/en/rescue/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Fix your broken AI app, Postgres bottleneck, or AWS bill in 48 hours.",
  );
  await expect(page.locator('.hero a[data-umami-event="contra-click"]')).toHaveText(
    "Book 48h Rescue on Contra ($500-$750)",
  );
  await expect(page.locator(".risk-note")).toContainText(
    "Written scope before payment · Milestone checkout · 30-day warranty",
  );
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

  const auditLink = page.locator('a[href="/en/audit/"]');
  await expect(auditLink).toBeVisible();
  await expect(auditLink).toHaveAttribute("data-umami-event", "audit-open");
  await expect(auditLink).toHaveAttribute("data-umami-event-spot", "en-rescue");

  const sticky = page.locator(".sticky-rescue");
  if (testInfo.project.name === "mobile") {
    await expect(sticky).not.toHaveAttribute("data-shown");
    await page.locator("#rescue-faq-title").scrollIntoViewIfNeeded();
    await expect(sticky).toHaveAttribute("data-shown", "");
    await expect(sticky.locator(".sticky-primary")).toHaveText("Book 48h Rescue ($500-$750)");
    await expect(sticky.locator(".sticky-wa-btn")).toHaveAttribute("data-umami-event-lane", "rescue");
    await page.locator(".rescue-footer .footer-btn").scrollIntoViewIfNeeded();
    await expect(sticky).not.toHaveAttribute("data-shown");
  } else {
    await expect(sticky).toBeHidden();
  }
});

test("/en/audit/ serves interactive self-audit with live scoring, Umami CTAs, and zero horizontal overflow", async ({
  page,
  request,
}, testInfo) => {
  const res = await request.get("/en/audit/");
  expect(res.status()).toBe(200);

  if (testInfo.project.name === "mobile") {
    await page.setViewportSize({ width: 390, height: 844 });
  } else {
    await page.setViewportSize({ width: 1440, height: 900 });
  }

  await page.goto("/en/audit/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Postgres RLS");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://adyan.admos.id/en/audit/");
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", "https://adyan.admos.id/en/audit/");
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "website");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", "https://adyan.admos.id/og-audit.png");

  const tracker = page.locator(`script[src="${SITE.umamiSrc}"]`);
  await expect(tracker).toHaveAttribute("data-website-id", SITE.umamiId);
  await expect(tracker).toHaveAttribute("data-domains", "adyan.admos.id");

  await expect(page.locator("#btn-copy-summary")).toHaveAttribute("data-umami-event", "audit-copy-summary");
  const contraLink = page.locator("#btn-contra-footer");
  await expect(contraLink).toHaveAttribute("href", "https://contra.com/m_adyan_rohutomo_jrf7e1cm");
  await expect(contraLink).toHaveAttribute("data-umami-event", "contra-click");
  await expect(contraLink).toHaveAttribute("data-umami-event-lane", "audit");
  const rescueLink = page.locator("#btn-rescue-footer");
  await expect(rescueLink).toHaveAttribute("href", "/en/rescue/");
  await expect(rescueLink).toHaveAttribute("data-umami-event", "rescue-open");
  await expect(rescueLink).toHaveAttribute("data-umami-event-spot", "audit");

  for (const id of ["#btn-wa-dynamic", "#btn-wa-footer"]) {
    const wa = page.locator(id);
    await expect(wa).toHaveAttribute("data-umami-event", "wa-click");
    await expect(wa).toHaveAttribute("data-umami-event-lane", "audit");
    await expect(wa).toHaveAttribute("href", new RegExp(`^https://wa\\.me/${SITE.whatsapp}\\?text=`));
  }

  // Initial state: 0 risk score, 0 / 15 checked, 15 check cards rendered.
  await expect(page.locator(".check-card")).toHaveCount(15);
  await expect(page.locator("#score-num")).toHaveText("0");
  await expect(page.locator("#progress-pill")).toHaveText("0 / 15 checked");

  // Tick A1 as Risk (+10, critical RLS).
  await page.locator('#check-A1 .status-btn[data-choice="risk"]').click();
  await expect(page.locator("#score-num")).toHaveText("10");
  await expect(page.locator("#progress-pill")).toHaveText("1 / 15 checked");
  await expect(page.locator("#rec-box")).toHaveAttribute("data-tier", "tier1");
  await expect(page.locator("#btn-wa-dynamic")).toHaveAttribute("href", /Risk%20Score%3A%2010%2F100/);

  // Tick B1 as Unknown (+4 half of 7).
  await page.locator('#check-B1 .status-btn[data-choice="unknown"]').click();
  await expect(page.locator("#score-num")).toHaveText("14");
  await expect(page.locator("#progress-pill")).toHaveText("2 / 15 checked");

  // Reset restores score to 0.
  await page.locator("#btn-reset-top").click();
  await expect(page.locator("#score-num")).toHaveText("0");
  await expect(page.locator("#progress-pill")).toHaveText("0 / 15 checked");

  // Mobile dock is shown only on narrow viewports.
  if (testInfo.project.name === "mobile") {
    await expect(page.locator(".mobile-dock")).toBeVisible();
  } else {
    await expect(page.locator(".mobile-dock")).toBeHidden();
  }

  // Zero horizontal overflow on both mobile (390x844) and desktop (1440x900).
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("/cek-hpp/ calculates HPP and migration score, preserves [ref: audit-excel], and has zero horizontal overflow", async ({
  page,
  request,
}, testInfo) => {
  const res = await request.get("/cek-hpp/");
  expect(res.status()).toBe(200);

  if (testInfo.project.name === "mobile") {
    await page.setViewportSize({ width: 390, height: 844 });
  } else {
    await page.setViewportSize({ width: 1440, height: 900 });
  }

  await page.goto("/cek-hpp/?utm_source=threads&utm_medium=pitch&utm_content=k7x2ab");
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Kalkulator HPP");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://adyan.admos.id/cek-hpp/");
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", "https://adyan.admos.id/cek-hpp/");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", "https://adyan.admos.id/og-cek-hpp.png");

  const tracker = page.locator(`script[src="${SITE.umamiSrc}"]`);
  await expect(tracker).toHaveAttribute("data-website-id", SITE.umamiId);
  await expect(tracker).toHaveAttribute("data-domains", "adyan.admos.id");

  // Back link to /pembukuan/ uses lane-open convention.
  const backLink = page.locator('header a[href="/pembukuan/"]');
  await expect(backLink).toHaveAttribute("data-umami-event", "lane-open");
  await expect(backLink).toHaveAttribute("data-umami-event-lane", "pembukuan");
  await expect(backLink).toHaveAttribute("data-umami-event-spot", "cek-hpp");

  // Worked example 1 (defaults: 65000+4000+3000=72000; 125000*0.95*0.92=109250; profit=37250; margin=34.1%; rec=117686; BEP=162 unit / Rp 20.250.000).
  await expect(page.locator("#outHpp")).toHaveText("Rp 72.000");
  await expect(page.locator("#outNetRev")).toHaveText("Rp 109.250");
  await expect(page.locator("#outProfit")).toHaveText("Rp 37.250");
  await expect(page.locator("#outMargin")).toHaveText("34.1%");
  await expect(page.locator("#outRecPrice")).toHaveText("Rp 117.686");
  await expect(page.locator("#outBep")).toHaveText("162 unit (Rp 20.250.000)");
  await expect(page.locator("#copyHppBtn")).toHaveAttribute("data-umami-event", "cek-hpp-copy-summary");

  // Worked example 2 (loss: 80000+5000+5000=90000; 100000*0.90*0.90=81000; profit=-9000; margin=-11.1%; target=25% => rec=148148; Belum BEP).
  await page.locator("#costProduct").fill("80000");
  await page.locator("#costPack").fill("5000");
  await page.locator("#costInbound").fill("5000");
  await page.locator("#sellPrice").fill("100000");
  await page.locator("#feePct").fill("10");
  await page.locator("#promoPct").fill("10");
  await page.locator("#fixedMonthly").fill("5000000");
  await page.locator("#targetMargin").fill("25");
  await expect(page.locator("#outHpp")).toHaveText("Rp 90.000");
  await expect(page.locator("#outNetRev")).toHaveText("Rp 81.000");
  await expect(page.locator("#outProfit")).toHaveText("Rp -9.000");
  await expect(page.locator("#outMargin")).toHaveText("-11.1%");
  await expect(page.locator("#outRecPrice")).toHaveText("Rp 148.148");
  await expect(page.locator("#outBep")).toHaveText("Belum BEP");

  // Empty, zero, and very large inputs never show NaN or Infinity.
  for (const val of ["", "0", "999999999999999"]) {
    await page.locator("#costProduct").fill(val);
    await page.locator("#sellPrice").fill(val);
    await page.locator("#fixedMonthly").fill(val);
    const panelText = await page.locator("#panel-hpp").innerText();
    expect(panelText).not.toMatch(/NaN|Infinity/);
  }

  // Zero overflow on Calculator tab.
  const hppOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(hppOverflow).toBeLessThanOrEqual(0);

  // Switch to Checklist tab and verify scoring + WA link + single [ref: audit-excel].
  await page.locator("#tab-excel").click();
  await expect(page.locator(".mig-chk")).toHaveCount(12);
  await expect(page.locator("#migScore")).toHaveText("0 / 100");
  await expect(page.locator("#copyMigBtn")).toHaveAttribute("data-umami-event", "cek-hpp-copy-summary");

  for (let i = 0; i < 6; i += 1) {
    await page.locator(".mig-chk").nth(i).check();
  }
  await expect(page.locator("#migScore")).toHaveText("50 / 100");
  await expect(page.locator("#migSummary")).toContainText("6/12 poin siap");

  const waBtn = page.locator("#waMigBtn");
  await expect(waBtn).toHaveAttribute("data-umami-event", "wa-click");
  await expect(waBtn).toHaveAttribute("data-umami-event-lane", "cek-hpp");
  const waHref = (await waBtn.getAttribute("href")) ?? "";
  expect(waHref).toMatch(new RegExp(`^https://wa\\.me/${SITE.whatsapp}\\?text=`));
  const waText = new URL(waHref).searchParams.get("text") ?? "";
  expect(waText).toContain("Skor: 50/100 (6/12 poin siap)");
  expect(waText).toContain("[ref: audit-excel]");
  expect(waText.match(/\[ref:/g)).toHaveLength(1);

  // Zero overflow on Checklist tab.
  const excelOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(excelOverflow).toBeLessThanOrEqual(0);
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
  for (const path of ["/", "/en/", "/website/", "/kasir/", "/pembukuan/", "/cek-hpp/", "/en/rescue/", "/en/audit/"]) {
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
