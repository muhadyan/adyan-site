import { describe, expect, it } from "vitest";
import { googleAdsConfig } from "../../src/lib/googleAds";

describe("googleAdsConfig", () => {
  it("is on only with a valid id and a valid label", () => {
    expect(googleAdsConfig("AW-0000000000", "Test_Label-1")).toEqual({
      id: "AW-0000000000",
      sendTo: "AW-0000000000/Test_Label-1",
    });
    expect(googleAdsConfig(" AW-0000000000 ", " abc ")).toEqual({ id: "AW-0000000000", sendTo: "AW-0000000000/abc" });
  });

  it("is off when a value is missing or has the wrong format", () => {
    const cases: [unknown, unknown][] = [
      [undefined, undefined],
      ["", ""],
      ["AW-0000000000", ""],
      ["AW-0000000000", undefined],
      ["", "abc"],
      ["G-ABC123", "abc"],
      ["AW-", "abc"],
      ["AW-123&x=1", "abc"],
      ["AW-123\nAW-1", "abc"],
      ['AW-1"></script>', "abc"],
      ["AW-123", "a/b"],
      ["AW-123", "<b>"],
    ];
    for (const [id, label] of cases) expect(googleAdsConfig(id, label), `${id} ${label}`).toBeNull();
  });
});
