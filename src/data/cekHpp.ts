import { SITE } from "../config";
import { formatRupiahId } from "./offers";
import { ACCOUNTING_PRICING } from "./quickstart";

export const CEK_HPP_PEMBUKUAN_PATH = "/pembukuan/";
export const CEK_HPP_WA_REF = "[ref: audit-excel]";
export const MAX_IDR_INPUT = 1e15;
export const MAX_PCT_INPUT = 100;

export const CEK_HPP_META = {
  title: "Kalkulator HPP, Margin & Kesiapan Migrasi Excel ke Pembukuan | Adyan Rohutomo",
  description:
    "Alat hitung HPP, margin kontribusi, BEP bulanan, dan checklist 12 poin kesiapan migrasi Excel ke sistem pembukuan double-entry. Berjalan 100% di browsermu.",
  path: "/cek-hpp/",
  ogImage: `${SITE.url}/og-cek-hpp.png`,
} as const;

export type ParseResult =
  | { ok: true; value: number; empty: boolean }
  | { ok: false; error: string };

export type HppInput = {
  costProduct: number;
  costPack: number;
  costInbound: number;
  sellPrice: number;
  feePct: number;
  promoPct: number;
  fixedMonthly: number;
  targetMargin: number;
};

export type BepStatus = "reachable" | "loss" | "breakeven" | "overflow";

export type HppResult = {
  hpp: number;
  keepRatio: number;
  netRev: number;
  profit: number;
  marginPct: number;
  fee: number;
  promo: number;
  target: number;
  fixed: number;
  sellPrice: number;
  recPrice: number;
  bepUnits: number;
  bepOmzet: number;
  bepReachable: boolean;
  bepStatus: BepStatus;
  overflow: boolean;
  tone: "risk" | "warn" | "ok";
  advice: string;
};

export type MigrationCheck = {
  group: "A" | "B" | "C";
  label: string;
  title: string;
  detail: string;
};

export type MigrationGroup = {
  id: "A" | "B" | "C";
  title: string;
};

export const MIGRATION_GROUPS: readonly MigrationGroup[] = [
  { id: "A", title: "A. Kas, Bank & Master Data" },
  { id: "B", title: "B. Stok, HPP & Channel Penjualan" },
  { id: "C", title: "C. Kontrol Bukti & Closing" },
] as const;

export const MIGRATION_CHECKS: readonly MigrationCheck[] = [
  {
    group: "A",
    label: "Daftar rekening kas & bank terpisah dari rekening pribadi",
    title: "Rekening usaha sudah terpisah",
    detail: "Saldo kas tunai, rekening bank, dan e-wallet tercatat per akun.",
  },
  {
    group: "A",
    label: "Daftar kategori pemasukan & biaya konsisten",
    title: "Kategori pemasukan & biaya konsisten",
    detail: "Tidak campur aduk antara modal, prive, hutang, dan penjualan.",
  },
  {
    group: "A",
    label: "Data pelanggan & supplier lengkap di satu tab",
    title: "Data pelanggan & supplier terpusat",
    detail: "Nama konsisten, bukan ejaan berbeda tiap baris transaksi.",
  },
  {
    group: "A",
    label: "Saldo awal per tanggal cut-off sudah diketahui",
    title: "Saldo awal per tanggal cut-off jelas",
    detail: "Ada angka saldo kas, bank, piutang, dan hutang di akhir bulan lalu.",
  },
  {
    group: "B",
    label: "Kode SKU / nama barang seragam lintas channel",
    title: "Kode SKU atau nama barang seragam",
    detail: "Sama antara toko fisik, WhatsApp, IG, dan marketplace.",
  },
  {
    group: "B",
    label: "Harga beli/HPP per produk tercatat rapi",
    title: "HPP per produk tercatat rapi",
    detail: "Bisa dihitung margin kotor tanpa menebak ulang tiap akhir bulan.",
  },
  {
    group: "B",
    label: "Stok fisik terakhir sudah pernah dicocokkan (opname)",
    title: "Stok fisik sudah dicocokkan (opname)",
    detail: "Selisih barang rusak, hilang, atau giveaway sudah dipisahkan.",
  },
  {
    group: "B",
    label: "Potongan admin marketplace/QRIS dicatat terpisah",
    title: "Potongan biaya channel dicatat terpisah",
    detail: "Tidak mengurangi angka omzet kotor secara diam-diam.",
  },
  {
    group: "C",
    label: "Nota pembelian & bukti transfer tersimpan teratur",
    title: "Nota & bukti transfer tersimpan",
    detail: "Mudah dicek ulang saat cocokkan mutasi bank.",
  },
  {
    group: "C",
    label: "Daftar piutang pelanggan & hutang supplier aktif",
    title: "Piutang & hutang aktif tercatat",
    detail: "Tahu siapa yang belum bayar dan kapan jatuh temponya.",
  },
  {
    group: "C",
    label: "Format tanggal & nominal angka bersih di Excel",
    title: "Format tanggal & angka seragam",
    detail: "Tidak ada angka tersimpan sebagai teks campuran atau sel gabungan (merged cell).",
  },
  {
    group: "C",
    label: "Ada satu penanggung jawab rutin tutup buku bulanan",
    title: "Ada PIC rutin periksa draf jurnal",
    detail: "Proses persetujuan transaksi jelas agar laporan tidak tertunda.",
  },
] as const;

