export interface Kit {
  id: "nextjs-pg-rls" | "go-pg-rls";
  title: string;
  badge: string;
  /** Text between backticks renders as code. */
  body: string;
  polarUrl: string;
  githubUrl: string;
  githubLabel: string;
}

export const KITS_HEADING = "Self-Serve $59 CI Kits (Go + Next.js/Postgres)";

export const KITS_LEAD =
  "Prefer fixing Postgres RLS yourself before booking a sprint? Inspect the free MIT starter on GitHub, then grab the downloadable CI kit if you want automated leak checks.";

export const KITS_CTA = "Download Pro Kit ($59)";

export const KITS_NOTE =
  "One-time digital source downloads on Polar.sh (launch pricing through January 31, 2027 or first 25 buyers; single-team commercial license; no consulting hours bundled). Plain PostgreSQL 16 RLS compatible with Supabase Postgres, Neon, AWS RDS, and self-hosted Postgres (not hosted Supabase Auth or Edge Functions).";

export const KITS: readonly Kit[] = [
  {
    id: "nextjs-pg-rls",
    title: "Next.js + Postgres RLS & AI-App Security CI Kit",
    badge: "$59 launch (then $79)",
    body: "Zero-dependency Node 22 ESM toolkit with the 10-rule `rls-audit` CLI (`RLS001`-`RLS007`, `APP001`-`APP003`), PgBouncer transaction guard, audited break-glass reads, and CSRF/rate-limit route wrappers. Verified 41/41 tests (97.28% line coverage).",
    polarUrl: "https://buy.polar.sh/polar_cl_WXrhNf1pCXVZ5xKyb8xGBwRk7QJyYmmb1PaVS42pZur",
    githubUrl: "https://github.com/muhadyan/nextjs-pg-rls-guard",
    githubLabel: "Free MIT starter on GitHub (v0.1.0, 27/27 tests, 95.86% line / 92.92% branch)",
  },
  {
    id: "go-pg-rls",
    title: "pg-rls-guard Pro Kit (Go + Postgres 16)",
    badge: "$59 launch (then $79)",
    body: "Zero-dependency Go 1.24 packages with static and live `cmd/rls-audit` CLI, startup `VerifyAppRole` check, HMAC-signed worker envelopes, and cross-tenant isolation tests.",
    polarUrl: "https://buy.polar.sh/polar_cl_20Iugd3gfirqWTXrMOzCfRO5VmJYSAclRAVQu2FQZqj",
    githubUrl: "https://github.com/muhadyan/pg-rls-guard",
    githubLabel: "Free MIT starter on GitHub (v0.1.0, 95.5% Go test coverage)",
  },
];
