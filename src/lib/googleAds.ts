export type GoogleAds = { id: string; sendTo: string };

const ID = /^AW-\d+$/;
const LABEL = /^[A-Za-z0-9_-]+$/;

const clean = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/** Null (no Google script at all) unless both the id and the conversion label are set and well formed. */
export function googleAdsConfig(rawId: unknown, rawLabel: unknown): GoogleAds | null {
  const id = clean(rawId);
  const label = clean(rawLabel);
  return ID.test(id) && LABEL.test(label) ? { id, sendTo: `${id}/${label}` } : null;
}
