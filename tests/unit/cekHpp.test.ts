import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SITE } from "../../src/config";
import { BUSINESS } from "../../src/data/business";
import { ACCOUNTING_URL } from "../../src/data/quickstart";
import {
  CEK_HPP_META,
  CEK_HPP_PEMBUKUAN_PATH,
  CEK_HPP_WA_DEFAULT_MESSAGE,
  CEK_HPP_WA_REF,
  MAX_IDR_INPUT,
  MIGRATION_CHECKS,
  buildCekHppWaMessage,
  buildHppSummary,
  buildMigrationSummary,
  cekHppJsonLd,
  computeHpp,
  computeMigration,
  formatMargin,
  formatRp,
  formatRupiahInput,
  parsePercentInput,
  parseRupiahInput,
} from "../../src/data/cekHpp";
import { appendPitchCodeToWa } from "../../src/lib/pitchCode";

const BANNED_PATTERNS = [
  /\u2014/,
  /\bkanal\b/i,
  /search[\s-]?array/i,
  /sera creative studio/i,
  /search-array\.com/i,
  /pt ringkas/i,
  /tokopedia/i,
  /gmv/i,
  /supabase/i,
  /edge functions?/i,
  /vp business support/i,
  /web developer/i,
  /admos sales/i,
  /pesanan online/i,
];

describe("parseRupiahInput", () => {
  it("parses plain, dotted, comma-grouped, space-grouped, and Rp-prefixed amounts", () => {
    for (const raw of ["1000000", "1.000.000", "1,000,000", "1 000 000", "Rp 1.000.000", "Rp. 1.000.000", "rp1000000"]) {
      expect(parseRupiahInput(raw), raw).toEqual({ ok: true, value: 1_000_000, empty: false });
    }
    expect(parseRupiahInput("65.000")).toEqual({ ok: true, value: 65_000, empty: false });
    expect(parseRupiahInput("65.000,50")).toEqual({ ok: true, value: 65_000.5, empty: false });
    expect(parseRupiahInput("65000,5")).toEqual({ ok: true, value: 65_000.5, empty: false });
    expect(parseRupiahInput("65000.50")).toEqual({ ok: true, value: 65_000.5, empty: false });
    expect(parseRupiahInput("0")).toEqual({ ok: true, value: 0, empty: false });
    expect(parseRupiahInput("")).toEqual({ ok: true, value: 0, empty: true });
    expect(parseRupiahInput("   ")).toEqual({ ok: true, value: 0, empty: true });
    expect(parseRupiahInput(formatRupiahInput(1_000_000))).toEqual({ ok: true, value: 1_000_000, empty: false });
  });

  it("rejects letters, negative numbers, malformed separators, and amounts above MAX_IDR_INPUT", () => {
    for (const bad of ["abc", "65rb", "Rp", ".", "1..000", "1000,", "-50000", "-Rp 50.000", "Rp -50.000"]) {
      const parsed = parseRupiahInput(bad);
      expect(parsed.ok, bad).toBe(false);
    }
    expect(parseRupiahInput("1e308").ok).toBe(false);
    expect(parseRupiahInput(String(MAX_IDR_INPUT)).ok).toBe(true);
    expect(parseRupiahInput("1.000.000.000.000.001").ok).toBe(false);
    expect(parseRupiahInput(Number.POSITIVE_INFINITY).ok).toBe(false);
    expect(parseRupiahInput(-1).ok).toBe(false);
  });
});

describe("parsePercentInput", () => {
  it("accepts comma and dot decimals plus optional trailing %", () => {
    expect(parsePercentInput("")).toEqual({ ok: true, value: 0, empty: true });
    expect(parsePercentInput("0")).toEqual({ ok: true, value: 0, empty: false });
    expect(parsePercentInput("0,70")).toEqual({ ok: true, value: 0.7, empty: false });
    expect(parsePercentInput("0.70")).toEqual({ ok: true, value: 0.7, empty: false });
    expect(parsePercentInput("0,70%")).toEqual({ ok: true, value: 0.7, empty: false });
    expect(parsePercentInput("12,5")).toEqual({ ok: true, value: 12.5, empty: false });
    expect(parsePercentInput("12.5 %")).toEqual({ ok: true, value: 12.5, empty: false });
  });

  it("rejects letters, negatives, malformed decimals, and values above 100%", () => {
    for (const bad of ["abc", "%", "-5", "1,2,3", "101", "1e308", "10."]) {
      const parsed = parsePercentInput(bad);
      expect(parsed.ok, bad).toBe(false);
    }
  });
});

