import { SITE } from "../config";
import { CONTRA_URL } from "./rescue";

export const AUDIT_RESCUE_PATH = "/en/rescue/";
export const AUDIT_CONTRA_URL = CONTRA_URL;

export const AUDIT_WA_DEFAULT_MESSAGE =
  "Hi Adyan, I ran the 48h Production Readiness Self-Audit and want to share my flagged items for a quick scope check.";

export const AUDIT_WA_FOOTER_MESSAGE =
  "Hi Adyan, I completed the Production Readiness Self-Audit and would like a written scope check.";

export const AUDIT_META = {
  title: "48-Hour Production Readiness, Postgres RLS & AWS Cost Self-Audit | Adyan Rohutomo",
  description:
    "15 read-only engineering checks for plain PostgreSQL RLS security, API latency bottlenecks, and AWS bill waste. Runs locally in your browser with live risk scoring and copy-ready triage.",
  path: "/en/audit/",
  ogImage: `${SITE.url}/og-audit.png`,
} as const;

export function auditJsonLd(): string {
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
        "@type": "WebApplication",
        name: "48-Hour Production Readiness, Postgres RLS & AWS Cost Self-Audit",
        url: `${SITE.url}${AUDIT_META.path}`,
        description: AUDIT_META.description,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Any",
        offers: {
          "@type": "Offer",
          price: 0,
          priceCurrency: "USD",
        },
        author: { "@id": personId },
      },
    ],
  }).replace(/</g, "\\u003c");
}
