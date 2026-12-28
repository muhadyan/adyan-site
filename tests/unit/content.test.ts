import { describe, expect, it } from "vitest";
import { id } from "../../src/content/id";
import { en } from "../../src/content/en";
import { WORK } from "../../src/data/work";
import { OFFERS, RENEWAL, rupiah } from "../../src/data/offers";
import { KASIR_HERO, LARIS_PRICING } from "../../src/data/kasirHero";
import { ACCOUNTING_PRICING, QUICK_START } from "../../src/data/quickstart";
import { WEBSITE_AREA_NOTE, WEBSITE_REPAIR } from "../../src/data/websiteRepair";
import { RESCUE_FAQ, RESCUE_META, RESCUE_STEPS, RESCUE_TIERS, RESCUE_TRACK_RECORD } from "../../src/data/rescue";

/** Collects "path:type" pairs so two copy trees can be compared by shape. */
function shape(value: unknown, path = ""): string[] {
  if (Array.isArray(value)) {
    return [`${path}:array(${value.length})`, ...value.flatMap((v, i) => shape(v, `${path}[${i}]`))];
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => shape(v, path ? `${path}.${k}` : k));
  }
  return [`${path}:${typeof value}`];
}

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

describe("copy", () => {
  it("has the same structure in Indonesian and English", () => {
    expect(shape(en)).toEqual(shape(id));
  });

  it("has no empty strings", () => {
    for (const copy of [id, en]) {
      expect(strings(copy).filter((s) => s.trim() === "")).toEqual([]);
    }
  });

  it("keeps the same project and client order in both languages", () => {
    expect(en.products.items.map((p) => p.slug)).toEqual(id.products.items.map((p) => p.slug));
    expect(en.clients.featured.map((c) => c.slug)).toEqual(id.clients.featured.map((c) => c.slug));
  });

  // "In my fifth year" since Mar 2022; old counts ("4 tahun", "11 sistem", "99,9%") are gone.
  it("uses the current experience wording and no stale counts", () => {
    for (const copy of [id, en]) {
      const text = strings(copy).join("\n");
      expect(text).not.toMatch(/\b4\+? (tahun|years?)\b|11 (sistem|systems|klien|clients)|99[,.]9/);
    }
    expect(strings(id).join("\n")).toMatch(/tahun ke-5/);
    expect(strings(en).join("\n")).toMatch(/fifth year/);
  });

  // Buyers don't care about backend vs frontend. Official job titles in the
  // client list may still say "Backend"; the self-description must not.
  it("introduces Adyan as a software engineer, not a backend engineer", () => {
    for (const copy of [id, en]) {
      const { clients: _officialTitles, ...self } = copy;
      expect(strings(self).filter((s) => /backend/i.test(s))).toEqual([]);
      expect(copy.meta.description).toMatch(/software engineer/i);
    }
  });
});