describe("cek-hpp calculator formulas and formatting", () => {
  it("formats negative Rupiah as -Rp and percentages with Indonesian decimal comma", () => {
    expect(formatRp(-9000)).toBe("-Rp 9.000");
    expect(formatRp(-0.2)).toBe("Rp 0");
    expect(formatRp(72000)).toBe("Rp 72.000");
    expect(formatMargin(34.096)).toBe("34,1%");
    expect(formatMargin(-11.111)).toBe("-11,1%");
    expect(formatMargin(-0.01)).toBe("0,0%");
    expect(formatRupiahInput(65000)).toBe("65.000");
    expect(formatRupiahInput(65000.5)).toBe("65.000,5");
  });

  it("matches hand-worked example 1 from review (normal profitable case)", () => {
    const res = computeHpp({
      costProduct: 40_000,
      costPack: 5_000,
      costInbound: 5_000,
      sellPrice: 100_000,
      feePct: 12,
      promoPct: 10,
      fixedMonthly: 8_000_000,
      targetMargin: 35,
    });
    expect(res.hpp).toBe(50_000);
    expect(res.netRev).toBeCloseTo(79_200, 6);
    expect(res.profit).toBeCloseTo(29_200, 6);
    expect(formatMargin(res.marginPct)).toBe("36,9%");
    expect(formatRp(res.recPrice)).toBe("Rp 97.125");
    expect(res.bepUnits).toBe(274);
    expect(res.bepOmzet).toBe(27_400_000);
    expect(res.tone).toBe("ok");
    const summary = buildHppSummary(res);
    expect(summary).toContain("(36,9%)");
    expect(summary).toContain("diskon 10,0%, fee channel 12,0%");
    expect(summary).toContain("274 unit / Rp 27.400.000");
  });

  it("matches hand-worked example 2 from review (zero sales price)", () => {
    const res = computeHpp({
      costProduct: 65_000,
      costPack: 4_000,
      costInbound: 3_000,
      sellPrice: 0,
      feePct: 8,
      promoPct: 5,
      fixedMonthly: 6_000_000,
      targetMargin: 30,
    });
    expect(res.hpp).toBe(72_000);
    expect(res.netRev).toBe(0);
    expect(formatRp(res.profit)).toBe("-Rp 72.000");
    expect(formatMargin(res.marginPct)).toBe("0,0%");
    expect(formatRp(res.recPrice)).toBe("Rp 117.686");
    expect(res.bepStatus).toBe("loss");
    expect(res.tone).toBe("risk");
  });

  it("matches hand-worked example 3 from review (price below cost)", () => {
    const res = computeHpp({
      costProduct: 70_000,
      costPack: 5_000,
      costInbound: 5_000,
      sellPrice: 75_000,
      feePct: 5,
      promoPct: 0,
      fixedMonthly: 4_500_000,
      targetMargin: 25,
    });
    expect(res.hpp).toBe(80_000);
    expect(res.netRev).toBeCloseTo(71_250, 6);
    expect(formatRp(res.profit)).toBe("-Rp 8.750");
    expect(formatMargin(res.marginPct)).toBe("-12,3%");
    expect(formatRp(res.recPrice)).toBe("Rp 112.281");
    expect(res.bepStatus).toBe("loss");
    expect(res.tone).toBe("risk");
  });

  it("matches hand-worked example 4 from review (billions)", () => {
    const res = computeHpp({
      costProduct: 1_500_000_000,
      costPack: 25_000_000,
      costInbound: 75_000_000,
      sellPrice: 2_500_000_000,
      feePct: 5,
      promoPct: 2,
      fixedMonthly: 10_000_000_000,
      targetMargin: 30,
    });
    expect(res.hpp).toBe(1_600_000_000);
    expect(res.netRev).toBeCloseTo(2_327_500_000, 3);
    expect(res.profit).toBeCloseTo(727_500_000, 3);
    expect(formatMargin(res.marginPct)).toBe("31,3%");
    expect(formatRp(res.recPrice)).toBe("Rp 2.455.117.385");
    expect(res.bepUnits).toBe(14);
    expect(res.bepOmzet).toBe(35_000_000_000);
    expect(res.tone).toBe("ok");
  });

  it("reports break-even (impas) when profit per unit is exactly 0", () => {
    const res = computeHpp({
      costProduct: 72_000,
      costPack: 0,
      costInbound: 0,
      sellPrice: 72_000,
      feePct: 0,
      promoPct: 0,
      fixedMonthly: 6_000_000,
      targetMargin: 30,
    });
    expect(res.profit).toBe(0);
    expect(res.bepStatus).toBe("breakeven");
    expect(res.tone).toBe("warn");
    expect(res.advice).toContain("Impas");
    expect(res.advice).not.toContain("masih rugi Rp 0");
    expect(buildHppSummary(res)).toContain("Impas per unit");
  });

  it("flags 1e308 overflow instead of resetting HPP to 0 or reporting 100% healthy", () => {
    const res = computeHpp({
      costProduct: 1e308,
      costPack: 1e308,
      costInbound: 0,
      sellPrice: 1e308,
      feePct: 0,
      promoPct: 0,
      fixedMonthly: 1e308,
      targetMargin: 30,
    });
    expect(res.overflow).toBe(true);
    expect(res.bepStatus).toBe("overflow");
    expect(res.tone).toBe("risk");
    expect(res.advice).toContain("melebihi batas hitung aman");
    expect(res.advice).not.toContain("Sehat");
    const summary = buildHppSummary(res);
    expect(summary).toContain("melebihi batas hitung aman");
    expect(summary).not.toContain("rugi per unit");
    expect(summary).not.toMatch(/NaN|Infinity/);
  });
});

