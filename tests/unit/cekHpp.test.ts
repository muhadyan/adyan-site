import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SITE } from "../../src/config";
import { BUSINESS } from "../../src/data/business";
import {
  CEK_HPP_META,
  CEK_HPP_PEMBUKUAN_PATH,
  CEK_HPP_WA_DEFAULT_MESSAGE,
  CEK_HPP_WA_REF,
  MIGRATION_CHECKS,
  buildCekHppWaMessage,
  buildHppSummary,
  buildMigrationSummary,
  cekHppJsonLd,
  computeHpp,
  computeMigration,
  formatMargin,
  formatRp,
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

describe("cek-hpp calculator formulas", () => {
  it("matches hand-calculated worked example 1 (default profitable product)", () => {
    // By hand:
    // HPP = 65000 + 4000 + 3000 = 72000
    // keepRatio = (1 - 0.05) * (1 - 0.08) = 0.95 * 0.92 = 0.874
    // netRev = 125000 * 0.874 = 109250
    // profit = 109250 - 72000 = 37250
    // marginPct = (37250 / 109250) * 100 = 34.0961098398...
    // recPrice = 72000 / (0.874 * (1 - 0.30)) = 72000 / 0.6118 = 117685.518143...
    // bepUnits = ceil(6000000 / 37250) = ceil(161.0738...) = 162
    // bepOmzet = 162 * 125000 = 20250000
    const res = computeHpp({
      costProduct: 65000,
      costPack: 4000,
      costInbound: 3000,
      sellPrice: 125000,
      feePct: 8,
      promoPct: 5,
      fixedMonthly: 6000000,
      targetMargin: 30,
    });

    expect(res.hpp).toBe(72000);
    expect(res.netRev).toBeCloseTo(109250, 6);
    expect(res.profit).toBeCloseTo(37250, 6);
    expect(res.marginPct).toBeCloseTo(34.09611, 4);
    expect(res.recPrice).toBeCloseTo(117685.5181, 3);
    expect(res.bepReachable).toBe(true);
    expect(res.bepUnits).toBe(162);
    expect(res.bepOmzet).toBe(20250000);
    expect(res.tone).toBe("ok");
    expect(formatRp(res.hpp)).toBe("Rp 72.000");
    expect(formatMargin(res.marginPct)).toBe("34.1%");
    expect(formatRp(res.recPrice)).toBe("Rp 117.686");
    expect(buildHppSummary(res)).toContain("162 unit / Rp 20.250.000");
  });

  it("matches hand-calculated worked example 2 (loss per unit)", () => {
    // By hand:
    // HPP = 80000 + 5000 + 5000 = 90000
    // keepRatio = (1 - 0.10) * (1 - 0.10) = 0.90 * 0.90 = 0.81
    // netRev = 100000 * 0.81 = 81000
    // profit = 81000 - 90000 = -9000
    // marginPct = (-9000 / 81000) * 100 = -11.111111...
    // recPrice = 90000 / (0.81 * (1 - 0.25)) = 90000 / 0.6075 = 148148.148148...
    // bepUnits = 0 (unprofitable per unit)
    const res = computeHpp({
      costProduct: 80000,
      costPack: 5000,
      costInbound: 5000,
      sellPrice: 100000,
      feePct: 10,
      promoPct: 10,
      fixedMonthly: 5000000,
      targetMargin: 25,
    });

    expect(res.hpp).toBe(90000);
    expect(res.netRev).toBeCloseTo(81000, 6);
    expect(res.profit).toBeCloseTo(-9000, 6);
    expect(res.marginPct).toBeCloseTo(-11.1111, 3);
    expect(res.recPrice).toBeCloseTo(148148.1481, 3);
    expect(res.bepReachable).toBe(false);
    expect(res.bepUnits).toBe(0);
    expect(res.tone).toBe("risk");
    expect(res.advice).toContain("rugi Rp 9.000");
    expect(res.advice).toContain("Rp 148.148");
  });

  it("matches hand-calculated worked example 3 (positive profit, below target margin)", () => {
    // By hand:
    // HPP = 50000 + 0 + 0 = 50000
    // keepRatio = 1 * 1 = 1
    // netRev = 62500
    // profit = 12500
    // marginPct = 20.0% (< target 30%)
    // recPrice = 50000 / 0.70 = 71428.5714...
    // bepUnits = ceil(1000000 / 12500) = 80
    const res = computeHpp({
      costProduct: 50000,
      costPack: 0,
      costInbound: 0,
      sellPrice: 62500,
      feePct: 0,
      promoPct: 0,
      fixedMonthly: 1000000,
      targetMargin: 30,
    });

    expect(res.marginPct).toBeCloseTo(20, 6);
    expect(res.recPrice).toBeCloseTo(71428.5714, 3);
    expect(res.bepUnits).toBe(80);
    expect(res.tone).toBe("warn");
  });

  it("handles zero, empty, negative, NaN, and huge inputs without NaN or Infinity", () => {
    const cases = [
      {
        costProduct: 0,
        costPack: 0,
        costInbound: 0,
        sellPrice: 0,
        feePct: 0,
        promoPct: 0,
        fixedMonthly: 0,
        targetMargin: 0,
      },
      {
        costProduct: Number.NaN,
        costPack: Number.POSITIVE_INFINITY,
        costInbound: -5000,
        sellPrice: Number.NaN,
        feePct: 999,
        promoPct: 999,
        fixedMonthly: Number.POSITIVE_INFINITY,
        targetMargin: 999,
      },
      {
        costProduct: 1e308,
        costPack: 1e308,
        costInbound: 0,
        sellPrice: 1e308,
        feePct: 0,
        promoPct: 0,
        fixedMonthly: 1e308,
        targetMargin: 30,
      },
      {
        costProduct: 1,
        costPack: 0,
        costInbound: 0,
        sellPrice: 1e200,
        feePct: 0,
        promoPct: 0,
        fixedMonthly: 1e308,
        targetMargin: 30,
      },
    ];

    for (const input of cases) {
      const res = computeHpp(input);
      const summary = buildHppSummary(res);
      for (const val of [res.hpp, res.netRev, res.profit, res.marginPct, res.recPrice, res.bepUnits, res.bepOmzet]) {
        expect(Number.isFinite(val)).toBe(true);
      }
      expect(res.advice).not.toMatch(/NaN|Infinity/);
      expect(summary).not.toMatch(/NaN|Infinity/);
    }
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

describe("cek-hpp page template and guardrails", () => {
  const pageSrc = readFileSync(new URL("../../src/pages/cek-hpp.astro", import.meta.url), "utf8");
  const dataSrc = readFileSync(new URL("../../src/data/cekHpp.ts", import.meta.url), "utf8");
  const ogSrc = readFileSync(new URL("../../src/pages/og/cek-hpp.astro", import.meta.url), "utf8");
  const doorsSrc = readFileSync(new URL("../../src/components/PembukuanDoors.astro", import.meta.url), "utf8");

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
    expect(pageSrc).toContain('data-umami-event="cek-hpp-copy-summary"');
    expect(pageSrc).toContain('data-umami-event="wa-click"');
    expect(pageSrc).toContain('data-umami-event-lane="cek-hpp"');
    expect(pageSrc).toContain('data-umami-event="lane-open"');
    expect(pageSrc).toContain('data-umami-event-lane="pembukuan"');
  });

  it("links /cek-hpp/ cleanly from /pembukuan/ without altering primary CTAs", () => {
    expect(doorsSrc).toContain('href="/cek-hpp/"');
    expect(doorsSrc).toContain('data-umami-event="cek-hpp-open"');
    expect(doorsSrc).toContain('data-umami-event-spot="pembukuan"');
    expect(doorsSrc).toContain('data-umami-event="accounting-trial-click"');
    expect(doorsSrc).toContain('href="#get-title"');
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
    expect(pageSrc).not.toContain("kamu");
    expect(dataSrc).not.toContain("kamu");
  });
});
