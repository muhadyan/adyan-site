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
        .locator('a[href^="https://wa.me/"]:not([data-umami-event-spot="quickstart"]):not([data-umami-event-spot="website-perbaikan"])')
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
        .locator('a[href^="https://wa.me/"]:not([data-umami-event-spot="quickstart"]):not([data-umami-event-spot="website-perbaikan"])')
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
  await expect(page.getByRole("article", { name: "Paket Pembukuan" })).toContainText("Rp 10.000.000");
  await expect(page.getByRole("article", { name: "Paket ERP" })).toContainText("Rp 25.000.000");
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

test("/kasir/ hero keeps unified WA CTA, Laris door, single reply line, and captioned mockups without duplicate photo", async ({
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
  // Photo and "ex Tokopedia" live in the trust band once, not repeated in the hero on lane pages.
  await expect(page.locator(".hero .trust .face")).toHaveCount(0);
  await expect(page.locator(".hero")).not.toContainText("ex Tokopedia");
  await expect(page.locator(".hero")).toContainText("Rp 5.000.000");
  await expect(page.locator(".hero .alt-door")).toContainText("gratis 100 pesanan lunas/bulan");
  await expect(page.locator(".hero")).not.toContainText("0,70%");
  await expect(page.locator(".lane-proof .avatar")).toBeVisible();
  await expect(page.locator(".lane-proof")).toContainText("ex Tokopedia");

  if (testInfo.project.name === "mobile") {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    const trust = await page.locator(".hero .trust").boundingBox();
    expect(trust).not.toBeNull();
    expect(trust!.y + trust!.height).toBeLessThanOrEqual(460);
    const shotPanel = await page.locator(".hero .phones").boundingBox();
    expect(shotPanel).not.toBeNull();
    expect(shotPanel!.y).toBeLessThan(844 - 160);
  }
});

test("/pembukuan/ shows outcome H1, both starting prices in hero, full SaaS card facts, and no duplicate grey note", async ({ page }) => {
  await page.goto("/pembukuan/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Laporan laba rugi dan arus kas rapi tanpa rekap nota tiap malam.",
  );
  await expect(page.locator(".hero")).toContainText("draf jurnal");
  await expect(page.locator(".hero .dual-start")).toContainText("Siap pakai: Rp 99.000/bulan, gratis 30 hari pertama");
  await expect(page.locator(".hero .dual-start")).toContainText("Custom: mulai Rp 10.000.000");
  await expect(page.locator(".hero")).not.toContainText("Rp 1.250.000");
  const trial = page.locator('a[data-umami-event="accounting-trial-click"]');
  await expect(trial).toHaveAttribute("href", "https://accounting.admos.id");
  await expect(trial).toHaveAttribute("data-umami-event-lane", "pembukuan");
  await expect(page.locator(".doors")).toContainText("Admos Accounting");
  await expect(page.locator(".doors")).toContainText("Rp 99.000/bulan setelah 30 hari gratis");
  await expect(page.locator(".doors")).toContainText("60 kredit AI selamat datang");
  await expect(page.locator(".doors")).toContainText("200 kredit AI/bulan");
  await expect(page.locator(".doors")).not.toContainText("Rp 1.250.000");
  await expect(page.locator(".doors")).not.toContainText("Rp 10.000.000");
  await expect(page.locator(".quickstart .saas-note")).toHaveCount(0);
  const checkerLink = page.locator('a[href="/cek-hpp/"]');
  await expect(checkerLink).toBeVisible();
  await expect(checkerLink).toHaveAttribute("data-umami-event", "cek-hpp-open");
  await expect(checkerLink).toHaveAttribute("data-umami-event-spot", "pembukuan");
  await expect(checkerLink).toContainText("Kalkulator HPP & Checklist Migrasi 12 Poin gratis");
});

test("/ shows secondary /cek-hpp/ link in Quickstart with zero horizontal overflow", async ({ page }, testInfo) => {
  if (testInfo.project.name === "mobile") {
    await page.setViewportSize({ width: 390, height: 844 });
  } else {
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  await page.goto("/");
  const checkerLink = page.locator('a[href="/cek-hpp/"]');
  await expect(checkerLink).toBeVisible();
  await expect(checkerLink).toHaveAttribute("data-umami-event", "cek-hpp-open");
  await expect(checkerLink).toHaveAttribute("data-umami-event-spot", "home");
  await expect(page.locator(".quickstart .checker-callout")).toContainText("Excel usahamu");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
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
    "Written scope before payment. Milestone checkout. 30-day warranty.",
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

test("/cek-hpp/ parses Indonesian numbers, validates errors, handles CUAN events, and has zero horizontal overflow", async ({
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

  // Back link to /pembukuan/ uses lane-open convention; footer has tight parentheses.
  const backLink = page.locator('header a[href="/pembukuan/"]');
  await expect(backLink).toHaveAttribute("data-umami-event", "lane-open");
  await expect(backLink).toHaveAttribute("data-umami-event-lane", "pembukuan");
  await expect(page.locator(".site-footer")).toContainText("(adyan.admos.id/pembukuan/)");

  // Admos Accounting trial link with CUAN Umami event.
  const trialLink = page.locator('a[data-umami-event="accounting-trial-click"]');
  await expect(trialLink).toHaveAttribute("href", "https://accounting.admos.id");
  await expect(trialLink).toHaveAttribute("data-umami-event-spot", "cek-hpp");

  // Default values show Indonesian dot separators and comma decimal percentages.
  await expect(page.locator("#costProduct")).toHaveValue("65.000");
  await expect(page.locator("#sellPrice")).toHaveValue("125.000");
  await expect(page.locator("#fixedMonthly")).toHaveValue("6.000.000");
  await expect(page.locator("#outHpp")).toHaveText("Rp 72.000");
  await expect(page.locator("#outNetRev")).toHaveText("Rp 109.250");
  await expect(page.locator("#outProfit")).toHaveText("Rp 37.250");
  await expect(page.locator("#outMargin")).toHaveText("34,1%");
  await expect(page.locator("#outRecPrice")).toHaveText("Rp 117.686");
  await expect(page.locator("#outBep")).toHaveText("162 unit (Rp 20.250.000)");
  await expect(page.locator("#copyHppBtn")).toHaveAttribute("data-umami-event", "hpp-copy-summary");

  // Real typing & pasting of Indonesian formats (1.000.000, 65.000, 1,000,000, 0,70, 0.70).
  await page.locator("#sellPrice").fill("1.000.000");
  await expect(page.locator("#outNetRev")).toHaveText("Rp 874.000");
  await page.locator("#sellPrice").fill("");
  await page.locator("#sellPrice").pressSequentially("1,000,000");
  await page.locator("#sellPrice").blur();
  await expect(page.locator("#sellPrice")).toHaveValue("1.000.000");
  await expect(page.locator("#outNetRev")).toHaveText("Rp 874.000");

  await page.locator("#costProduct").fill("65.000");
  await expect(page.locator("#outHpp")).toHaveText("Rp 72.000");

  // Paste event check for 1.000.000 and 0,70.
  await page.locator("#sellPrice").evaluate((el) => {
    const input = el as HTMLInputElement;
    input.value = "1.000.000";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("blur", { bubbles: true }));
  });
  await expect(page.locator("#outNetRev")).toHaveText("Rp 874.000");

  await page.locator("#feePct").fill("0,70");
  await page.locator("#promoPct").fill("0");
  await expect(page.locator("#feePct")).toHaveAttribute("aria-invalid", "false");
  await expect(page.locator("#outNetRev")).toHaveText("Rp 993.000");

  await page.locator("#feePct").fill("0.70");
  await expect(page.locator("#feePct")).toHaveAttribute("aria-invalid", "false");
  await expect(page.locator("#outNetRev")).toHaveText("Rp 993.000");

  // Review Example 1: Normal profitable case.
  await page.locator("#costProduct").fill("40.000");
  await page.locator("#costPack").fill("5.000");
  await page.locator("#costInbound").fill("5.000");
  await page.locator("#sellPrice").fill("100.000");
  await page.locator("#feePct").fill("12");
  await page.locator("#promoPct").fill("10");
  await page.locator("#fixedMonthly").fill("8.000.000");
  await page.locator("#targetMargin").fill("35");
  await expect(page.locator("#outHpp")).toHaveText("Rp 50.000");
  await expect(page.locator("#outNetRev")).toHaveText("Rp 79.200");
  await expect(page.locator("#outProfit")).toHaveText("Rp 29.200");
  await expect(page.locator("#outMargin")).toHaveText("36,9%");
  await expect(page.locator("#outRecPrice")).toHaveText("Rp 97.125");
  await expect(page.locator("#outBep")).toHaveText("274 unit (Rp 27.400.000)");

  // Review Example 2: Zero sales price (empty string treated as 0).
  await page.locator("#costProduct").fill("65.000");
  await page.locator("#costPack").fill("4.000");
  await page.locator("#costInbound").fill("3.000");
  await page.locator("#sellPrice").fill("");
  await page.locator("#feePct").fill("8");
  await page.locator("#promoPct").fill("5");
  await page.locator("#fixedMonthly").fill("6.000.000");
  await page.locator("#targetMargin").fill("30");
  await expect(page.locator("#outHpp")).toHaveText("Rp 72.000");
  await expect(page.locator("#outNetRev")).toHaveText("Rp 0");
  await expect(page.locator("#outProfit")).toHaveText("-Rp 72.000");
  await expect(page.locator("#outMargin")).toHaveText("0,0%");
  await expect(page.locator("#outRecPrice")).toHaveText("Rp 117.686");
  await expect(page.locator("#outBep")).toHaveText("Belum BEP");

  // Review Example 3: Price below cost.
  await page.locator("#costProduct").fill("70.000");
  await page.locator("#costPack").fill("5.000");
  await page.locator("#costInbound").fill("5.000");
  await page.locator("#sellPrice").fill("75.000");
  await page.locator("#feePct").fill("5");
  await page.locator("#promoPct").fill("0");
  await page.locator("#fixedMonthly").fill("4.500.000");
  await page.locator("#targetMargin").fill("25");
  await expect(page.locator("#outHpp")).toHaveText("Rp 80.000");
  await expect(page.locator("#outNetRev")).toHaveText("Rp 71.250");
  await expect(page.locator("#outProfit")).toHaveText("-Rp 8.750");
  await expect(page.locator("#outMargin")).toHaveText("-12,3%");
  await expect(page.locator("#outRecPrice")).toHaveText("Rp 112.281");
  await expect(page.locator("#outBep")).toHaveText("Belum BEP");

  // Review Example 4: Billions.
  await page.locator("#costProduct").fill("1.500.000.000");
  await page.locator("#costPack").fill("25.000.000");
  await page.locator("#costInbound").fill("75.000.000");
  await page.locator("#sellPrice").fill("2.500.000.000");
  await page.locator("#feePct").fill("5");
  await page.locator("#promoPct").fill("2");
  await page.locator("#fixedMonthly").fill("10.000.000.000");
  await page.locator("#targetMargin").fill("30");
  await expect(page.locator("#outHpp")).toHaveText("Rp 1.600.000.000");
  await expect(page.locator("#outNetRev")).toHaveText("Rp 2.327.500.000");
  await expect(page.locator("#outProfit")).toHaveText("Rp 727.500.000");
  await expect(page.locator("#outMargin")).toHaveText("31,3%");
  await expect(page.locator("#outRecPrice")).toHaveText("Rp 2.455.117.385");
  await expect(page.locator("#outBep")).toHaveText("14 unit (Rp 35.000.000.000)");

  // Exact break-even (impas) says impas, not rugi Rp 0.
  await page.locator("#costProduct").fill("72.000");
  await page.locator("#costPack").fill("0");
  await page.locator("#costInbound").fill("0");
  await page.locator("#sellPrice").fill("72.000");
  await page.locator("#feePct").fill("0");
  await page.locator("#promoPct").fill("0");
  await expect(page.locator("#outProfit")).toHaveText("Rp 0");
  await expect(page.locator("#outBep")).toHaveText("Impas / unit");
  await expect(page.locator("#hppAdvice")).toContainText("Impas");

  // Invalid inputs (abc, -50000, 1e308) show inline aria-invalid error and do NOT silently count as 0.
  await page.locator("#costProduct").fill("abc");
  await expect(page.locator("#costProduct")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#err-costProduct")).toBeVisible();
  await expect(page.locator("#outHpp")).toHaveText("-");

  await page.locator("#costProduct").fill("-50000");
  await expect(page.locator("#costProduct")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#err-costProduct")).toContainText("negatif");
  await expect(page.locator("#outHpp")).toHaveText("-");

  await page.locator("#costProduct").fill("1e308");
  await expect(page.locator("#costProduct")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#err-costProduct")).toContainText("terlalu besar");
  await expect(page.locator("#outHpp")).toHaveText("-");
  expect(await page.locator("#panel-hpp").innerText()).not.toMatch(/NaN|Infinity|100,0%/);

  await page.locator("#costProduct").fill("65.000");
  await expect(page.locator("#costProduct")).toHaveAttribute("aria-invalid", "false");
  await expect(page.locator("#err-costProduct")).toBeHidden();

  // Zero overflow on Calculator tab.
  const hppOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(hppOverflow).toBeLessThanOrEqual(0);

  // Switch to Checklist tab and verify scoring + WA link + single [ref: audit-excel].
  await page.locator("#tab-excel").click();
  await expect(page.locator(".mig-chk")).toHaveCount(12);
  await expect(page.locator("#migScore")).toHaveText("0 / 100");
  await expect(page.locator("#copyMigBtn")).toHaveAttribute("data-umami-event", "hpp-copy-summary");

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

test("UI/UX cleanup: no sideways overflow at 390x844 and 1440x900 on every page", async ({ page }) => {
  const allPaths = [
    "/",
    "/en/",
    "/website/",
    "/kasir/",
    "/pembukuan/",
    "/en/website/",
    "/en/kasir/",
    "/en/pembukuan/",
    "/cek-hpp/",
    "/en/rescue/",
    "/en/audit/",
  ];
  for (const vp of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(vp);
    for (const path of allPaths) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${path} @ ${vp.width}x${vp.height}`).toBeLessThanOrEqual(0);
    }
  }
});

test("UI/UX cleanup: every visible button and stand-alone link is at least 40px high on phone", async ({
  page,
}, testInfo) => {
  if (testInfo.project.name !== "mobile") return;
  await page.setViewportSize({ width: 390, height: 844 });

  const allPaths = [
    "/",
    "/en/",
    "/website/",
    "/kasir/",
    "/pembukuan/",
    "/en/website/",
    "/en/kasir/",
    "/en/pembukuan/",
    "/cek-hpp/",
    "/en/rescue/",
    "/en/audit/",
    "/privacy/",
    "/terms/",
  ];

  for (const path of allPaths) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const small = await page.evaluate(() => {
      const hits: string[] = [];
      const isVisible = (el: Element): boolean => {
        if (el.closest("[hidden]")) return false;
        const s = getComputedStyle(el);
        if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      const isInlineInSentence = (el: Element): boolean => {
        if (el.tagName !== "A") return false;
        if (el.classList.contains("button") || el.classList.contains("btn") || el.classList.contains("visit") || el.classList.contains("back")) {
          return false;
        }
        const parent = el.parentElement;
        if (!parent || !["P", "LI", "SPAN", "TD", "DD"].includes(parent.tagName)) return false;
        const clone = parent.cloneNode(true) as Element;
        for (const a of clone.querySelectorAll("a")) a.remove();
        // Text outside links in the same paragraph/sentence marks an inline sentence link.
        return (clone.textContent ?? "").replace(/[().,:;!?'"“”\s]/g, "").length > 0;
      };

      for (const el of document.querySelectorAll("a[href], button")) {
        if (el.classList.contains("skip")) continue;
        if (!isVisible(el)) continue;
        if (isInlineInSentence(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.height < 39.9) {
          hits.push(`${el.tagName}.${el.className} "${(el.textContent ?? "").trim().slice(0, 40)}" = ${r.height.toFixed(1)}px`);
        }
      }
      return hits;
    });
    expect(small, path).toEqual([]);
  }
});

test("UI/UX cleanup: header keeps visible space before the dot on all headers", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [path, sel] of [
    ["/", ".header .name"],
    ["/en/rescue/", ".rescue-header .name"],
    ["/cek-hpp/", ".site-header .brand-link"],
  ] as const) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const gap = await page.locator(sel).evaluate((el) => {
      const span = el.querySelector("span");
      if (!span) return -1;
      const nameNode = el.firstChild;
      if (!nameNode || nameNode.nodeType !== Node.TEXT_NODE) return -1;
      const r1 = document.createRange();
      r1.selectNodeContents(nameNode);
      const r2 = document.createRange();
      const text = span.textContent ?? "";
      const dotIdx = text.indexOf("·");
      if (dotIdx === -1 || !span.firstChild) return -1;
      r2.setStart(span.firstChild, dotIdx);
      r2.setEnd(span.firstChild, dotIdx + 1);
      return r2.getBoundingClientRect().left - r1.getBoundingClientRect().right;
    });
    expect(gap, path).toBeGreaterThanOrEqual(2);
  }
});

test("UI/UX cleanup: / and /en/ heroes show portrait and ex Tokopedia on mobile; /en/kasir/ omits duplicate custom price", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/", "/en/"]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator(".hero .trust-home .face")).toBeVisible();
    await expect(page.locator(".hero .trust-home")).toContainText("ex Tokopedia");
    await expect(page.locator(".hero .chip")).toHaveCount(0);
    await expect(page.locator(".hero .trust-home")).not.toContainText("·");
    const box = await page.locator(".hero .trust-home .face").boundingBox();
    expect(box!.y + box!.height, path).toBeLessThan(844 * 2);
  }
  await page.goto("/en/kasir/");
  await expect(page.locator(".doors")).not.toContainText("Rp5 million");
});

test("UI/UX cleanup: /en/audit/ respects prefers-reduced-motion and fits Reset inside 390px jump bar", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en/audit/");
  const reduced = await page.evaluate(() => ({
    scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
    btnTransition: getComputedStyle(document.querySelector(".btn")!).transitionDuration,
  }));
  expect(reduced.scrollBehavior).toBe("auto");
  expect(reduced.btnTransition).toBe("0s");

  const barCheck = await page.evaluate(() => {
    const inner = document.querySelector(".jump-inner")!;
    const reset = document.getElementById("btn-reset-top")!.getBoundingClientRect();
    return {
      overflow: inner.scrollWidth - inner.clientWidth,
      resetLeft: reset.left,
      resetRight: reset.right,
      viewportWidth: document.documentElement.clientWidth,
    };
  });
  expect(barCheck.overflow).toBeLessThanOrEqual(0);
  expect(barCheck.resetLeft).toBeGreaterThanOrEqual(0);
  expect(barCheck.resetRight).toBeLessThanOrEqual(barCheck.viewportWidth);
});

test("UI/UX cleanup: /en/rescue/ and /en/audit/ show both winter and summer US ET overlap hours", async ({
  page,
}) => {
  for (const path of ["/en/rescue/", "/en/audit/"]) {
    await page.goto(path);
    const body = await page.evaluate(() => document.body.innerText);
    expect(body, path).toContain("8-10 AM ET in winter, 9-11 AM ET in summer");
  }
});

test("UI/UX cleanup: text sizes are at least 13px on /en/audit/ and /en/rescue/ diagram", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en/audit/");
  const smallAudit = await page.evaluate(() => {
    const hits: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const text = node.textContent?.trim();
      if (!text) continue;
      const el = node.parentElement;
      if (!el) continue;
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const size = parseFloat(style.fontSize);
      if (size < 13) hits.push(`${el.tagName}.${el.className}: ${size}px ("${text.slice(0, 30)}")`);
    }
    return hits;
  });
  expect(smallAudit).toEqual([]);

  await page.goto("/en/rescue/");
  const smallDiagram = await page.evaluate(() => {
    const card = document.querySelector(".arch-card");
    if (!card) return ["missing .arch-card"];
    const hits: string[] = [];
    for (const el of card.querySelectorAll("strong, span, p, text")) {
      const style = getComputedStyle(el);
      const size = parseFloat(style.fontSize);
      if (size < 13) hits.push(`${el.tagName}: ${size}px ("${el.textContent?.trim()}")`);
    }
    return hits;
  });
  expect(smallDiagram).toEqual([]);
});

test("UI/UX cleanup: Indonesian pages use one Rp X.XXX.XXX price format", async ({ page }) => {
  for (const path of ["/", "/website/", "/kasir/", "/pembukuan/", "/cek-hpp/"]) {
    await page.goto(path);
    const body = await page.evaluate(() => document.body.innerText);
    const badPrices = body.match(/Rp\d|Rp\s[\d.,]+\s?(juta|jt|ribu|rb)\b|\/bln\b/g) ?? [];
    expect(badPrices, path).toEqual([]);
  }
});

test("UI/UX cleanup: footer WhatsApp button fits on one line at 390px", async ({ page }, testInfo) => {
  if (testInfo.project.name !== "mobile") return;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const btn = page.locator(".footer .cta .button");
  const lines = await btn.evaluate((el) => {
    const range = document.createRange();
    for (const node of el.childNodes) {
      if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
        range.selectNodeContents(node);
        return range.getClientRects().length;
      }
    }
    return 0;
  });
  expect(lines).toBe(1);
});

test("UI/UX cleanup: /cek-hpp/ supports arrow-key tabs and moves focus to checklist", async ({ page }) => {
  await page.goto("/cek-hpp/");
  const tabHpp = page.locator("#tab-hpp");
  const tabExcel = page.locator("#tab-excel");
  await tabHpp.focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabExcel).toBeFocused();
  await expect(tabExcel).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowLeft");
  await expect(tabHpp).toBeFocused();
  await expect(tabHpp).toHaveAttribute("aria-selected", "true");

  await page.locator("#goChecklistBtn").click();
  await expect(tabExcel).toHaveAttribute("aria-selected", "true");
  const focusInChecklist = await page.evaluate(() => {
    const panel = document.getElementById("panel-excel");
    return Boolean(panel && panel.contains(document.activeElement));
  });
  expect(focusInChecklist).toBe(true);
});

test("UI/UX cleanup: anchor links land clear of the sticky header at 390x844 and 1440x900", async ({ page }) => {
  for (const vp of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(vp);
    for (const path of ["/kasir/", "/pembukuan/"]) {
      await page.goto(path);
      await page.locator('a[href="#get-title"]').click();
      await page.waitForTimeout(450);
      const gap = await page.evaluate(() => {
        const header = document.querySelector(".header")!.getBoundingClientRect();
        const target = document.getElementById("get-title")!.getBoundingClientRect();
        return target.top - header.bottom;
      });
      expect(gap, `${path} @ ${vp.width}x${vp.height}`).toBeGreaterThanOrEqual(0);
    }

    await page.goto("/en/audit/");
    await page.locator('.jump-tab[data-scroll-target="section-b"]').click();
    await page.waitForTimeout(450);
    const auditGap = await page.evaluate(() => {
      const bar = document.querySelector(".jump-bar")!.getBoundingClientRect();
      const target = document.getElementById("section-b")!.getBoundingClientRect();
      return target.top - bar.bottom;
    });
    expect(auditGap, `/en/audit/ @ ${vp.width}x${vp.height}`).toBeGreaterThanOrEqual(0);
  }
});

test("uses postcode 55282 and omits old postcode 55281 across the built site", async ({ page }) => {
  const allPaths = [
    "/",
    "/en/",
    "/website/",
    "/kasir/",
    "/pembukuan/",
    "/en/website/",
    "/en/kasir/",
    "/en/pembukuan/",
    "/cek-hpp/",
    "/en/rescue/",
    "/en/audit/",
    "/privacy/",
    "/terms/",
  ];
  for (const path of allPaths) {
    await page.goto(path);
    const html = await page.content();
    expect(html, `${path} should not contain 55281`).not.toContain("55281");
  }
  await page.goto("/");
  await expect(page.locator("footer address")).toContainText("55282");
  const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
  expect(jsonLd).toContain('"postalCode":"55282"');
});

test("/en/audit/ uses the site fonts, ledger tokens, shared header/footer, and matches /en/rescue/ style", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en/audit/");
  await page.evaluate(() => document.fonts.ready);

  const styleCheck = await page.evaluate(() => {
    const rootStyle = getComputedStyle(document.documentElement);
    const bodyStyle = getComputedStyle(document.body);
    const h1Style = getComputedStyle(document.querySelector("h1")!);
    const preStyle = getComputedStyle(document.querySelector("pre.snippet")!);
    const scoreStyle = getComputedStyle(document.getElementById("score-num")!);
    const heroStyle = getComputedStyle(document.querySelector(".hero")!);
    const primaryBtn = getComputedStyle(document.querySelector(".hero .button")!);
    const checkCard = getComputedStyle(document.querySelector(".check-card")!);
    const header = document.querySelector("header.rescue-header");
    const footer = document.querySelector("footer.rescue-footer");
    return {
      paperToken: rootStyle.getPropertyValue("--paper").trim(),
      ledgerToken: rootStyle.getPropertyValue("--ledger").trim(),
      bodyBg: bodyStyle.backgroundColor,
      bodyFont: bodyStyle.fontFamily,
      h1Font: h1Style.fontFamily,
      h1Wdth: h1Style.fontVariationSettings,
      preFont: preStyle.fontFamily,
      scoreFont: scoreStyle.fontFamily,
      heroBgImage: heroStyle.backgroundImage,
      primaryBtnBg: primaryBtn.backgroundColor,
      checkCardShadow: checkCard.boxShadow,
      hasHeader: Boolean(header),
      hasFooter: Boolean(footer),
      backLinkHref: header?.querySelector(".back")?.getAttribute("href"),
    };
  });

  expect(styleCheck.paperToken).toBe("#f2f4ef");
  expect(styleCheck.ledgerToken).toBe("#1f5e4b");
  expect(styleCheck.bodyBg).toBe("rgb(242, 244, 239)");
  expect(styleCheck.primaryBtnBg).toBe("rgb(31, 94, 75)");
  expect(styleCheck.bodyFont).toContain("Archivo");
  expect(styleCheck.h1Font).toContain("Archivo");
  expect(styleCheck.h1Wdth).toContain("wdth");
  expect(styleCheck.preFont).toContain("Martian Mono");
  expect(styleCheck.scoreFont).toContain("Martian Mono");
  expect(styleCheck.heroBgImage).toBe("none");
  expect(styleCheck.checkCardShadow).toBe("none");
  expect(styleCheck.hasHeader).toBe(true);
  expect(styleCheck.hasFooter).toBe(true);
  expect(styleCheck.backLinkHref).toBe("/en/rescue/");
});

test("/en/audit/ preserves exact score, triage, copied summary, and saved progress from origin/main", async ({
  page,
}) => {
  const cases = [
    {
      name: "none",
      payload: { answers: {}, stackNote: "" },
      score: "0",
      checked: "0 / 15 checked",
      tier: "neutral",
      heading: "Complete at least 1 check",
      summary: [
        "48h Production Readiness Self-Audit Summary",
        "Risk Score: 0/100 (0/15 checks answered)",
        "Breakdown: A RLS/Sec 0/43 | B Latency 0/31 | C AWS/Retries 0/26",
        "Triage: Complete at least 1 check",
        "Top flags: none marked Risk or Unknown yet.",
        "Next step: reply with a quick written scope check (plain PostgreSQL RLS, Go, Node/TS, AWS, Docker).",
      ].join("\n"),
    },
    {
      name: "mixed",
      payload: {
        answers: {
          A1: "pass",
          A2: "risk",
          A3: "unknown",
          B1: "risk",
          B2: "unknown",
          B3: "pass",
          C1: "risk",
          C2: "pass",
          C4: "unknown",
        },
        stackNote: "Next.js + Postgres + AWS EC2, ~$420/mo",
      },
      score: "33",
      checked: "9 / 15 checked",
      tier: "tier1",
      heading: "Tier 1: 48h AI-App & Postgres RLS Rescue ($500 Contra / $550 Upwork)",
      summary: [
        "48h Production Readiness Self-Audit Summary",
        "Risk Score: 33/100 (9/15 checks answered)",
        "Breakdown: A RLS/Sec 14/43 | B Latency 11/31 | C AWS/Retries 8/26",
        "Triage: Tier 1: 48h AI-App & Postgres RLS Rescue ($500 Contra / $550 Upwork)",
        "Stack/Bill: Next.js + Postgres + AWS EC2, ~$420/mo",
        "Top flags:",
        "- [A2 RISK, +10] Zero USING (true) or blanket public policies on tenant data",
        "- [B1 RISK, +7] Top total-time queries audited via pg_stat_statements",
        "- [C1 RISK, +6] EC2 and RDS instances right-sized against 14-day CPU and RAM",
        "- [A3 UNKNOWN, +4] INSERT and UPDATE policies explicitly declare WITH CHECK",
        "- [B2 UNKNOWN, +4] No runaway sequential scans on large tenant, FK, or JSONB tables",
        "- [C4 UNKNOWN, +2] Detached EBS volumes, old snapshots, and idle Elastic IPs cleared",
        "Next step: reply with a quick written scope check (plain PostgreSQL RLS, Go, Node/TS, AWS, Docker).",
      ].join("\n"),
    },
    {
      name: "all_risk",
      payload: {
        answers: {
          A1: "risk",
          A2: "risk",
          A3: "risk",
          A4: "risk",
          A5: "risk",
          B1: "risk",
          B2: "risk",
          B3: "risk",
          B4: "risk",
          B5: "risk",
          C1: "risk",
          C2: "risk",
          C3: "risk",
          C4: "risk",
          C5: "risk",
        },
        stackNote: "Go + Postgres + AWS, ~$1200/mo",
      },
      score: "100",
      checked: "15 / 15 checked",
      tier: "tier1",
      heading: "Tier 1: 48h AI-App & Postgres RLS Rescue ($500 Contra / $550 Upwork)",
      summary: [
        "48h Production Readiness Self-Audit Summary",
        "Risk Score: 100/100 (15/15 checks answered)",
        "Breakdown: A RLS/Sec 43/43 | B Latency 31/31 | C AWS/Retries 26/26",
        "Triage: Tier 1: 48h AI-App & Postgres RLS Rescue ($500 Contra / $550 Upwork)",
        "Stack/Bill: Go + Postgres + AWS, ~$1200/mo",
        "Top flags:",
        "- [A2 RISK, +10] Zero USING (true) or blanket public policies on tenant data",
        "- [A1 RISK, +10] Tenant tables enforce both ENABLE and FORCE ROW LEVEL SECURITY",
        "- [A5 RISK, +8] Service keys, DB URLs, and LLM tokens stay out of client bundles",
        "- [A4 RISK, +8] Transaction-scoped SET LOCAL used under connection pooling",
        "- [B2 RISK, +7] No runaway sequential scans on large tenant, FK, or JSONB tables",
        "- [B1 RISK, +7] Top total-time queries audited via pg_stat_statements",
        "Next step: reply with a quick written scope check (plain PostgreSQL RLS, Go, Node/TS, AWS, Docker).",
      ].join("\n"),
    },
    {
      name: "tier2_only",
      payload: {
        answers: {
          A1: "pass",
          A2: "pass",
          A3: "pass",
          A4: "pass",
          A5: "pass",
          B1: "risk",
          B2: "risk",
          C1: "risk",
          C2: "unknown",
        },
        stackNote: "Laravel + Postgres + AWS EC2",
      },
      score: "23",
      checked: "9 / 15 checked",
      tier: "tier2",
      heading: "Tier 2: 48h Latency & AWS Cost Rescue ($750 fixed)",
      summary: [
        "48h Production Readiness Self-Audit Summary",
        "Risk Score: 23/100 (9/15 checks answered)",
        "Breakdown: A RLS/Sec 0/43 | B Latency 14/31 | C AWS/Retries 9/26",
        "Triage: Tier 2: 48h Latency & AWS Cost Rescue ($750 fixed)",
        "Stack/Bill: Laravel + Postgres + AWS EC2",
        "Top flags:",
        "- [B2 RISK, +7] No runaway sequential scans on large tenant, FK, or JSONB tables",
        "- [B1 RISK, +7] Top total-time queries audited via pg_stat_statements",
        "- [C1 RISK, +6] EC2 and RDS instances right-sized against 14-day CPU and RAM",
        "- [C2 UNKNOWN, +3] NAT Gateway and cross-AZ data transfer charges accounted for",
        "Next step: reply with a quick written scope check (plain PostgreSQL RLS, Go, Node/TS, AWS, Docker).",
      ].join("\n"),
    },
  ];

  await page.goto("/en/audit/");
  for (const c of cases) {
    await page.evaluate((payload) => {
      localStorage.setItem("admos_prod_readiness_audit_v1", JSON.stringify(payload));
    }, c.payload);
    await page.reload();
    await expect(page.locator("#score-num"), c.name).toHaveText(c.score);
    await expect(page.locator("#progress-pill"), c.name).toHaveText(c.checked);
    await expect(page.locator("#rec-box"), c.name).toHaveAttribute("data-tier", c.tier);
    await expect(page.locator("#rec-heading"), c.name).toHaveText(c.heading);
    await expect(page.locator("#summary-preview"), c.name).toHaveValue(c.summary);
    await expect(page.locator("#stack-note"), c.name).toHaveValue(c.payload.stackNote);
  }
});

test("/en/audit/ aligns jump bar gutter, fits hero CTA above dock, keeps footer clear, and flags scrollable code on 390x844", async ({
  page,
}, testInfo) => {
  if (testInfo.project.name !== "mobile") return;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en/audit/");
  await page.evaluate(() => document.fonts.ready);

  const layout = await page.evaluate(() => {
    const mainWrap = document.querySelector("main.wrap")!;
    const jumpInner = document.querySelector(".jump-inner")!;
    const headerInner = document.querySelector(".header-inner")!;
    const heroBtn = document.querySelector(".hero .button")!.getBoundingClientRect();
    const dock = document.querySelector(".mobile-dock")!.getBoundingClientRect();
    const mainStyle = getComputedStyle(mainWrap);
    const jumpStyle = getComputedStyle(jumpInner);
    const headerStyle = getComputedStyle(headerInner);
    const scrollableCount = document.querySelectorAll('.code-wrap[data-scrollable="true"]').length;
    const preOverflowCount = Array.from(document.querySelectorAll("pre.snippet")).filter(
      (pre) => pre.scrollWidth > pre.clientWidth + 1,
    ).length;
    return {
      mainPadLeft: mainStyle.paddingLeft,
      jumpPadLeft: jumpStyle.paddingLeft,
      headerPadLeft: headerStyle.paddingLeft,
      heroBtnBottom: heroBtn.bottom,
      dockTop: dock.top,
      scrollableCount,
      preOverflowCount,
    };
  });

  expect(layout.jumpPadLeft).toBe(layout.mainPadLeft);
  expect(layout.headerPadLeft).toBe(layout.mainPadLeft);
  expect(layout.heroBtnBottom).toBeLessThanOrEqual(layout.dockTop - 8);
  expect(layout.scrollableCount).toBe(layout.preOverflowCount);
  expect(layout.preOverflowCount).toBeGreaterThan(0);

  // Scrolled to very bottom: footer base links remain clear above mobile dock.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const clearance = await page.evaluate(() => {
    const lastLink = document.querySelector("footer.rescue-footer .base a")!.getBoundingClientRect();
    const dock = document.querySelector(".mobile-dock")!.getBoundingClientRect();
    return dock.top - lastLink.bottom;
  });
  expect(clearance).toBeGreaterThanOrEqual(0);
});

test("/en/audit/ print view shows all 15 checks cleanly and hides interactive chrome", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en/audit/");
  await page.emulateMedia({ media: "print" });

  const printInfo = await page.evaluate(() => {
    const checks = Array.from(document.querySelectorAll(".check-card"));
    const visibleChecks = checks.filter((el) => getComputedStyle(el).display !== "none").length;
    const hidden = [".rescue-header", ".jump-bar", ".mobile-dock", ".hero-actions", ".copy-code-btn"].every((sel) => {
      const el = document.querySelector(sel);
      return !el || getComputedStyle(el).display === "none";
    });
    const bg = getComputedStyle(document.body).backgroundColor;
    const fg = getComputedStyle(document.body).color;
    return { visibleChecks, hidden, bg, fg };
  });

  expect(printInfo.visibleChecks).toBe(15);
  expect(printInfo.hidden).toBe(true);
  expect(printInfo.bg).toBe("rgb(255, 255, 255)");
  expect(printInfo.fg).toBe("rgb(0, 0, 0)");
});

test("PR #34 review: skip link renders visibly above EnHeader on Tab on /en/audit/ and /en/rescue/", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of ["/en/audit/", "/en/rescue/"]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await page.keyboard.press("Tab");
    const skipCheck = await page.evaluate(() => {
      const skip = document.querySelector("a.skip") as HTMLElement | null;
      if (!skip) return { focused: false, topHit: "missing" };
      const r = skip.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return {
        focused: document.activeElement === skip,
        top: r.top,
        topHit: hit === skip ? "skip" : hit ? `${hit.tagName}.${hit.className}` : "none",
      };
    });
    expect(skipCheck.focused, path).toBe(true);
    expect(skipCheck.top, path).toBeGreaterThanOrEqual(0);
    expect(skipCheck.topHit, path).toBe("skip");
  }
});

test("PR #34 review: code snippet focus ring is unclipped and Copy button focus ring has >= 3:1 contrast", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en/audit/");
  await page.evaluate(() => document.fonts.ready);

  // Use keyboard Tab from A1 Unknown button -> Copy button -> pre#code-A1 so :focus-visible matches.
  await page.locator('#check-A1 .status-btn[data-choice="unknown"]').focus();
  await page.keyboard.press("Tab");
  const copyFocus = await page.evaluate(() => {
    const parse = (s: string) => {
      const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      return m ? [+m[1], +m[2], +m[3]] : [0, 0, 0];
    };
    const lum = ([r, g, b]: number[]) => {
      const f = (v: number) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratio = (a: number[], b: number[]) => {
      const l1 = lum(a);
      const l2 = lum(b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const btn = document.activeElement as HTMLElement;
    const header = btn.closest(".code-header")!;
    const btnStyle = getComputedStyle(btn);
    const hdrStyle = getComputedStyle(header);
    return {
      isCopy: btn.classList.contains("copy-code-btn"),
      outlineWidth: parseFloat(btnStyle.outlineWidth),
      outlineStyle: btnStyle.outlineStyle,
      contrast: ratio(parse(btnStyle.outlineColor), parse(hdrStyle.backgroundColor)),
    };
  });
  expect(copyFocus.isCopy).toBe(true);
  expect(copyFocus.outlineStyle).not.toBe("none");
  expect(copyFocus.outlineWidth).toBeGreaterThanOrEqual(2);
  expect(copyFocus.contrast).toBeGreaterThanOrEqual(3);

  await page.keyboard.press("Tab");
  const preFocus = await page.evaluate(() => {
    const parse = (s: string) => {
      const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      return m ? [+m[1], +m[2], +m[3]] : [0, 0, 0];
    };
    const lum = ([r, g, b]: number[]) => {
      const f = (v: number) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratio = (a: number[], b: number[]) => {
      const l1 = lum(a);
      const l2 = lum(b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const pre = document.activeElement as HTMLElement;
    const wrap = pre.closest(".code-wrap")!;
    const preStyle = getComputedStyle(pre);
    const wrapStyle = getComputedStyle(wrap);
    return {
      isPre: pre.tagName === "PRE",
      wrapOverflow: wrapStyle.overflow,
      outlineWidth: parseFloat(preStyle.outlineWidth),
      outlineStyle: preStyle.outlineStyle,
      outlineOffset: parseFloat(preStyle.outlineOffset),
      contrast: ratio(parse(preStyle.outlineColor), parse(preStyle.backgroundColor)),
    };
  });
  expect(preFocus.isPre).toBe(true);
  expect(preFocus.outlineStyle).not.toBe("none");
  expect(preFocus.outlineWidth).toBeGreaterThanOrEqual(2);
  expect(preFocus.contrast).toBeGreaterThanOrEqual(3);
  expect(preFocus.wrapOverflow !== "hidden" || preFocus.outlineOffset < 0).toBe(true);
});

test("PR #34 review: ticking a check causes zero layout shift and updates code scroll indicators", async ({
  page,
}) => {
  for (const vp of [
    { width: 1100, height: 900 },
    { width: 768, height: 900 },
  ]) {
    await page.setViewportSize(vp);
    await page.goto("/en/audit/");
    await page.evaluate(() => document.fonts.ready);

    const before = await page.evaluate(() => {
      const title = document.querySelector("#check-A4 .check-title")!.getBoundingClientRect();
      const wrap = document.querySelector("#check-A4 .code-wrap")!.getBoundingClientRect();
      return { titleLeft: title.left, wrapWidth: wrap.width };
    });

    await page.locator('#check-A4 .status-btn[data-choice="pass"]').click();
    await page.waitForTimeout(50);

    const after = await page.evaluate(() => {
      const title = document.querySelector("#check-A4 .check-title")!.getBoundingClientRect();
      const wrap = document.querySelector("#check-A4 .code-wrap")!.getBoundingClientRect();
      const mismatches = Array.from(document.querySelectorAll(".code-wrap"))
        .filter((w) => {
          const pre = w.querySelector("pre.snippet");
          if (!pre) return false;
          const expected = pre.scrollWidth > pre.clientWidth + 1 ? "true" : "false";
          return w.getAttribute("data-scrollable") !== expected;
        })
        .map((w) => w.querySelector("pre.snippet")?.id);
      return { titleLeft: title.left, wrapWidth: wrap.width, mismatches };
    });

    expect(Math.abs(after.titleLeft - before.titleLeft), `${vp.width}px title shift`).toBe(0);
    expect(Math.abs(after.wrapWidth - before.wrapWidth), `${vp.width}px code width shift`).toBe(0);
    expect(after.mismatches, `${vp.width}px scrollable mismatches`).toEqual([]);
  }
});

test("PR #34 review: /en/audit/ jump targets land tightly below the sticky jump bar without double offset", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const vp of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(vp);
    await page.goto("/en/audit/");
    await page.evaluate(() => document.fonts.ready);

    for (const targetId of ["section-a", "section-b", "section-c"]) {
      await page.locator(`.jump-tab[data-scroll-target="${targetId}"]`).click();
      await page.waitForTimeout(80);
      const gap = await page.evaluate((id) => {
        const bar = document.querySelector(".jump-bar")!.getBoundingClientRect();
        const target = document.getElementById(id)!.getBoundingClientRect();
        return target.top - bar.bottom;
      }, targetId);
      expect(gap, `${vp.width}px ${targetId} min gap`).toBeGreaterThanOrEqual(0);
      expect(gap, `${vp.width}px ${targetId} max gap`).toBeLessThanOrEqual(48);
    }
  }
});

test("PR #34 review: all 45 answer buttons have unique accessible names including check ID and title", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en/audit/");
  await page.evaluate(() => document.fonts.ready);

  const a11y = await page.evaluate(() => {
    const groups = Array.from(document.querySelectorAll(".status-group")).map((g) => ({
      label: g.getAttribute("aria-label") ?? "",
      cardId: g.closest(".check-card")?.id.replace("check-", "") ?? "",
      title: g.closest(".check-card")?.querySelector(".check-title")?.textContent?.trim() ?? "",
    }));
    const btns = Array.from(document.querySelectorAll(".status-btn")).map((b) => ({
      text: b.textContent?.trim() ?? "",
      label: b.getAttribute("aria-label") ?? "",
      id: b.getAttribute("data-check") ?? "",
    }));
    return { groups, btns };
  });

  expect(a11y.groups).toHaveLength(15);
  for (const g of a11y.groups) {
    expect(g.label).toContain(`${g.cardId}:`);
    expect(g.label).toContain(g.title);
  }
  expect(a11y.btns).toHaveLength(45);
  expect(new Set(a11y.btns.map((b) => b.label)).size).toBe(45);
  for (const b of a11y.btns) {
    expect(b.label.startsWith(b.text), b.label).toBe(true);
    expect(b.label).toContain(b.id);
  }
});

test("PR #34 review: /en/rescue/ keeps single-line footer heading and original compact header on desktop", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en/rescue/");
  await page.evaluate(() => document.fonts.ready);

  const metrics = await page.evaluate(() => {
    const header = document.querySelector("header.rescue-header")!.getBoundingClientRect();
    const h2 = document.querySelector("footer.rescue-footer h2")!;
    const range = document.createRange();
    range.selectNodeContents(h2);
    return {
      headerHeight: header.height,
      footerHeadingLines: range.getClientRects().length,
    };
  });
  expect(metrics.headerHeight).toBeLessThanOrEqual(60);
  expect(metrics.footerHeadingLines).toBe(1);
});