export type MigrationResult = {
  done: number;
  total: number;
  score: number;
  missing: string[];
  tone: "ok" | "warn" | "risk";
  barColor: string;
  recommendation: string;
};

const SCI_NOTATION_RE = /^\d+(?:[.,]\d+)?e[+-]?\d+$/i;

/**
 * Parses Indonesian/international Rupiah input.
 * Accepts: "1000000", "1.000.000", "1,000,000", "1 000 000", "Rp 1.000.000", "65.000",
 * and decimal values where the last separator is not followed by exactly 3 digits ("65.000,50", "65000,5").
 */
export function parseRupiahInput(raw: string | number | null | undefined): ParseResult {
  if (raw === null || raw === undefined) return { ok: true, value: 0, empty: true };
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) return { ok: false, error: "Angka terlalu besar (maks. Rp 1.000.000.000.000.000)." };
    if (raw < 0) return { ok: false, error: "Nilai tidak boleh negatif." };
    if (raw > MAX_IDR_INPUT) return { ok: false, error: "Angka terlalu besar (maks. Rp 1.000.000.000.000.000)." };
    return { ok: true, value: raw, empty: false };
  }

  const trimmed = raw.trim();
  if (trimmed === "") return { ok: true, value: 0, empty: true };

  if (trimmed.startsWith("-")) {
    return { ok: false, error: "Nilai tidak boleh negatif." };
  }

  const withoutPrefix = trimmed.replace(/^rp\.?\s*/i, "").trim();
  if (withoutPrefix === "") {
    return { ok: false, error: "Masukkan angka yang valid, misalnya 65.000." };
  }
  if (withoutPrefix.startsWith("-")) {
    return { ok: false, error: "Nilai tidak boleh negatif." };
  }

  const compact = withoutPrefix.replace(/[\s\u00a0\u202f]+/g, "");
  if (SCI_NOTATION_RE.test(compact)) {
    const num = Number(compact.replace(",", "."));
    if (!Number.isFinite(num) || num > MAX_IDR_INPUT) {
      return { ok: false, error: "Angka terlalu besar (maks. Rp 1.000.000.000.000.000)." };
    }
    return { ok: true, value: num, empty: false };
  }

  if (!/^\d[\d.,]*$/.test(compact) || /[.,]{2,}/.test(compact) || /[.,]$/.test(compact)) {
    return { ok: false, error: "Masukkan angka yang valid, misalnya 65.000." };
  }

  const lastDot = compact.lastIndexOf(".");
  const lastComma = compact.lastIndexOf(",");
  const lastSep = Math.max(lastDot, lastComma);

  let normalized: string;
  if (lastSep === -1) {
    normalized = compact;
  } else {
    const intPart = compact.slice(0, lastSep);
    const fracPart = compact.slice(lastSep + 1);
    if (fracPart.length === 3) {
      normalized = compact.replace(/[.,]/g, "");
    } else {
      normalized = `${intPart.replace(/[.,]/g, "")}.${fracPart}`;
    }
  }

  const value = Number(normalized);
  if (!Number.isFinite(value) || value > MAX_IDR_INPUT) {
    return { ok: false, error: "Angka terlalu besar (maks. Rp 1.000.000.000.000.000)." };
  }
  return { ok: true, value, empty: false };
}

/**
 * Parses percentage input where both comma and dot are decimal separators ("0,70", "0.70", "12,5").
 * Optional trailing "%" is accepted.
 */
