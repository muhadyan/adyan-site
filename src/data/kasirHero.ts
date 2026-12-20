import type { Locale } from "../content/types";

export const LARIS_URL = "https://laris.admos.id";

/** Single source for Admos Laris's published fee line so ID, EN and tests stay aligned. */
export const LARIS_PRICING = {
  perOrder: 100,
  freeOrders: 100,
  qrisFee: { id: "0,70%", en: "0.70%" },
} as const;

export type KasirHeroCopy = {
  readyLead: string;
  readyMeta: string;
  ready: {
    badge: string;
    title: string;
    body: string;
    cta: string;
  };
  custom: {
    badge: string;
    title: string;
    body: string;
    cta: string;
  };
  caption: string;
};

export const KASIR_HERO: Record<Locale, KasirHeroCopy> = {
  id: {
    readyLead: "Siap pakai:",
    readyMeta: "(gratis 100 pesanan lunas/bln, lalu Rp100/pesanan + 0,70% QRIS)",
    ready: {
      badge: "Siap pakai",
      title: "Admos Laris",
      body: "Gratis 100 pesanan lunas pertama/bulan, lalu Rp100/pesanan (biaya QRIS 0,70% dari penyedia tetap berlaku).",
      cta: "Coba Admos Laris",
    },
    custom: {
      badge: "Custom build",
      title: "Custom Kasir & Stok",
      body: "Mulai Rp5 juta (1 outlet, akun kasir + admin, source code atas nama klien, ±3-4 minggu).",
      cta: "Lihat paket custom",
    },
    caption: "Tampilan Admos Laris di HP (contoh data).",
  },
  en: {
    readyLead: "Ready to use:",
    readyMeta: "(free first 100 paid orders/mo, then Rp100/order + 0.70% QRIS)",
    ready: {
      badge: "Ready to use",
      title: "Admos Laris",
      body: "Free for the first 100 paid orders/month, then Rp100/order (QRIS 0.70% payment-provider fee always applies).",
      cta: "Try Admos Laris",
    },
    custom: {
      badge: "Custom build",
      title: "Custom POS & Stock",
      body: "From Rp5 million (1 outlet, cashier + admin accounts, source code in your name, about 3-4 weeks).",
      cta: "See custom package",
    },
    caption: "Admos Laris on a phone (sample data).",
  },
};
