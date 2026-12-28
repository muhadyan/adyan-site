import { appendPitchCodeToWa, appendRefToWa, rememberPitchCode, tagClicks } from "./pitchCode";

// A Google Ads visit (gclid or utm_medium=cpc) marks the WhatsApp text with [ref: gads] or
// [ref: gads-<campaign>], for the whole visit, as a pitch link does with its code. A pitch code
// always wins. The ads tag stays out of data-umami-event-code: that property counts pitches.

export const ADS_KEY = "ads-ref";
const ADS_TAG = /^gads(?:-[a-z0-9_-]{1,24})?$/;
const CAMPAIGN_MAX = 24;

const isPitch = (q: URLSearchParams): boolean => q.get("utm_medium") === "pitch";

export function adsTagFrom(search: string): string {
  const q = new URLSearchParams(search);
  if (isPitch(q)) return "";
  const fromAds = Boolean(q.get("gclid")?.trim()) || q.get("utm_medium")?.toLowerCase() === "cpc";
  if (!fromAds) return "";
  const campaign = (q.get("utm_campaign") ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, CAMPAIGN_MAX);
  return campaign ? `gads-${campaign}` : "gads";
}

export function rememberAdsTag(search: string, store: Storage | null): string {
  const tag = adsTagFrom(search);
  try {
    if (tag) store?.setItem(ADS_KEY, tag);
    const kept = tag || (store?.getItem(ADS_KEY) ?? "");
    return ADS_TAG.test(kept) ? kept : "";
  } catch {
    // Storage is blocked: the tag still works on the landing page.
    return tag;
  }
}

/** Tags the WhatsApp links on the page. Returns the same tagging for links the page builds later. */
export function startWaRef(root: ParentNode, search: string, store: Storage | null): (href: string) => string {
  const code = rememberPitchCode(search, store);
  if (code) {
    tagClicks(root, code);
    return (href) => appendPitchCodeToWa(href, code);
  }
  const tag = isPitch(new URLSearchParams(search)) ? "" : rememberAdsTag(search, store);
  if (!tag) return (href) => href;
  for (const link of root.querySelectorAll('a[href^="https://wa.me/"]')) {
    const href = link.getAttribute("href");
    if (href) link.setAttribute("href", appendRefToWa(href, tag));
  }
  return (href) => appendRefToWa(href, tag);
}
