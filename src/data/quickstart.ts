export const ACCOUNTING_URL = "https://accounting.admos.id";
export const ACCOUNTING_PRICING_URL = "https://accounting.admos.id/harga";

/** Single source for Admos Accounting published prices (verified 2026-12-19). */
export const ACCOUNTING_PRICING = {
  trialDays: 30,
  monthly: 99_000,
  excelMigration: 1_250_000,
  selfHost: 1_000_000,
  bundle: 1_999_000,
} as const;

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
  items: [
    {
      id: "excel-migration",
      title: "Migrasi dari Excel (Admos Accounting)",
      price: "Rp 1.250.000",
      note: "sekali bayar",
      body: "Daftar akun, saldo awal, dan aset dipindahkan dari Excel ke Admos Accounting. Langganan aplikasi terpisah Rp 99.000/bulan (gratis 30 hari pertama; termasuk 200 kredit AI/bulan untuk menyusun draf jurnal dari foto nota).",
      cta: "Lihat di accounting.admos.id",
      kind: "external",
      href: ACCOUNTING_PRICING_URL,
    },
    {
      id: "self-host",
      title: "Self-Host Setup",
      price: "Rp 1.000.000",
      note: "sekali bayar",
      body: "Admos Accounting dipasang di server milik usahamu sendiri agar data sepenuhnya kamu kelola. Tanpa biaya langganan bulanan.",
      cta: "Lihat di accounting.admos.id",
      kind: "external",
      href: ACCOUNTING_PRICING_URL,
    },
    {
      id: "bundle",
      title: "Bundle Self-Host + Migrasi",
      price: "Rp 1.999.000",
      note: "hemat dari Rp 2.250.000 · sekali bayar",
      body: "Keduanya sekaligus dengan prioritas pengerjaan. Dibicarakan lewat WhatsApp sebelum ada pembayaran.",
      cta: "Lihat di accounting.admos.id",
      kind: "external",
      href: ACCOUNTING_PRICING_URL,
    },
    {
      id: "automation-sprint",
      title: "Sprint Otomasi Usaha (Custom)",
      price: "Mulai Rp 2,5 juta",
      note: "penawaran tertulis dulu",
      body: "Rapikan satu alur kerja manual (rekap Excel lintas channel, sinkronisasi stok CSV, laporan WA/spreadsheet, atau integrasi internal). Source code atas nama klien.",
      cta: "Diskusi via WhatsApp",
      kind: "wa",
    },
  ] satisfies QuickStartItem[],
} as const;
