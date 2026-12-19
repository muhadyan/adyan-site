import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BUSINESS } from "../../src/data/business";
import { CONTRA_URL, RESCUE_MAILTO, RESCUE_META, RESCUE_TIERS, RESCUE_WA_MESSAGE, rescueJsonLd } from "../../src/data/rescue";

type Node = Record<string, unknown>;

describe("rescue page data", () => {
  it("defines two fixed-scope USD tiers ($500 and $750)", () => {
    expect(RESCUE_TIERS.map((t) => t.price)).toEqual(["$500", "$750"]);
  });

  it("uses valid mailto and WhatsApp inquiry links without dead placeholders", () => {
    expect(RESCUE_MAILTO).toMatch(/^mailto:madyanr@gmail\.com\?subject=/);
    expect(RESCUE_WA_MESSAGE).toContain("/en/rescue/");
    if (CONTRA_URL !== null) {
      expect(CONTRA_URL).toMatch(/^https:\/\//);
    }
  });

  it("emits individual-contractor JSON-LD with USD 500-750 offers and no Admos ERP phone", () => {
    const raw = rescueJsonLd();
    expect(raw).not.toContain("<");
    expect(raw).not.toContain(BUSINESS.phone);
    expect(raw).not.toContain(BUSINESS.phoneDisplay);
    const graph = JSON.parse(raw)["@graph"] as Node[];
    const service = graph.find((n) => n["@type"] === "Service");
    expect(service?.url).toBe(`https://adyan.admos.id${RESCUE_META.path}`);
    expect(service?.offers).toMatchObject({
      "@type": "AggregateOffer",
      lowPrice: 500,
      highPrice: 750,
      priceCurrency: "USD",
      offerCount: 2,
    });
    expect(service?.offers).not.toHaveProperty("minPrice");
    expect(service?.offers).not.toHaveProperty("maxPrice");
  });

  it("does not reference adyan.jpg (XMP Google AI metadata) or the removed CV PDF in rescue templates", () => {
    const pageSrc = readFileSync(new URL("../../src/pages/en/rescue.astro", import.meta.url), "utf8");
    const ogSrc = readFileSync(new URL("../../src/pages/og/rescue.astro", import.meta.url), "utf8");
    expect(pageSrc).not.toContain("adyan.jpg");
    expect(ogSrc).not.toContain("adyan.jpg");
    expect(pageSrc).not.toContain("M_Adyan_Rohutomo_CV.pdf");
    expect(pageSrc).not.toContain(BUSINESS.phone);
  });
});