export function parsePercentInput(raw: string | number | null | undefined): ParseResult {
  if (raw === null || raw === undefined) return { ok: true, value: 0, empty: true };
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) return { ok: false, error: "Persentase terlalu besar (maks. 100%)." };
    if (raw < 0) return { ok: false, error: "Persentase tidak boleh negatif." };
    if (raw > MAX_PCT_INPUT) return { ok: false, error: "Persentase terlalu besar (maks. 100%)." };
    return { ok: true, value: raw, empty: false };
  }

  const trimmed = raw.trim();
  if (trimmed === "") return { ok: true, value: 0, empty: true };

  const withoutPct = trimmed.replace(/\s*%$/, "").trim();
  if (withoutPct === "") {
    return { ok: false, error: "Masukkan persen yang valid, misalnya 0,70." };
  }
  if (withoutPct.startsWith("-")) {
    return { ok: false, error: "Persentase tidak boleh negatif." };
  }

  if (SCI_NOTATION_RE.test(withoutPct)) {
    const num = Number(withoutPct.replace(",", "."));
    if (!Number.isFinite(num) || num > MAX_PCT_INPUT) {
      return { ok: false, error: "Persentase terlalu besar (maks. 100%)." };
    }
    return { ok: true, value: num, empty: false };
  }

  if (!/^\d+(?:[.,]\d+)?$/.test(withoutPct)) {
    return { ok: false, error: "Masukkan persen yang valid, misalnya 0,70." };
  }

  const value = Number(withoutPct.replace(",", "."));
  if (!Number.isFinite(value) || value > MAX_PCT_INPUT) {
    return { ok: false, error: "Persentase terlalu besar (maks. 100%)." };
  }
  return { ok: true, value, empty: false };
}

export function formatRupiahInput(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  if (Number.isInteger(n)) return n.toLocaleString("id-ID");
  return n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
}

export function formatRp(n: number): string {
  return formatRupiahId(n);
}

export function formatMargin(n: number): string {
  if (!Number.isFinite(n)) return "0,0%";
  const fixed = n.toFixed(1);
  const normalized = fixed === "-0.0" ? "0.0" : fixed;
  return `${normalized.replace(".", ",")}%`;
}

function formatPctOneDecimal(ratio: number): string {
  if (!Number.isFinite(ratio)) return "0,0%";
  return `${(ratio * 100).toFixed(1).replace(".", ",")}%`;
}

function isBadAmount(n: number): boolean {
  return !Number.isFinite(n) || n > MAX_IDR_INPUT;
}

