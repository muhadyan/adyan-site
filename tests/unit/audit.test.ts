import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SITE } from "../../src/config";
import { BUSINESS } from "../../src/data/business";
import {
  AUDIT_CONTRA_URL,
  AUDIT_META,
  AUDIT_RESCUE_PATH,
  AUDIT_WA_DEFAULT_MESSAGE,
  AUDIT_WA_FOOTER_MESSAGE,
  auditJsonLd,
} from "../../src/data/audit";
import { CONTRA_URL } from "../../src/data/rescue";

const BANNED_PATTERNS = [
  /\u2014/,
  /search[\s-]?array/i,
  /sera creative studio/i,
  /search-array\.com/i,
  /46k users/i,
  /gmv\s*\+11%/i,
  /gmv per visitor/i,
  /promo page to order/i,
  /p95 under 90/i,
  /-99% server errors/i,
  /supabase/i,
  /edge functions?/i,
  /tokopedia/i,
  /0%\s*fee/i,
  /0%\s*client/i,
  /vp business support/i,
  /web developer/i,
  /\b4\+?\s*years?\b/i,
];

describe("audit page data and template", () => {
  it("points canonical, OG image, Contra, and rescue link at the live routes", () => {
    expect(AUDIT_META.path).toBe("/en/audit/");
    expect(AUDIT_META.ogImage).toBe(`${SITE.url}/og-audit.png`);
    expect(AUDIT_CONTRA_URL).toBe(CONTRA_URL);
    expect(AUDIT_RESCUE_PATH).toBe("/en/rescue/");
    expect(AUDIT_WA_DEFAULT_MESSAGE.length).toBeGreaterThan(20);
    expect(AUDIT_WA_FOOTER_MESSAGE.length).toBeGreaterThan(20);
  });

  it("emits WebApplication JSON-LD without Admos ERP phone or unescaped script tags", () => {
    const raw = auditJsonLd();
    expect(raw).not.toContain("<");
    expect(raw).not.toContain(BUSINESS.phone);
    expect(raw).not.toContain(BUSINESS.phoneDisplay);
    const graph = JSON.parse(raw)["@graph"] as Array<Record<string, unknown>>;
    const app = graph.find((n) => n["@type"] === "WebApplication");
    expect(app?.url).toBe("https://adyan.admos.id/en/audit/");
    expect(app?.offers).toMatchObject({ "@type": "Offer", price: 0, priceCurrency: "USD" });
  });

  it("wires Umami tracker and every required CTA event attribute on /en/audit/", () => {
    const pageSrc = readFileSync(new URL("../../src/pages/en/audit.astro", import.meta.url), "utf8");
    expect(pageSrc).toContain("src={SITE.umamiSrc}");
    expect(pageSrc).toContain("data-website-id={SITE.umamiId}");
    expect(pageSrc).toContain('data-domains="adyan.admos.id"');
    expect(pageSrc).toContain('data-umami-event="audit-copy-summary"');
    expect(pageSrc).toContain('data-umami-event="contra-click" data-umami-event-lane="audit"');
    expect(pageSrc).toContain('data-umami-event="wa-click" data-umami-event-lane="audit"');
    expect(pageSrc).toContain('data-umami-event="rescue-open" data-umami-event-spot="audit"');
    expect(pageSrc).toContain(SITE.whatsapp);
  });

  it("contains zero em dashes, banned terms, or image tags of people/animals", () => {
    const pageSrc = readFileSync(new URL("../../src/pages/en/audit.astro", import.meta.url), "utf8");
    const ogSrc = readFileSync(new URL("../../src/pages/og/audit.astro", import.meta.url), "utf8");
    const combined = [
      AUDIT_META.title,
      AUDIT_META.description,
      AUDIT_WA_DEFAULT_MESSAGE,
      AUDIT_WA_FOOTER_MESSAGE,
      pageSrc,
      ogSrc,
    ].join("\n");

    for (const pat of BANNED_PATTERNS) {
      expect(combined, String(pat)).not.toMatch(pat);
    }
    expect(pageSrc).not.toMatch(/<img\b/i);
    expect(ogSrc).not.toMatch(/<img\b/i);
    expect(pageSrc).not.toContain("adyan.jpg");
    expect(ogSrc).not.toContain("adyan.jpg");
    expect(pageSrc).not.toContain("M_Adyan_Rohutomo_CV.pdf");
    expect(pageSrc).not.toContain(BUSINESS.phone);
  });

  it("links /en/audit/ subtly from /en/rescue/ with Umami tracking", () => {
    const rescueSrc = readFileSync(new URL("../../src/pages/en/rescue.astro", import.meta.url), "utf8");
    expect(rescueSrc).toContain('href="/en/audit/"');
    expect(rescueSrc).toContain('data-umami-event="audit-open"');
    expect(rescueSrc).toContain('data-umami-event-spot="en-rescue"');
  });

  it("reuses shared global CSS, EnHeader, and EnFooter without foreign tokens, gradients, or pills", () => {
    const pageSrc = readFileSync(new URL("../../src/pages/en/audit.astro", import.meta.url), "utf8");
    const rescueSrc = readFileSync(new URL("../../src/pages/en/rescue.astro", import.meta.url), "utf8");
    expect(pageSrc).toContain('import "../../styles/global.css"');
    expect(pageSrc).toContain("EnHeader");
    expect(pageSrc).toContain("EnFooter");
    expect(rescueSrc).toContain("EnHeader");
    expect(rescueSrc).toContain("EnFooter");
    expect(pageSrc).toContain('content="#f2f4ef"');
    expect(pageSrc).toContain('var STORAGE_KEY = "admos_prod_readiness_audit_v1";');
    expect(pageSrc).not.toMatch(/gradient\s*\(/i);
    expect(pageSrc).not.toContain("#0f766e");
    expect(pageSrc).not.toMatch(/border-radius:\s*999px/i);
    expect(pageSrc).not.toContain("--font-sans:");
    expect(pageSrc).not.toContain("--font-mono:");
    expect(pageSrc).not.toContain("box-shadow:");
    expect(pageSrc).toContain("$500");
    expect(pageSrc).toContain("$750");
    expect(pageSrc).toContain("$550 on Upwork");
    expect(pageSrc).toContain("30-day");
    expect(pageSrc).toContain("20:00-22:00 WIB (8-10 AM ET in winter, 9-11 AM ET in summer)");
    for (const hex of ["#e7ebe4", "#fffefa", "#b3261e", "#1f5e4b", "#fbeae9", "#784e00", "#8a5a00", "#f7f0dd"]) {
      expect(pageSrc.toLowerCase(), `copied hex ${hex}`).not.toContain(hex);
    }
    expect(pageSrc).not.toContain("scroll-margin-top");
    const enHeaderSrc = readFileSync(new URL("../../src/components/EnHeader.astro", import.meta.url), "utf8");
    expect(enHeaderSrc).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*transition:\s*none/);
  });
});
