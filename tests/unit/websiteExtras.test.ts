import { describe, expect, it } from "vitest";
import { id } from "../../src/content/id";
import { WEBSITE_AREA_NOTE, WEBSITE_REPAIR } from "../../src/data/websiteRepair";

const website = id.lanes.items.find((l) => l.slug === "website")!;

describe("/website/ ads copy", () => {
  it("names the ad cities in the hero and in the service note", () => {
    for (const text of [website.hero.lede, WEBSITE_AREA_NOTE]) {
      for (const city of ["Jogja", "Sleman", "Solo", "Semarang", "Indonesia"]) expect(text).toContain(city);
    }
  });

  it("offers repair and redesign at the approved prices", () => {
    const [repair, redesign] = WEBSITE_REPAIR.offers;
    expect([repair.from, repair.to]).toEqual([750_000, 1_500_000]);
    expect(repair.lines.at(-1)).toBe("Garansi bug 90 hari untuk bagian yang diperbaiki");
    expect(redesign.from).toBe(2_500_000);
    expect(redesign.lines.join(" ")).toMatch(/Garansi bug 90 hari.*Penawaran tertulis sebelum DP/);
  });

  it("keeps the approved WhatsApp message", () => {
    expect(WEBSITE_REPAIR.wa).toBe(
      "Halo Adyan, website usahaku lagi lambat atau error. Mau tanya opsi perbaikan di adyan.admos.id/website/.",
    );
  });
});