export function computeHpp(input: HppInput): HppResult {
  const rawCp = Number.isNaN(input.costProduct) ? 0 : Math.max(0, input.costProduct);
  const rawPk = Number.isNaN(input.costPack) ? 0 : Math.max(0, input.costPack);
  const rawIb = Number.isNaN(input.costInbound) ? 0 : Math.max(0, input.costInbound);
  const rawSp = Number.isNaN(input.sellPrice) ? 0 : Math.max(0, input.sellPrice);
  const rawFixed = Number.isNaN(input.fixedMonthly) ? 0 : Math.max(0, input.fixedMonthly);

  const rawFee = Number.isFinite(input.feePct) ? Math.max(0, input.feePct) : 0;
  const rawPromo = Number.isFinite(input.promoPct) ? Math.max(0, input.promoPct) : 0;
  const rawTarget = Number.isFinite(input.targetMargin) ? Math.max(0, input.targetMargin) : 30;

  const feePct = Math.min(80, rawFee);
  const promoPct = Math.min(80, rawPromo);
  const targetPct = Math.min(85, Math.max(1, rawTarget || 30));

  const fee = feePct / 100;
  const promo = promoPct / 100;
  const target = targetPct / 100;

  if (
    isBadAmount(rawCp) ||
    isBadAmount(rawPk) ||
    isBadAmount(rawIb) ||
    isBadAmount(rawSp) ||
    isBadAmount(rawFixed)
  ) {
    return {
      hpp: 0,
      keepRatio: Math.max(0.01, (1 - promo) * (1 - fee)),
      netRev: 0,
      profit: 0,
      marginPct: 0,
      fee,
      promo,
      target,
      fixed: 0,
      sellPrice: 0,
      recPrice: 0,
      bepUnits: 0,
      bepOmzet: 0,
      bepReachable: false,
      bepStatus: "overflow",
      overflow: true,
      tone: "risk",
      advice:
        "Angka melebihi batas hitung aman (maksimal Rp 1.000.000.000.000.000 per kolom). Kecilkan nilai untuk melihat hasil yang akurat.",
    };
  }

  const hpp = rawCp + rawPk + rawIb;
  const keepRatio = Math.max(0.01, (1 - promo) * (1 - fee));
  const netRev = rawSp * keepRatio;
  const profit = netRev - hpp;
  const marginPct = netRev > 0 ? (profit / netRev) * 100 : 0;

  const recDenom = keepRatio * (1 - target);
  const recPrice = recDenom > 0 ? hpp / recDenom : 0;

  let bepStatus: BepStatus;
  let bepUnits = 0;
  let bepOmzet = 0;
  let bepReachable = false;

  if (profit < 0) {
    bepStatus = "loss";
  } else if (profit === 0) {
    bepStatus = "breakeven";
  } else {
    const bepRaw = Math.ceil(rawFixed / profit);
    const bepOmzetRaw = bepRaw * rawSp;
    if (Number.isFinite(bepRaw) && Number.isFinite(bepOmzetRaw)) {
      bepStatus = "reachable";
      bepUnits = bepRaw;
      bepOmzet = bepOmzetRaw;
      bepReachable = true;
    } else {
      bepStatus = "overflow";
    }
  }

  let tone: "risk" | "warn" | "ok";
  let advice: string;
  if (profit < 0) {
    tone = "risk";
    advice = `Peringatan: setelah potongan diskon dan biaya channel, penjualan saat ini masih rugi ${formatRp(Math.abs(profit))} per unit. Naikkan harga minimal ke ${formatRp(recPrice)} atau tekan biaya/promo.`;
  } else if (profit === 0) {
    tone = "warn";
    advice = `Impas: setelah potongan diskon dan biaya channel, laba kotor per unit tepat Rp 0 (belum menghasilkan kontribusi untuk biaya tetap). Naikkan harga minimal ke ${formatRp(recPrice)} atau tekan biaya/promo.`;
  } else if (marginPct < target * 100) {
    tone = "warn";
    advice = `Margin kontribusi nyata (${formatMargin(marginPct)}) masih di bawah target (${(target * 100).toFixed(0)}%). Harga jual rekomendasi untuk mencapai target: ${formatRp(recPrice)}.`;
  } else {
    tone = "ok";
    const bepText = bepReachable
      ? `${bepUnits.toLocaleString("id-ID")} unit/bulan`
      : "hitungan BEP melebihi batas angka";
    advice = `Sehat: margin kontribusi (${formatMargin(marginPct)}) sudah memenuhi target. Untuk menutup biaya tetap ${formatRp(rawFixed)}/bulan, target minimal ${bepText}.`;
  }

  return {
    hpp,
    keepRatio,
    netRev,
    profit,
    marginPct,
    fee,
    promo,
    target,
    fixed: rawFixed,
    sellPrice: rawSp,
    recPrice,
    bepUnits,
    bepOmzet,
    bepReachable,
    bepStatus,
    overflow: false,
    tone,
    advice,
  };
}

export function buildHppSummary(result: HppResult): string {
  if (result.overflow) {
    return [
      "Ringkasan Kalkulator HPP & Margin (Admos)",
      "- Angka input melebihi batas hitung aman (maksimal Rp 1.000.000.000.000.000 per kolom).",
    ].join("\n");
  }

  let bepLine: string;
  if (result.bepStatus === "reachable") {
    bepLine = `${result.bepUnits.toLocaleString("id-ID")} unit / ${formatRp(result.bepOmzet)}`;
  } else if (result.bepStatus === "breakeven") {
    bepLine = "Impas per unit (belum menutup biaya tetap)";
  } else if (result.bepStatus === "overflow") {
    bepLine = "Melebihi batas hitung (laba per unit positif)";
  } else {
    bepLine = "Belum BEP (rugi per unit)";
  }

  return [
    "Ringkasan Kalkulator HPP & Margin (Admos)",
    `- HPP dasar/unit: ${formatRp(result.hpp)}`,
    `- Harga jual saat ini: ${formatRp(result.sellPrice)} (diskon ${formatPctOneDecimal(result.promo)}, fee channel ${formatPctOneDecimal(result.fee)})`,
    `- Penerimaan bersih: ${formatRp(result.netRev)}`,
    `- Laba kotor/unit: ${formatRp(result.profit)} (${formatMargin(result.marginPct)})`,
    `- Harga jual rekomendasi (target ${(result.target * 100).toFixed(0)}%): ${formatRp(result.recPrice)}`,
    `- BEP bulanan: ${bepLine}`,
  ].join("\n");
}

