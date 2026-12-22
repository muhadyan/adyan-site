import { rupiah } from "./offers";

export const ACCOUNTING_URL = "https://accounting.admos.id";
export const ACCOUNTING_PRICING_URL = "https://accounting.admos.id/harga";

/** Single source for Admos Accounting published prices (verified 2026-12-19). */
export const ACCOUNTING_PRICING = {
  trialDays: 30,
  monthly: 99_000,
  welcomeCredits: 60,
  monthlyCredits: 200,
  excelMigration: 1_250_000,
  selfHost: 1_000_000,
  bundle: 1_999_000,
} as const;

/** Starting price for the custom Automation Sprint (decoupled from OFFERS.website). */
export const AUTOMATION_SPRINT_FROM = 2_500_000;

export const AUTOMATION_WA_MESSAGE =
  "Halo Adyan, aku lihat sprint otomasi usaha di adyan.admos.id. Mau tanya alur kerja yang bisa dirapikan.";

export type QuickStartItem = {
  id: string;
  title: string;
  price: string;
  note: string;
  body: string;
  cta: string;
  kind: "external" | "wa";
  href?: string;
};

/** Aligned with live accounting.admos.id/harga (verified 2026-12-19) plus custom automation sprint. */
export const QUICK_START = {
  homeTitle: "Butuh mulai cepat tanpa proyek berbulan-bulan?",
  pembukuanTitle: "Mulai lebih cepat: migrasi Excel, self-host & otomasi",
  subline:
    "Untuk usaha yang sudah jalan dan ingin rapikan pembukuan atau otomasi pekerjaan berulang terlebih dulu.",
  saasNote: `Langganan Admos Accounting terpisah: ${rupiah(ACCOUNTING_PRICING.monthly, "id")}/bulan (gratis ${ACCOUNTING_PRICING.trialDays} hari pertama, termasuk ${ACCOUNTING_PRICING.welcomeCredits} kredit AI selamat datang dan ${ACCOUNTING_PRICING.monthlyCredits} kredit AI/bulan untuk draf jurnal dari foto nota).`,
  items: [
    {
      id: "excel-migration",
      title: "Migrasi dari Excel (Admos Accounting)",
      price: rupiah(ACCOUNTING_PRICING.excelMigration, "id"),
      note: "sekali bayar",
      body: "Daftar akun, saldo awal, dan aset dipindahkan dari Excel ke Admos Accounting.",
      cta: "Lihat di accounting.admos.id",
      kind: "external",
      href: ACCOUNTING_PRICING_URL,
    },
    {
      id: "self-host",
      title: "Self-Host Setup",
      price: rupiah(ACCOUNTING_PRICING.selfHost, "id"),
      note: "sekali bayar",
      body: "Dipasang di server milik usahamu sendiri tanpa biaya langganan bulanan.",
      cta: "Lihat di accounting.admos.id",
      kind: "external",
      href: ACCOUNTING_PRICING_URL,
    },
    {
      id: "bundle",
      title: "Bundle Self-Host + Migrasi",
      price: rupiah(ACCOUNTING_PRICING.bundle, "id"),
      note: `sekali bayar, hemat dari ${rupiah(ACCOUNTING_PRICING.excelMigration + ACCOUNTING_PRICING.selfHost, "id")}`,
      body: "Keduanya sekaligus dengan prioritas pengerjaan, dibicarakan lewat WhatsApp sebelum bayar.",
      cta: "Lihat di accounting.admos.id",
      kind: "external",
      href: ACCOUNTING_PRICING_URL,
    },
    {
      id: "automation-sprint",
      title: "Sprint Otomasi Usaha (Custom)",
      price: `mulai ${rupiah(AUTOMATION_SPRINT_FROM, "id")}`,
      note: "penawaran tertulis dulu",
      body: "Rapikan satu alur kerja manual (rekap Excel lintas channel, stok CSV, atau laporan WA) dengan source code atas nama klien.",
      cta: "Diskusi via WhatsApp",
      kind: "wa",
    },
  ] satisfies QuickStartItem[],
} as const;
