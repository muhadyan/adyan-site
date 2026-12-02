import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Short tag links posted on Threads. Each lands on the home page with UTM tags
// so the tracker can tell which Threads source sent the visit.
const rules = readFileSync(new URL("../../public/_redirects", import.meta.url), "utf8")
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#"))
  .map((line) => line.split(/\s+/));

const TAGS = [
  { path: "/p", medium: "pitch" },
  { path: "/b", medium: "bio" },
];

describe("_redirects", () => {
  for (const tag of TAGS) {
    // "/p." covers a link that swallows the full stop after it.
    for (const from of [tag.path, `${tag.path}.`]) {
      it(`sends ${from} home with utm_medium=${tag.medium}`, () => {
        expect(rules).toContainEqual([from, `/?utm_source=threads&utm_medium=${tag.medium}`, "302"]);
      });
    }
  }

  // Short links said out loud in the "AI untuk Kerja" class. 302, so the
  // targets can change for the next class without browsers caching the old one.
  const KELAS_LINKS = [
    { from: "/feedback", to: "https://forms.gle/3GtAJ9uj8XPxmCwW6" },
    { from: "/alumni", to: "https://chat.whatsapp.com/G9rdl7Rq4BdDkDVOpook9y" },
  ];
  for (const link of KELAS_LINKS) {
    // The "/" row catches a link typed with a slash at the end.
    for (const from of [link.from, `${link.from}/`]) {
      it(`sends ${from} to ${link.to} with a 302`, () => {
        expect(rules).toContainEqual([from, link.to, "302"]);
      });
    }

    it(`keeps ${link.from} free of any page or Pages Function`, () => {
      const name = link.from.slice(1);
      for (const file of [`src/pages/${name}.astro`, `src/pages/${name}/index.astro`, `functions/${name}.ts`, `functions/${name}`]) {
        expect(existsSync(new URL(`../../${file}`, import.meta.url)), file).toBe(false);
      }
    });
  }

  // Pitch codes are handled by Pages Functions; a _redirects rule would shadow them.
  it("leaves /p/<code> and /<lane>/<code> to the Pages Functions", () => {
    expect(rules.filter(([from]) => from!.includes(":code"))).toEqual([]);
    for (const path of ["p", "website", "kasir", "pembukuan"]) {
      expect(existsSync(new URL(`../../functions/${path}/[code].ts`, import.meta.url)), path).toBe(true);
    }
  });
});