// Laris claims follow its claim register (admos-laris-hub
// business/marketing/_context/Laris_Product_Offerings.md): shipping is not
// published, and "works offline" is only true for cash sales.
describe("laris claims", () => {
  // Same shape as the @muhadyan bot rule me-offline-cash (threads-brand rules.json):
  // a "no network" phrase with a claim word within 40 characters, either side.
  const NET = String.raw`(?:internet|sinyal|jaringan|koneksi|wi-?fi|network|signal)\w*`;
  const NO_NETWORK = new RegExp(
    String.raw`\b(?:offline|${NET}\s+(?:\w+\s+){0,2}(?:is\s+)?(?:mati|hilang|putus|lemot|down|drops?)\b|` +
      String.raw`(?:tanpa|tidak ada|nggak ada|gak ada|no|without)\s+${NET})`,
    "gi",
  );
  const CLAIM = /\b(jalan|tetap|bisa|catat|tercatat|jualan|transaksi|aman|lancar|kasir|works?|keeps?|selling|records?)\b/i;
  const OFFLINE_SHOP = /\b(toko|bisnis|usaha|shop|store)\s+offline|offline\s+(dan|atau|and|or)\s+online/i;

  /** Each 40-character window around a "no network" phrase that makes a claim. */
  function offlineClaims(text: string): string[] {
    return [...text.matchAll(NO_NETWORK)]
      .map((m) => text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 40))
      .filter((w) => CLAIM.test(w) && !OFFLINE_SHOP.test(w));
  }

  function larisProblems(copy: typeof id) {
    return copy.lanes.items.flatMap((l) => l.problems).filter((p) => /Laris/.test(p.proof));
  }

  function larisTexts(copy: typeof id): string[] {
    const item = copy.products.items.find((p) => p.slug === "admos-laris")!;
    return [...strings(item), ...larisProblems(copy).map((p) => p.fix)];
  }

  it("never publishes shipping features", () => {
    for (const copy of [id, en]) {
      expect(larisTexts(copy).filter((s) => /ongkir|alamat|kurir|shipping|address|courier/i.test(s))).toEqual([]);
    }
  });

  it("says cash whenever it claims Laris works offline", () => {
    for (const copy of [id, en]) {
      const claims = larisTexts(copy).flatMap(offlineClaims);
      expect(claims.length).toBeGreaterThan(0);
      expect(claims.filter((w) => !/tunai|cash/i.test(w))).toEqual([]);
    }
  });

  it("says QRIS needs a network next to the cash-only offline line", () => {
    for (const copy of [id, en]) {
      const summary = larisTexts(copy).find((s) => offlineClaims(s).length > 0)!;
      expect(summary).toMatch(/QRIS (tetap )?(butuh|needs) (jaringan|a connection)/);
    }
  });

  it("finds offline claims in any word order and treats a network limit as a limit", () => {
    for (const claim of [
      "Tetap jalan walau sinyal di venue hilang.",
      "Tetap jalan tanpa internet.",
      "Saat jaringan gedung mati, penjualan tetap jalan.",
      "Internet mati? Kasir tetap jalan.",
      "Works with no signal.",
      "Keeps selling when the network is down.",
    ]) {
      expect(offlineClaims(claim), claim).not.toEqual([]);
    }
    for (const limit of [
      "Layar kedua menghadap pembeli, selama ada jaringan",
      "QRIS butuh jaringan",
      "Jualan di toko offline dan online.",
    ]) {
      expect(offlineClaims(limit), limit).toEqual([]);
    }
  });

  it("does not credit Laris with invoices, returns or low-stock reminders", () => {
    for (const copy of [id, en]) {
      const fixes = larisProblems(copy).map((p) => p.fix);
      expect(fixes.length).toBeGreaterThan(0);
      expect(fixes.filter((f) => /faktur|retur|menipis|invoice|return|low-stock/i.test(f))).toEqual([]);
    }
  });

  it("states the stock limit whenever it claims Laris tracks stock", () => {
    for (const copy of [id, en]) {
      const claims = larisTexts(copy).filter((s) => /\b(stok|stock)\b/i.test(s));
      expect(claims.length).toBeGreaterThan(0);
      expect(claims.filter((s) => !/tidak pernah menghalangi penjualan|never blocks a sale/i.test(s))).toEqual([]);
    }
  });

  it("says both apps share one Admos account", () => {
    for (const copy of [id, en]) {
      expect(larisTexts(copy).some((s) => /Akun Admos|Admos account/.test(s) && /Accounting/.test(s))).toBe(true);
    }
  });
});

describe("lanes", () => {
  it("has the website, kasir and pembukuan lanes in both languages", () => {
    for (const copy of [id, en]) {
      expect(copy.lanes.items.map((l) => l.slug)).toEqual(["website", "kasir", "pembukuan"]);
    }
  });

  it("sells the right packages on each lane, ERP next to bookkeeping", () => {
    for (const copy of [id, en]) {
      const packages = Object.fromEntries(copy.lanes.items.map((l) => [l.slug, l.packages.map((p) => p.offer)]));
      expect(packages).toEqual({ website: ["website"], kasir: ["kasir"], pembukuan: ["pembukuan", "erp"] });
    }
  });

  it("gives every lane its own zero-homework WhatsApp message, with no price or ellipsis in it", () => {
    for (const copy of [id, en]) {
      const messages = [copy.wa.message, ...copy.lanes.items.map((l) => l.wa)];
      expect(new Set(messages).size).toBe(messages.length);
      expect(messages.filter((m) => /Rp|\.\.\./.test(m))).toEqual([]);
    }
  });

  it("has package lines, problems and questions on every lane", () => {
    for (const copy of [id, en]) {
      for (const lane of copy.lanes.items) {
        expect(lane.packages.every((p) => p.lines.length >= 3), lane.slug).toBe(true);
        expect(lane.problems.length, lane.slug).toBeGreaterThanOrEqual(2);
        expect(lane.faq.length, lane.slug).toBeGreaterThanOrEqual(2);
      }
    }
  });
});

