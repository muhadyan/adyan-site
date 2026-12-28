// A pitch link (/p/<code>) lands with utm_medium=pitch&utm_content=<code>. The tracker tags only
// that first page, so the code is kept for the visit and added to every tracked click: a WhatsApp
// click on a later page still tells which pitch brought the visitor.

const KEY = "pitch-code";
const CODE = /^[a-z0-9]{1,16}$/;
const REF_TAG = /\[ref:\s*[a-z0-9_-]{1,32}\]/i;

export function pitchCodeFrom(search: string): string {
  const q = new URLSearchParams(search);
  if (q.get("utm_medium") !== "pitch") return "";
  const code = (q.get("utm_content") ?? "").toLowerCase().replace(/[.,!?)]+$/, "");
  return CODE.test(code) ? code : "";
}

export function rememberPitchCode(search: string, store: Storage | null): string {
  const code = pitchCodeFrom(search);
  try {
    if (code) store?.setItem(KEY, code);
    const kept = code || (store?.getItem(KEY) ?? "");
    return CODE.test(kept) ? kept : "";
  } catch {
    return code;
  }
}

export function appendPitchCodeToWa(href: string, code: string): string {
  return CODE.test(code) ? appendRefToWa(href, code) : href;
}

/** Adds [ref: <ref>] to a WhatsApp link, once. The caller has checked `ref`. */
export function appendRefToWa(href: string, ref: string): string {
  if (!href.startsWith("https://wa.me/")) return href;
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return href;
  }
  const current = url.searchParams.get("text") ?? "";
  if (REF_TAG.test(current)) return href;
  const tag = `[ref: ${ref}]`;
  const next = current.trim() ? `${current.trimEnd()} ${tag}` : tag;
  const pairs: string[] = [];
  for (const [k, v] of url.searchParams.entries()) {
    if (k !== "text") pairs.push(`${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
  }
  pairs.push(`text=${encodeURIComponent(next)}`);
  url.search = pairs.join("&");
  return url.toString();
}

export function tagClicks(root: ParentNode, code: string): void {
  if (!CODE.test(code)) return;
  for (const el of root.querySelectorAll("[data-umami-event]")) {
    el.setAttribute("data-umami-event-code", code);
  }
  for (const link of root.querySelectorAll('a[href^="https://wa.me/"]')) {
    const href = link.getAttribute("href");
    if (!href) continue;
    const next = appendPitchCodeToWa(href, code);
    if (next !== href) link.setAttribute("href", next);
  }
}
