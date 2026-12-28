import { describe, expect, it } from "vitest";
import { ADS_KEY, adsTagFrom, rememberAdsTag, startWaRef } from "../../src/lib/waRef";

function memStore(): Storage {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
}

const WA = "https://wa.me/6282138735653?text=" + encodeURIComponent("Halo Adyan");
const textOf = (href: string) => new URL(href).searchParams.get("text");

/** A page with one tracked WhatsApp link. */
function fakePage() {
  const attrs: Record<string, string> = { href: WA };
  const el = {
    getAttribute: (k: string) => attrs[k] ?? null,
    setAttribute: (k: string, v: string) => void (attrs[k] = v),
  };
  return { attrs, root: { querySelectorAll: () => [el] } as unknown as ParentNode };
}

describe("adsTagFrom", () => {
  it("tags a gclid or a cpc visit", () => {
    expect(adsTagFrom("?gclid=Cj0KCQ")).toBe("gads");
    expect(adsTagFrom("?utm_medium=cpc")).toBe("gads");
    expect(adsTagFrom("?utm_medium=CPC&utm_campaign=Website-Jogja")).toBe("gads-website-jogja");
    expect(adsTagFrom("?gclid=x&utm_campaign=ag2_perbaikan")).toBe("gads-ag2_perbaikan");
  });

  it("ignores every other visit", () => {
    for (const s of ["", "?gclid=", "?gclid=%20", "?utm_medium=bio&utm_campaign=x", "?utm_campaign=x"]) {
      expect(adsTagFrom(s), s).toBe("");
    }
  });

  it("cleans the campaign: safe characters only, 24 at most, plain gads when nothing is left", () => {
    expect(adsTagFrom("?utm_medium=cpc&utm_campaign=" + encodeURIComponent('"><img src=x>] Jogja!'))).toBe(
      "gads-imgsrcxjogja",
    );
    expect(adsTagFrom("?utm_medium=cpc&utm_campaign=" + "a".repeat(60))).toBe("gads-" + "a".repeat(24));
    expect(adsTagFrom("?utm_medium=cpc&utm_campaign=" + encodeURIComponent("网站 !!"))).toBe("gads");
  });

  it("never carries the gclid value", () => {
    expect(adsTagFrom("?gclid=secretclick&utm_campaign=solo")).toBe("gads-solo");
  });

  it("leaves pitch links alone, even with a gclid", () => {
    expect(adsTagFrom("?utm_medium=pitch&utm_content=k7x2ab&gclid=x")).toBe("");
  });
});

describe("rememberAdsTag", () => {
  it("keeps the tag for later pages and stores only the clean tag", () => {
    const s = memStore();
    expect(rememberAdsTag("?gclid=secretclick&utm_campaign=Solo", s)).toBe("gads-solo");
    expect(s.getItem(ADS_KEY)).toBe("gads-solo");
    expect(rememberAdsTag("", s)).toBe("gads-solo");
  });

  it("ignores a stored value that is not an ads tag", () => {
    const s = memStore();
    s.setItem(ADS_KEY, 'gads"><img>');
    expect(rememberAdsTag("", s)).toBe("");
  });

  it("works without storage and when storage throws", () => {
    expect(rememberAdsTag("?gclid=x", null)).toBe("gads");
    expect(rememberAdsTag("", null)).toBe("");
    const broken = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
    expect(rememberAdsTag("?gclid=x", broken as unknown as Storage)).toBe("gads");
  });
});

describe("startWaRef", () => {
  it("tags the page links and later links for an ads visit, once each", () => {
    const { attrs, root } = fakePage();
    const s = memStore();
    const tag = startWaRef(root, "?gclid=x&utm_campaign=jogja_web", s);
    expect(textOf(attrs.href!)).toBe("Halo Adyan [ref: gads-jogja_web]");
    expect(tag(attrs.href!)).toBe(attrs.href);
    expect(textOf(tag(WA))).toBe("Halo Adyan [ref: gads-jogja_web]");
    expect(attrs["data-umami-event-code"]).toBeUndefined();
  });

  it("leaves a normal visit untouched", () => {
    const { attrs, root } = fakePage();
    expect(startWaRef(root, "", memStore())(WA)).toBe(WA);
    expect(attrs).toEqual({ href: WA });
  });

  it("lets a pitch code win, in the same URL and earlier in the visit", () => {
    for (const later of ["?utm_medium=pitch&utm_content=k7x2ab&gclid=x", "?gclid=x"]) {
      const { attrs, root } = fakePage();
      const s = memStore();
      if (later === "?gclid=x") startWaRef(fakePage().root, "?utm_medium=pitch&utm_content=k7x2ab", s);
      const tag = startWaRef(root, later, s);
      expect(textOf(attrs.href!)).toBe("Halo Adyan [ref: k7x2ab]");
      expect(attrs["data-umami-event-code"]).toBe("k7x2ab");
      expect(textOf(tag(WA))).toBe("Halo Adyan [ref: k7x2ab]");
    }
  });
});