describe("prices", () => {
  const allowed = (locale: "id" | "en") => {
    if (locale === "id") {
      return new Set(
        [
          ...Object.values(OFFERS).map((o) => o.from),
          ...Object.values(RENEWAL),
          ACCOUNTING_PRICING.monthly,
          ACCOUNTING_PRICING.excelMigration,
          ACCOUNTING_PRICING.selfHost,
          ACCOUNTING_PRICING.bundle,
          LARIS_PRICING.perOrder,
        ].map((n) => rupiah(n, "id")),
      );
    }
    const monthlyFormatted = "Rp99,000";
    const migrationExact = "Rp1.25 million";
    return new Set(
      [...Object.values(OFFERS).map((o) => o.from), ...Object.values(RENEWAL), ACCOUNTING_PRICING.excelMigration]
        .flatMap((n) => [rupiah(n, locale), rupiah(n, locale, true)])
        .concat([`Rp${LARIS_PRICING.perOrder}`, monthlyFormatted, migrationExact]),
    );
  };

  // A price typed by hand could drift from OFFERS, the JSON-LD and Maps.
  // SEO meta titles/descriptions stay verbatim per the hard rule, so check visible body copy here.
  it("only shows prices from OFFERS in the agreed format", () => {
    const bodyOnly = (copy: typeof id) => {
      const { meta: _m, lanes, ...rest } = copy;
      return {
        ...rest,
        lanes: { ...lanes, items: lanes.items.map(({ meta: _lm, ...laneRest }) => laneRest) },
      };
    };
    const priceRe = /Rp\s?\d+(?:[.,]\d+)*(?:\s(?:juta|ribu|million)|jt|rb|M|k)?/g;
    for (const [locale, copy] of [["id", id], ["en", en]] as const) {
      const found = strings(bodyOnly(copy)).flatMap((s) => s.match(priceRe) ?? []);
      expect(found.length).toBeGreaterThan(0);
      expect(found.filter((p) => !allowed(locale).has(p)), locale).toEqual([]);
    }
  });

  it("uses the agreed Rp X.XXX.XXX format in Indonesian quickstart and kasir data", () => {
    const idQuickStrings = strings(QUICK_START);
    const idKasirStrings = strings(KASIR_HERO.id);
    const found = [...idQuickStrings, ...idKasirStrings].flatMap(
      (s) => s.match(/Rp\s?[\d.,]+(\s(juta|ribu|million)|jt|rb|M|k)?/g) ?? [],
    );
    expect(found.length).toBeGreaterThan(0);
    for (const price of found) {
      expect(price).toMatch(/^Rp \d{1,3}(?:\.\d{3})*$/);
    }
    expect([...idQuickStrings, ...idKasirStrings].join("\n")).not.toMatch(/\/bln\b/);
  });

  it("has no middot separators in Indonesian or English body copy", () => {
    const stripTitles = (copy: typeof id) => {
      const { meta: _m, lanes, ...rest } = copy;
      const lanesBody = {
        ...lanes,
        items: lanes.items.map(({ meta: _lm, ...laneRest }) => laneRest),
      };
      return strings({ ...rest, lanes: lanesBody });
    };
    const bodyStrings = [
      ...stripTitles(id),
      ...stripTitles(en),
      ...strings(QUICK_START),
      ...strings(KASIR_HERO),
      ...strings(WEBSITE_REPAIR),
      ...strings(WEBSITE_AREA_NOTE),
      ...strings(RESCUE_TIERS),
      ...strings(RESCUE_TRACK_RECORD),
      ...strings(RESCUE_STEPS),
      ...strings(RESCUE_FAQ),
    ];
    expect(bodyStrings.filter((s) => s.includes("·"))).toEqual([]);
  });

  // Each hero line names one offer, so no product borrows a cheaper one's price.
  it("shows the website, kasir and pembukuan starting prices in the hero", () => {
    for (const [locale, copy] of [["id", id], ["en", en]] as const) {
      expect(copy.hero.lede.map((l) => l.price)).toEqual([
        rupiah(OFFERS.website.from, locale),
        rupiah(OFFERS.kasir.from, locale),
        rupiah(OFFERS.pembukuan.from, locale),
      ]);
      expect(copy.hero.lede[1]!.text).not.toMatch(/pembukuan|bookkeeping/i);
    }
  });

  it("gives each offer its own price in the home description", () => {
    const idMetaExpected = { website: "Rp2,5 juta", kasir: "Rp5 juta", pembukuan: "Rp10 juta" } as const;
    for (const [locale, copy] of [["id", id], ["en", en]] as const) {
      const sentences = copy.meta.description.split(". ");
      for (const [word, key] of [[/website/i, "website"], [/kasir|\bPOS\b/i, "kasir"], [/pembukuan|bookkeeping/i, "pembukuan"]] as const) {
        const sentence = sentences.find((s) => word.test(s) && /Rp/.test(s));
        const expected = locale === "id" ? idMetaExpected[key] : rupiah(OFFERS[key].from, locale);
        expect(sentence, `${locale} ${key}`).toContain(expected);
      }
    }
  });
});

describe("testimonial", () => {
  // Ummu Alfatih approved the text on 2026-10-29.
  it("has the approved quote, credited to Ummu Alfatih", () => {
    expect(id.showcase.testimonial.quote).toMatch(/^Dulu penjualan bazar dan stok kami catat manual/);
    for (const copy of [id, en]) {
      expect(copy.showcase.testimonial.by).toMatch(/Ummu Alfatih/);
    }
  });
});

