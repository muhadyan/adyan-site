import { describe, expect, it } from "vitest";
import { OFFERS, RENEWAL, rupiah } from "../../src/data/offers";

describe("OFFERS", () => {
  // Middle-market "mulai dari" prices, decided 2026-10-29. Maps services must say the same.
  it("keeps the agreed starting prices", () => {
    expect(OFFERS.website.from).toBe(2_500_000);
    expect(OFFERS.kasir.from).toBe(5_000_000);
    expect(OFFERS.pembukuan.from).toBe(10_000_000);
    expect(OFFERS.erp.from).toBe(25_000_000);
    expect(RENEWAL.website).toBe(750_000);
  });
});

describe("rupiah", () => {
  it("formats Indonesian prices uniformly as 'Rp 2.500.000'", () => {
    expect(rupiah(2_500_000, "id")).toBe("Rp 2.500.000");
    expect(rupiah(5_000_000, "id")).toBe("Rp 5.000.000");
    expect(rupiah(10_000_000, "id")).toBe("Rp 10.000.000");
    expect(rupiah(25_000_000, "id")).toBe("Rp 25.000.000");
    expect(rupiah(1_250_000, "id")).toBe("Rp 1.250.000");
    expect(rupiah(750_000, "id")).toBe("Rp 750.000");
    expect(rupiah(99_000, "id")).toBe("Rp 99.000");
    expect(rupiah(100, "id")).toBe("Rp 100");
    expect(rupiah(-9_000, "id")).toBe("-Rp 9.000");
  });

  it("writes millions the English way", () => {
    expect(rupiah(2_500_000, "en")).toBe("Rp2.5 million");
    expect(rupiah(25_000_000, "en")).toBe("Rp25 million");
    expect(rupiah(750_000, "en")).toBe("Rp750k");
  });

  it("keeps Indonesian prices exact even when short is passed", () => {
    expect(rupiah(2_500_000, "id", true)).toBe("Rp 2.500.000");
    expect(rupiah(10_000_000, "en", true)).toBe("Rp10M");
  });
});
