import { SITE } from "../config";

export const CEK_HPP_PEMBUKUAN_PATH = "/pembukuan/";
export const CEK_HPP_WA_REF = "[ref: audit-excel]";

export const CEK_HPP_META = {
  title: "Kalkulator HPP, Margin & Kesiapan Migrasi Excel ke Pembukuan | Adyan Rohutomo",
  description:
    "Alat hitung HPP, margin kontribusi, BEP bulanan, dan checklist 12 poin kesiapan migrasi Excel ke sistem pembukuan double-entry. Berjalan 100% di browser Anda.",
  path: "/cek-hpp/",
  ogImage: `${SITE.url}/og-cek-hpp.png`,
} as const;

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

export function parseNonNegative(raw: string | number | null | undefined): number {
  if (raw === null || raw === undefined || raw === "") return 0;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

export function formatRp(n: number): string {
  if (!Number.isFinite(n)) return "Rp 0";
  return `Rp ${Math.round(n).toLocaleString("id-ID")}`;
}

export function formatMargin(n: number): string {
  if (!Number.isFinite(n)) return "0.0%";
  return `${n.toFixed(1)}%`;
}

export function computeHpp(input: HppInput): HppResult {
  const cp = parseNonNegative(input.costProduct);
  const pk = parseNonNegative(input.costPack);
  const ib = parseNonNegative(input.costInbound);
  const sp = parseNonNegative(input.sellPrice);
  const feePct = Math.min(80, parseNonNegative(input.feePct));
  const promoPct = Math.min(80, parseNonNegative(input.promoPct));
  const fixed = parseNonNegative(input.fixedMonthly);
  const rawTarget = parseNonNegative(input.targetMargin);
  const targetPct = Math.min(85, Math.max(1, rawTarget || 30));

  const fee = feePct / 100;
  const promo = promoPct / 100;
  const target = targetPct / 100;

  const hppRaw = cp + pk + ib;
  const hpp = Number.isFinite(hppRaw) ? hppRaw : 0;
  const keepRatio = Math.max(0.01, (1 - promo) * (1 - fee));
  const netRevRaw = sp * keepRatio;
  const netRev = Number.isFinite(netRevRaw) ? netRevRaw : 0;
  const profitRaw = netRev - hpp;
  const profit = Number.isFinite(profitRaw) ? profitRaw : 0;
  const marginRaw = netRev > 0 ? (profit / netRev) * 100 : 0;
  const marginPct = Number.isFinite(marginRaw) ? marginRaw : 0;

  const recDenom = keepRatio * (1 - target);
  const recRaw = recDenom > 0 ? hpp / recDenom : 0;
  const recPrice = Number.isFinite(recRaw) ? recRaw : 0;

  const bepRaw = profit > 0 ? Math.ceil(fixed / profit) : 0;
  const bepOmzetRaw = bepRaw * sp;
  const bepReachable = profit > 0 && Number.isFinite(bepRaw) && Number.isFinite(bepOmzetRaw);
  const bepUnits = bepReachable ? bepRaw : 0;
  const bepOmzet = bepReachable ? bepOmzetRaw : 0;

  let tone: "risk" | "warn" | "ok";
  let advice: string;
  if (profit <= 0) {
    tone = "risk";
    advice = `Peringatan: setelah potongan diskon dan biaya channel, penjualan saat ini masih rugi ${formatRp(Math.abs(profit))} per unit. Naikkan harga minimal ke ${formatRp(recPrice)} atau tekan biaya/promo.`;
  } else if (marginPct < target * 100) {
    tone = "warn";
    advice = `Margin kontribusi nyata (${formatMargin(marginPct)}) masih di bawah target (${(target * 100).toFixed(0)}%). Harga jual rekomendasi untuk mencapai target: ${formatRp(recPrice)}.`;
  } else {
    tone = "ok";
    const bepText = bepReachable
      ? `${bepUnits.toLocaleString("id-ID")} unit/bulan`
      : "hitungan BEP melebihi batas angka";
    advice = `Sehat: margin kontribusi (${formatMargin(marginPct)}) sudah memenuhi target. Untuk menutup biaya tetap ${formatRp(fixed)}/bulan, target minimal ${bepText}.`;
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
    fixed,
    sellPrice: sp,
    recPrice,
    bepUnits,
    bepOmzet,
    bepReachable,
    tone,
    advice,
  };
}

export function buildHppSummary(result: HppResult): string {
  const bepLine = result.bepReachable
    ? `${result.bepUnits.toLocaleString("id-ID")} unit / ${formatRp(result.bepOmzet)}`
    : "Belum BEP (rugi per unit)";
  return [
    "Ringkasan Kalkulator HPP & Margin (Admos)",
    `- HPP dasar/unit: ${formatRp(result.hpp)}`,
    `- Harga jual saat ini: ${formatRp(result.sellPrice)} (diskon ${(result.promo * 100).toFixed(1)}%, fee channel ${(result.fee * 100).toFixed(1)}%)`,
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
        "Siap pindah cepat ke Admos Accounting (trial gratis 30 hari, lanjut Rp 99.000/bln). Jika ingin langsung beres tanpa repot impor sendiri, tersedia Quickstart Migrasi Excel Rp 1.250.000.",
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
        "Cukup siap, tinggal merapikan beberapa poin di atas sebelum cut-off. Paling hemat: rapikan saldo awal & SKU bersama Quickstart Migrasi dari Excel Rp 1.250.000 (atau Bundle Self-Host Rp 1.999.000).",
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
