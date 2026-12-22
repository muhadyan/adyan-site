import { describe, expect, it } from "vitest";
import { appendPitchCodeToWa, pitchCodeFrom, rememberPitchCode, tagClicks } from "../../src/lib/pitchCode";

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

describe("pitchCodeFrom", () => {
  it("reads the code of a pitch link", () => {
    expect(pitchCodeFrom("?utm_source=threads&utm_medium=pitch&utm_content=k7x2ab")).toBe("k7x2ab");
  });

  it("drops a swallowed full stop and lowercases", () => {
    expect(pitchCodeFrom("?utm_medium=pitch&utm_content=K7X2AB.")).toBe("k7x2ab");
  });

  it("ignores other sources and junk", () => {
    expect(pitchCodeFrom("?utm_medium=bio&utm_content=k7x2ab")).toBe("");
    expect(pitchCodeFrom("?utm_medium=pitch&utm_content=<script>")).toBe("");
    expect(pitchCodeFrom("")).toBe("");
  });
});

describe("rememberPitchCode", () => {
  it("keeps the landing code for later pages of the visit", () => {
    const s = memStore();
    expect(rememberPitchCode("?utm_medium=pitch&utm_content=abc234", s)).toBe("abc234");
    expect(rememberPitchCode("", s)).toBe("abc234");
  });

  it("ignores a stored value that is not a code", () => {
    const s = memStore();
    s.setItem("pitch-code", '"><img src=x>');
    expect(rememberPitchCode("", s)).toBe("");
  });

  it("works without storage", () => {
    expect(rememberPitchCode("?utm_medium=pitch&utm_content=abc234", null)).toBe("abc234");
    expect(rememberPitchCode("", null)).toBe("");
  });
});

describe("appendPitchCodeToWa", () => {
  it("appends [ref: code] while preserving existing text", () => {
    const original = "https://wa.me/6282138735653?text=" + encodeURIComponent("Halo Adyan, mau tanya kasir.");
    const updated = appendPitchCodeToWa(original, "k7x2ab");
    expect(new URL(updated).searchParams.get("text")).toBe("Halo Adyan, mau tanya kasir. [ref: k7x2ab]");
    expect(updated).toContain("%20%5Bref%3A%20k7x2ab%5D");
  });

  it("adds [ref: code] when text parameter is absent", () => {
    const updated = appendPitchCodeToWa("https://wa.me/6282138735653", "abc123");
    expect(new URL(updated).searchParams.get("text")).toBe("[ref: abc123]");
  });

  it("preserves unrelated query parameters", () => {
    const original = "https://wa.me/6282138735653?app_absent=0&text=" + encodeURIComponent("Halo Adyan");
    const updated = appendPitchCodeToWa(original, "k7x2ab");
    const parsed = new URL(updated);
    expect(parsed.searchParams.get("app_absent")).toBe("0");
    expect(parsed.searchParams.get("text")).toBe("Halo Adyan [ref: k7x2ab]");
  });

  it("is idempotent and never double-appends an existing ref tag", () => {
    const original = "https://wa.me/6282138735653?text=" + encodeURIComponent("Halo Adyan");
    const once = appendPitchCodeToWa(original, "k7x2ab");
    const twice = appendPitchCodeToWa(once, "k7x2ab");
    const other = appendPitchCodeToWa(once, "z9y8x7");
    expect(twice).toBe(once);
    expect(other).toBe(once);
  });

  it("recognizes hyphenated ref tags like [ref: audit-excel] and avoids double-tagging", () => {
    const original =
      "https://wa.me/6282138735653?text=" +
      encodeURIComponent("Halo Adyan, saya baru isi Checklist Migrasi Excel [ref: audit-excel]");
    expect(appendPitchCodeToWa(original, "k7x2ab")).toBe(original);
  });

  it("ignores invalid codes and non-wa.me links", () => {
    const wa = "https://wa.me/6282138735653?text=Halo";
    expect(appendPitchCodeToWa(wa, "")).toBe(wa);
    expect(appendPitchCodeToWa(wa, "BAD-CODE")).toBe(wa);
    expect(appendPitchCodeToWa(wa, "a".repeat(17))).toBe(wa);
    expect(appendPitchCodeToWa("https://example.com/?text=hi", "k7x2ab")).toBe("https://example.com/?text=hi");
  });
});

describe("tagClicks", () => {
  it("adds data-umami-event-code and appends [ref: code] to wa.me links", () => {
    const attrs: Record<string, string>[] = [{}, {}];
    const trackedEls = attrs.map((a) => ({ setAttribute: (k: string, v: string) => void (a[k] = v) }));
    const waState = { href: "https://wa.me/6282138735653?text=" + encodeURIComponent("Halo Adyan") };
    const waEl = {
      getAttribute: (k: string) => (k === "href" ? waState.href : null),
      setAttribute: (k: string, v: string) => {
        if (k === "href") waState.href = v;
      },
    };
    const root = {
      querySelectorAll: (sel: string) => (sel === "[data-umami-event]" ? trackedEls : [waEl]),
    } as unknown as ParentNode;

    tagClicks(root, "abc234");
    tagClicks(root, "abc234");

    expect(attrs).toEqual([{ "data-umami-event-code": "abc234" }, { "data-umami-event-code": "abc234" }]);
    expect(new URL(waState.href).searchParams.get("text")).toBe("Halo Adyan [ref: abc234]");
  });

  it("does nothing without a valid code", () => {
    let called = false;
    const root = { querySelectorAll: () => ((called = true), []) } as unknown as ParentNode;
    tagClicks(root, "");
    tagClicks(root, "invalid_code!");
    expect(called).toBe(false);
  });
});
