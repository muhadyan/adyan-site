import type { Locale } from "../content/types";

/**
 * "Mulai dari" (starting) prices, decided 2026-10-29. One source for the page,
 * the JSON-LD and the Maps services list, so they never disagree.
 * Prices go on the site, Maps, bio and ads only, never in pitch messages.
 * After a change: run `bun run og` (the link-preview PNGs show these prices) and update the Maps services.
 */
export const OFFERS = {
  website: { from: 2_500_000, name: { id: "Website usaha", en: "Business website" } },
  kasir: { from: 5_000_000, name: { id: "Sistem kasir & stok", en: "POS & stock system" } },
  pembukuan: { from: 10_000_000, name: { id: "Sistem pembukuan", en: "Bookkeeping system" } },
  erp: { from: 25_000_000, name: { id: "ERP Finance, HR & GA", en: "Finance, HR & GA ERP" } },
} as const;

export type OfferKey = keyof typeof OFFERS;

/** Yearly fee from year 2: domain + hosting + SSL. */
export const RENEWAL = { website: 750_000 } as const;

const UNITS = {
  en: { million: [" million", "M"], thousand: ["k", "k"], decimal: "." },
} as const;

/** Exact Indonesian Rupiah format used across all Indonesian pages: "Rp 2.500.000". */
export function formatRupiahId(amount: number): string {
  if (!Number.isFinite(amount)) return "Rp 0";
  const rounded = Math.round(amount);
  if (rounded === 0) return "Rp 0";
  if (rounded < 0) return `-Rp ${Math.abs(rounded).toLocaleString("id-ID")}`;
  return `Rp ${rounded.toLocaleString("id-ID")}`;
}

/** ID: always "Rp 2.500.000". EN: "Rp2.5 million" / short "Rp2.5M". */
export function rupiah(amount: number, locale: Locale, short = false): string {
  if (locale === "id") {
    return formatRupiahId(amount);
  }
  const unit = UNITS.en;
  const [value, words] = amount >= 1_000_000 ? [amount / 1_000_000, unit.million] : [amount / 1_000, unit.thousand];
  const number = String(Math.round(value * 10) / 10).replace(".", unit.decimal);
  return `Rp${number}${words[short ? 1 : 0]}`;
}