describe("cek-hpp migration checklist and WhatsApp handoff", () => {
  it("has 12 checks and triages across risk (<42), warn (42-74), and ok (>=75)", () => {
    expect(MIGRATION_CHECKS).toHaveLength(12);

    const zero = computeMigration(Array(12).fill(false));
    expect(zero.score).toBe(0);
    expect(zero.tone).toBe("risk");
    expect(buildMigrationSummary(zero)).toContain("...dan 6 poin lainnya.");

    const five = computeMigration(MIGRATION_CHECKS.map((_, i) => i < 5));
    expect(five.score).toBe(42);
    expect(five.tone).toBe("warn");

    const nine = computeMigration(MIGRATION_CHECKS.map((_, i) => i < 9));
    expect(nine.score).toBe(75);
    expect(nine.tone).toBe("ok");

    const all = computeMigration(Array(12).fill(true));
    expect(all.score).toBe(100);
    expect(all.tone).toBe("ok");
    expect(buildMigrationSummary(all)).toContain("Semua 12 poin sudah siap.");
  });

  it("keeps [ref: audit-excel] and avoids double ref tags with pitchCode", () => {
    expect(CEK_HPP_WA_DEFAULT_MESSAGE).toContain(CEK_HPP_WA_REF);
    const msg = buildCekHppWaMessage("Skor: 50/100 (6/12 poin siap)");
    const url = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(msg)}`;
    expect(appendPitchCodeToWa(url, "abc123")).toBe(url);
    expect(decodeURIComponent(url).match(/\[ref:/g)).toHaveLength(1);
  });
});

describe("cek-hpp page template, CUAN events, and guardrails", () => {
  const pageSrc = readFileSync(new URL("../../src/pages/cek-hpp.astro", import.meta.url), "utf8");
  const dataSrc = readFileSync(new URL("../../src/data/cekHpp.ts", import.meta.url), "utf8");
  const ogSrc = readFileSync(new URL("../../src/pages/og/cek-hpp.astro", import.meta.url), "utf8");
  const doorsSrc = readFileSync(new URL("../../src/components/PembukuanDoors.astro", import.meta.url), "utf8");
  const quickSrc = readFileSync(new URL("../../src/components/QuickStart.astro", import.meta.url), "utf8");

  it("configures canonical, OG image, JSON-LD, Umami, and waLink without hardcoded WA number", () => {
    expect(CEK_HPP_META.path).toBe("/cek-hpp/");
    expect(CEK_HPP_META.ogImage).toBe(`${SITE.url}/og-cek-hpp.png`);
    expect(CEK_HPP_PEMBUKUAN_PATH).toBe("/pembukuan/");

    const rawJsonLd = cekHppJsonLd();
    expect(rawJsonLd).not.toContain("<");
    expect(rawJsonLd).not.toContain(BUSINESS.phone);
    const graph = JSON.parse(rawJsonLd)["@graph"] as Array<Record<string, unknown>>;
    expect(graph.find((n) => n["@type"] === "WebApplication")?.url).toBe("https://adyan.admos.id/cek-hpp/");

    expect(pageSrc).toContain("src={SITE.umamiSrc}");
    expect(pageSrc).toContain("data-website-id={SITE.umamiId}");
    expect(pageSrc).toContain('data-domains="adyan.admos.id"');
    expect(pageSrc).toContain("waLink(");
    expect(pageSrc).not.toContain(SITE.whatsapp);
    expect(dataSrc).not.toContain(SITE.whatsapp);
    expect(pageSrc).toContain('data-umami-event="hpp-copy-summary"');
    expect(pageSrc).not.toContain("cek-hpp-copy-summary");
    expect(pageSrc).toContain('data-umami-event="accounting-trial-click"');
    expect(pageSrc).toContain('data-umami-event-spot="cek-hpp"');
    expect(pageSrc).toContain(ACCOUNTING_URL === "https://accounting.admos.id" ? "ACCOUNTING_URL" : "");
    expect(pageSrc).toContain('data-umami-event="wa-click"');
    expect(pageSrc).toContain('data-umami-event-lane="cek-hpp"');
    expect(pageSrc).toContain('data-umami-event="lane-open"');
    expect(pageSrc).toContain('data-umami-event-lane="pembukuan"');
  });

  it("uses text inputs with Indonesian formatting and inline aria-invalid errors", () => {
    expect(pageSrc).not.toContain('type="number"');
    expect(pageSrc).toContain('inputmode="numeric"');
    expect(pageSrc).toContain('inputmode="decimal"');
    expect(pageSrc).toContain('aria-invalid="false"');
    expect(pageSrc).toContain("aria-describedby=");
    expect(pageSrc).toContain('value="65.000"');
    expect(pageSrc).toContain('value="125.000"');
    expect(pageSrc).toContain('value="6.000.000"');
  });

  it("links /cek-hpp/ cleanly from /pembukuan/ and / using kamu register", () => {
    expect(doorsSrc).toContain('href="/cek-hpp/"');
    expect(doorsSrc).toContain('data-umami-event="cek-hpp-open"');
    expect(doorsSrc).toContain('data-umami-event-spot="pembukuan"');
    expect(doorsSrc).toContain("Excel usahamu");
    expect(doorsSrc).toContain('data-umami-event="accounting-trial-click"');
    expect(quickSrc).toContain('href="/cek-hpp/"');
    expect(quickSrc).toContain('data-umami-event="cek-hpp-open"');
    expect(quickSrc).toContain("Excel usahamu");
  });

  it("passes all copy, privacy, and no-network guardrails", () => {
    const combined = [pageSrc, dataSrc, ogSrc].join("\n");
    for (const pat of BANNED_PATTERNS) {
      expect(combined, String(pat)).not.toMatch(pat);
    }
    expect(combined).not.toMatch(/\botomatis\b/i);
    expect(pageSrc).not.toMatch(/<img\b/i);
    expect(ogSrc).not.toMatch(/<img\b/i);
    expect(pageSrc).not.toMatch(/\bfetch\s*\(/);
    expect(pageSrc).not.toMatch(/XMLHttpRequest/);
    expect(pageSrc).not.toMatch(/<form\b/i);
    expect(pageSrc).not.toContain(BUSINESS.phone);
    expect(dataSrc).not.toContain(BUSINESS.phone);
    expect(pageSrc).not.toMatch(/\banda\b/i);
    expect(dataSrc).not.toMatch(/\banda\b/i);
    expect(ogSrc).not.toMatch(/\banda\b/i);
  });
});
