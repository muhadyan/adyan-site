import type { Locale } from "../content/types";
import { rupiah } from "./offers";

export const LARIS_URL = "https://laris.admos.id";

/** Single source for Admos Laris's published fee line so ID, EN and tests stay aligned. */
export const LARIS_PRICING = {
  perOrder: 100,
  freeOrders: 100,
  qrisFee: { id: "0,70%", en: "0.70%" },
} as const;

export type KasirHeroCopy = {
  readyLead: string;
  readyFreeNote: string;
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
    readyFreeNote: `(gratis ${LARIS_PRICING.freeOrders} pesanan lunas/bulan)`,
    ready: {
      badge: "Siap pakai",
      title: "Admos Laris",
      body: `Gratis ${LARIS_PRICING.freeOrders} pesanan lunas pertama/bulan, lalu ${rupiah(LARIS_PRICING.perOrder, "id")}/pesanan (biaya QRIS ${LARIS_PRICING.qrisFee.id} dari penyedia tetap berlaku).`,
      cta: "Coba Admos Laris",
    },
    custom: {
      badge: "Custom build",
      title: "Custom Kasir & Stok",
      body: "1 outlet, akun kasir + admin, source code atas nama klien, selesai sekitar 3-4 minggu.",
      cta: "Lihat paket custom",
    },
    caption: "Tampilan Admos Laris di HP (contoh data).",
  },
  en: {
    readyLead: "Ready to use:",
    readyFreeNote: `(free first ${LARIS_PRICING.freeOrders} paid orders/month)`,
    ready: {
      badge: "Ready to use",
      title: "Admos Laris",
      body: `Free for the first ${LARIS_PRICING.freeOrders} paid orders/month, then Rp${LARIS_PRICING.perOrder}/order (QRIS ${LARIS_PRICING.qrisFee.en} payment-provider fee always applies).`,
      cta: "Try Admos Laris",
    },
    custom: {
      badge: "Custom build",
      title: "Custom POS and stock",
      body: "1 outlet, cashier + admin accounts, source code in your name, about 3-4 weeks.",
      cta: "See custom package",
    },
    caption: "Admos Laris on a phone (sample data).",
  },
};