describe("work data", () => {
  const ANONYMIZED = new Set(["trading-card-platform"]);
  const slugs = [...id.products.items.map((p) => p.slug), ...id.clients.featured.map((c) => c.slug)].filter(
    (slug) => !ANONYMIZED.has(slug),
  );

  it("keeps anonymized clients out of WORK", () => {
    for (const slug of ANONYMIZED) {
      expect(WORK[slug], slug).toBeUndefined();
    }
  });

  it("has a live https url and a screenshot for every project and public client", () => {
    for (const slug of slugs) {
      const work = WORK[slug];
      expect(work, slug).toBeDefined();
      expect(work.url, slug).toMatch(/^https:\/\//);
      expect(work.shots.length, slug).toBeGreaterThan(0);
    }
  });

  it("never names shipping features in Admos screenshot alt text", () => {
    const admos = Object.entries(WORK).filter(([slug]) => slug.startsWith("admos-"));
    const alts = admos.flatMap(([, w]) => w.shots.flatMap((s) => [s.alt.id, s.alt.en]));
    expect(alts.length).toBeGreaterThan(0);
    expect(alts.filter((a) => /ongkir|kurir|pesanan kirim|shipping|courier/i.test(a))).toEqual([]);
  });

  it("gives every screenshot alt text in both languages", () => {
    for (const slug of slugs) {
      for (const shot of WORK[slug].shots) {
        expect(shot.alt.id.trim(), slug).not.toBe("");
        expect(shot.alt.en.trim(), slug).not.toBe("");
      }
    }
  });
});

describe("privacy and copy compliance", () => {
  const BANNED = [
    /\u2014/,
    /search[\s-]?array/i,
    /sera creative studio/i,
    /46k users/i,
    /46 ribu pengguna/i,
    /gmv\s*\+11%/i,
    /gmv per (visitor|pengunjung)/i,
    /promo page to order/i,
    /halaman promo ke order/i,
    /pre-launch,\s*piloting/i,
    /pra-rilis/i,
    /p95 under 90/i,
    /-99% server errors/i,
    /jurnal otomatis/i,
    /automatic journal entries/i,
  ];

  it("contains zero em dashes, NDA leaks, or banned claims across all site copy", () => {
    const all = [id, en, KASIR_HERO, QUICK_START, WEBSITE_REPAIR, WEBSITE_AREA_NOTE, RESCUE_META, RESCUE_TIERS, RESCUE_TRACK_RECORD, RESCUE_STEPS, RESCUE_FAQ];
    const text = all.flatMap(strings).join("\n");
    for (const pattern of BANNED) {
      expect(text, String(pattern)).not.toMatch(pattern);
    }
  });

  it("clarifies Plugo storefront setup for Ummu Alfatih on home and /website/", () => {
    expect(id.showcase.body).toContain("Toko online (Plugo) aku bantu siapkan");
    expect(en.showcase.body).toContain("I helped set up their Plugo online shop");
    const idWeb = id.lanes.items.find((l) => l.slug === "website")!;
    const enWeb = en.lanes.items.find((l) => l.slug === "website")!;
    expect(idWeb.problems[0]?.proof).toContain("Plugo");
    expect(enWeb.problems[0]?.proof).toContain("Plugo");
    expect(strings(idWeb.problems).join(" ")).not.toMatch(/situs ini|situs yang sedang kamu buka/i);
    expect(strings(enWeb.problems).join(" ")).not.toMatch(/this site|site you are reading/i);
  });

  it("keeps VP Business wording and draft wording for Accounting AI", () => {
    const idText = strings(id).join("\n");
    const enText = strings(en).join("\n");
    expect(idText).not.toMatch(/VP Business Support/i);
    expect(enText).not.toMatch(/VP Business Support/i);
    expect(id.why.trustLine).toContain("VP Business");
    expect(id.why.trustLine).toContain("tahun ke-5");
    expect(en.why.trustLine).toContain("VP Business");
    expect(en.why.trustLine).toContain("fifth year");
    expect(id.lanes.items.find((l) => l.slug === "pembukuan")?.hero.lede).toContain("draf jurnal");
    expect(en.lanes.items.find((l) => l.slug === "pembukuan")?.hero.lede).toContain("journal draft");
  });

  it("states live Admos Laris fee line without merchant or order counts", () => {
    expect(en.products.items.find((p) => p.slug === "admos-laris")?.status).toBe(
      "Live. Free for the first 100 paid orders/month, then Rp100/order (QRIS 0.70% payment-provider fee always applies).",
    );
  });
});
