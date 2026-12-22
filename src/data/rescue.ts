import { SITE } from "../config";

/** Public Contra profile URL (Free 0% freelancer fee tier). */
export const CONTRA_URL: string = "https://contra.com/m_adyan_rohutomo_jrf7e1cm";

export const RESCUE_MAILTO =
  `mailto:${SITE.email}` +
  "?subject=48-Hour%20Backend%20Rescue%20Sprint%20inquiry" +
  "&body=Hi%20Adyan%2C%0A%0AStack%3A%0AMain%20issue%3A%0ARepo%20%2F%20log%20access%20ready%20%28yes%2Fno%29%3A%0APreferred%20time%20%28US%20ET%20%2F%20WIB%29%3A";

export const RESCUE_WA_MESSAGE =
  "Hi Adyan, I saw /en/rescue/ and want to check fit for a 48-hour backend rescue sprint.";

export const RESCUE_META = {
  title: "48-Hour Backend, Postgres RLS & AWS Cost Rescue Sprint ($500-$750) | Adyan Rohutomo",
  description:
    "Fixed-scope 48-hour backend rescue sprint for Go, Node/TypeScript, Next.js, PostgreSQL RLS, and AWS workloads. Shipped by a senior backend engineer (ex Tokopedia).",
  path: "/en/rescue/",
  ogImage: `${SITE.url}/og-rescue.png`,
} as const;

export const RESCUE_TIERS = [
  {
    id: "tier-1",
    label: "Tier 1",
    price: "$500",
    title: "Diagnosis + priority fix",
    duration: "48 Hours",
    contraUrl: "https://contra.com/s/36LWrXOk-48-hour-ai-app-and-postgres-rls-production-rescue",
    fit: "One concrete production bug, slow endpoint/query, runaway AWS cost driver, or critical auth/data-leak review on an AI-built app.",
    deliverables: [
      "Root-cause write-up",
      "EXPLAIN ANALYZE or AWS cost breakdown",
      "1 targeted PR with regression tests (or hardened migration/policy)",
      "30-day bug warranty on lines changed",
    ],
  },
  {
    id: "tier-2",
    label: "Tier 2",
    price: "$750",
    title: "Deep rescue + hardening sprint",
    duration: "48 Hours",
    contraUrl: "https://contra.com/s/rq72UcmX-48-hour-backend-latency-and-aws-cost-rescue",
    fit: "Multi-tenant PostgreSQL RLS audit & policy migration, Laravel/Node-to-Go hotspot extraction plan + first fix PR, or full pre-launch hardening checklist (rate limits, input validation, idempotency, CI test guards).",
    deliverables: [
      "Everything in Tier 1",
      "Up to 3 scoped PRs with tests",
      "Rollback steps and verification checklist",
      "30-minute recorded Loom or Google Meet walkthrough (20:00-22:00 WIB, 8-10 AM ET in winter, 9-11 AM ET in summer)",
    ],
  },
] as const;

export const RESCUE_TRACK_RECORD = [
  {
    title: "Japanese trading-card search platform (anonymized)",
    role: "Laravel to Go rewrite, 20M+ req/month, 2.77M peak day",
    bullets: [
      "Same 16 GB box: average latency cut ~80ms to ~16ms (~200ms to ~55ms p95).",
      "Downsized to 2 vCPU / 4 GB (t3.medium): server bill cut ~$159/mo to ~$40/mo (-75%) at ~92ms daily p95 (CloudWatch ALB TargetResponseTime).",
    ],
  },
  {
    title: "Admos (own production SaaS)",
    role: "Go + PostgreSQL + Next.js",
    bullets: [
      "Plain PostgreSQL Row-Level Security (RLS) multi-tenant isolation enforced in production (not hosted Supabase Auth or Edge Functions).",
      "Double-entry ledger invariants backed by 3,500+ automated tests.",
    ],
  },
  {
    title: "llm-gateway (public open-source Go repo)",
    role: "github.com/muhadyan/llm-gateway",
    link: "https://github.com/muhadyan/llm-gateway",
    bullets: [
      "92% test coverage (CI 92.5%) with +0.23 ms gateway overhead at p50 (Apple M4).",
      "Upstream PRs merged in NATS Server (#8871), VictoriaMetrics (#11893), and dbmate (#876, #883).",
    ],
  },
  {
    title: "Tokopedia (ex Tokopedia, 2023 to 2025)",
    role: "Software Engineer, Backend (Promotion)",
    bullets: ["Promotion backend integration with TikTok Shop, including vouchers and free-shipping rules."],
  },
] as const;

export const RESCUE_STEPS = [
  {
    step: "1",
    title: "Free 15-min check",
    body: "Share stack, symptom, and whether repo/read-only logs are ready. Written scope & fixed price confirmed ($500 or $750).",
  },
  {
    step: "2",
    title: "Fund and access",
    body: "Approve scope via Contra or direct Wise invoice. Grant least-privilege Git + staging/read-only log access. Clock starts once access works.",
  },
  {
    step: "3",
    title: "Deliver in 48h",
    body: "Scoped PR(s) with tests, before/after measurements, rollback notes, and Loom/Meet handoff.",
  },
  {
    step: "4",
    title: "30-day warranty",
    body: "Any regression caused by my patch is fixed free within 30 days.",
  },
] as const;

export const RESCUE_FAQ = [
  {
    q: "What if you cannot reproduce or fix the issue?",
    a: "Stop at the diagnosis deliverable and convert to an agreed discovery report or refund the unworked fix portion per the written scope.",
  },
  {
    q: "How do I pay?",
    a: "Contra (USD card/bank, milestone checkout; billed directly by M Adyan Rohutomo) or Wise USD-to-IDR transfer directly to an Indonesian bank account.",
  },
  {
    q: "Time zone?",
    a: "Indonesia (WIB, GMT+7). Standard US overlap call window: 20:00-22:00 WIB (8-10 AM ET in winter, 9-11 AM ET in summer).",
  },
] as const;

/** Individual-contractor JSON-LD (deliberately excludes Admos ERP 0857 Maps phone). */
export function rescueJsonLd(): string {
  const personId = `${SITE.url}/#person`;
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": personId,
        name: SITE.name,
        url: `${SITE.url}/en/`,
        jobTitle: "Senior Backend Engineer",
        email: `mailto:${SITE.email}`,
        address: { "@type": "PostalAddress", addressLocality: "Yogyakarta", addressCountry: "ID" },
        sameAs: [SITE.github, SITE.linkedin],
      },
      {
        "@type": "Service",
        name: "48-Hour Backend, Postgres RLS & AWS Cost Rescue Sprint",
        url: `${SITE.url}${RESCUE_META.path}`,
        description: RESCUE_META.description,
        provider: { "@id": personId },
        areaServed: "Worldwide",
        serviceType: "Backend Engineering Rescue Sprint",
        offers: {
          "@type": "AggregateOffer",
          lowPrice: 500,
          highPrice: 750,
          priceCurrency: "USD",
          offerCount: 2,
        },
      },
    ],
  }).replace(/</g, "\\u003c");
}
