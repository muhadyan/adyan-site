import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KITS, KITS_HEADING, KITS_LEAD, KITS_NOTE } from "../../src/data/kits";

const read = (path: string): string => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

describe("$59 CI kits section", () => {
  it("binds each kit to its exact Polar and GitHub URLs, Next.js first", () => {
    expect(KITS.map((k) => [k.id, k.polarUrl, k.githubUrl])).toEqual([
      [
        "nextjs-pg-rls",
        "https://buy.polar.sh/polar_cl_WXrhNf1pCXVZ5xKyb8xGBwRk7QJyYmmb1PaVS42pZur",
        "https://github.com/muhadyan/nextjs-pg-rls-guard",
      ],
      [
        "go-pg-rls",
        "https://buy.polar.sh/polar_cl_20Iugd3gfirqWTXrMOzCfRO5VmJYSAclRAVQu2FQZqj",
        "https://github.com/muhadyan/pg-rls-guard",
      ],
    ]);
  });

  it("keeps the approved copy free of em dashes, consulting offers and employer names", () => {
    const copy = [KITS_HEADING, KITS_LEAD, KITS_NOTE, JSON.stringify(KITS), read("src/components/KitsDownsell.astro")].join("\n");
    expect(copy).not.toMatch(/\u2014|&mdash;/);
    expect(copy).not.toMatch(/search[\s-]?array|sera creative|tokopedia|contra\.com|\$500|\$750/i);
    expect(KITS_NOTE).toContain("no consulting hours bundled");
    expect(KITS_NOTE).toContain("not hosted Supabase Auth or Edge Functions");
  });

  it("renders the one shared component below the audit results and below the rescue sprint cards", () => {
    const audit = read("src/pages/en/audit.astro");
    const auditAt = audit.indexOf('<KitsDownsell page="en-audit"');
    expect(auditAt).toBeGreaterThan(audit.indexOf('id="copy-feedback"'));
    expect(auditAt).toBeLessThan(audit.indexOf('<section class="conversion-section"'));

    const rescue = read("src/pages/en/rescue.astro");
    const rescueAt = rescue.indexOf('<KitsDownsell page="en-rescue"');
    expect(rescueAt).toBeGreaterThan(rescue.indexOf('class="follow-on"'));
    expect(rescueAt).toBeLessThan(rescue.indexOf('aria-labelledby="proof-title"'));
  });
});