export function computeMigration(checkedFlags: readonly boolean[]): MigrationResult {
  const total = MIGRATION_CHECKS.length;
  let done = 0;
  const missing: string[] = [];

  for (let i = 0; i < total; i += 1) {
    if (checkedFlags[i]) {
      done += 1;
    } else {
      missing.push(MIGRATION_CHECKS[i]!.label);
    }
  }

  const score = Math.round((done / total) * 100);
  if (score >= 75) {
    return {
      done,
      total,
      score,
      missing,
      tone: "ok",
      barColor: "#174637",
      recommendation:
        `Siap pindah cepat ke Admos Accounting (trial gratis ${ACCOUNTING_PRICING.trialDays} hari, lanjut ${formatRupiahId(ACCOUNTING_PRICING.monthly)}/bulan). Jika ingin langsung beres tanpa repot impor sendiri, tersedia Quickstart Migrasi Excel ${formatRupiahId(ACCOUNTING_PRICING.excelMigration)}.`,
    };
  }
  if (score >= 42) {
    return {
      done,
      total,
      score,
      missing,
      tone: "warn",
      barColor: "#b45309",
      recommendation:
        `Cukup siap, tinggal merapikan beberapa poin di atas sebelum cut-off. Paling hemat: rapikan saldo awal & SKU bersama Quickstart Migrasi dari Excel ${formatRupiahId(ACCOUNTING_PRICING.excelMigration)} (atau Bundle Self-Host ${formatRupiahId(ACCOUNTING_PRICING.bundle)}).`,
    };
  }
  return {
    done,
    total,
    score,
    missing,
    tone: "risk",
    barColor: "#b3261e",
    recommendation:
      "Data masih tersebar. Sebaiknya mulai dari pemetaan alur kas, stok, dan saldo awal dulu sebelum impor penuh agar laporan bulanan langsung akurat.",
  };
}

export function buildMigrationSummary(result: MigrationResult): string {
  const lines = [
    "Hasil Checklist Migrasi Excel ke Pembukuan",
    `Skor: ${result.score}/100 (${result.done}/${result.total} poin siap)`,
    `Belum rapi (${result.missing.length}):`,
  ];
  if (result.missing.length === 0) {
    lines.push("- Semua 12 poin sudah siap.");
  } else {
    for (const item of result.missing.slice(0, 6)) {
      lines.push(`- ${item}`);
    }
    if (result.missing.length > 6) {
      lines.push(`- ...dan ${result.missing.length - 6} poin lainnya.`);
    }
  }
  return lines.join("\n");
}

export function buildCekHppWaMessage(migrationSummary: string): string {
  return `Halo Adyan, saya baru isi Checklist Migrasi Excel:\n${migrationSummary}\n\nBoleh minta saran langkah mulai yang paling pas untuk usaha saya? ${CEK_HPP_WA_REF}`;
}

export const CEK_HPP_DEFAULT_MIGRATION = computeMigration(MIGRATION_CHECKS.map(() => false));
export const CEK_HPP_WA_DEFAULT_MESSAGE = buildCekHppWaMessage(
  buildMigrationSummary(CEK_HPP_DEFAULT_MIGRATION),
);

export function cekHppJsonLd(): string {
  const personId = `${SITE.url}/#person`;
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": personId,
        name: SITE.name,
        url: SITE.url,
        jobTitle: "Software Engineer",
        email: `mailto:${SITE.email}`,
        address: { "@type": "PostalAddress", addressLocality: "Yogyakarta", addressCountry: "ID" },
        sameAs: [SITE.github, SITE.linkedin],
      },
      {
        "@type": "WebApplication",
        name: "Kalkulator HPP, Margin & Kesiapan Migrasi Excel ke Pembukuan",
        url: `${SITE.url}${CEK_HPP_META.path}`,
        description: CEK_HPP_META.description,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any",
        inLanguage: "id",
        offers: {
          "@type": "Offer",
          price: 0,
          priceCurrency: "IDR",
        },
        author: { "@id": personId },
      },
    ],
  }).replace(/</g, "\\u003c");
}
