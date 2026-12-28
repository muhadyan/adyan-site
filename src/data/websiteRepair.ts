import { OFFERS } from "./offers";

/** Local service note on the Indonesian /website/ page (Google Search ads: Jogja, Solo, Semarang). */
export const WEBSITE_AREA_NOTE =
  "Berbasis di Sleman, Yogyakarta. Untuk usaha di Jogja dan sekitarnya, bisa ketemu langsung. Solo, Semarang, dan kota lain di seluruh Indonesia dikerjakan online lewat WhatsApp dan Google Meet.";

/** The #perbaikan section on the Indonesian /website/ page. Prices approved 2026-12-28. */
export const WEBSITE_REPAIR = {
  title: "Sudah punya website tapi lambat, error, atau link WA rusak?",
  intro:
    "Kalau masalahnya teknis, cukup perbaikan website tanpa bikin ulang. Kalau tampilannya yang sudah ketinggalan, pilih redesign ringan.",
  to: "sampai",
  offers: [
    {
      title: "Perbaikan website",
      from: 750_000,
      to: 1_500_000,
      lines: [
        "Perbaiki error 500 atau 404",
        "Perbarui SSL yang expired",
        "Percepat website yang lambat di HP",
        "Betulkan link WhatsApp rusak atau salah nomor",
        "Bersihkan link spam",
        "Rapikan akses domain & hosting atas nama pemilik",
        "Garansi bug 90 hari untuk bagian yang diperbaiki",
      ],
      notes: ["Harga sesuai masalah yang perlu dibereskan."],
    },
    {
      title: "Redesign ringan",
      from: OFFERS.website.from,
      to: undefined,
      lines: [
        "Tampilan baru yang mengutamakan HP",
        "Garansi bug 90 hari",
        "Penawaran tertulis sebelum DP",
      ],
      notes: [],
    },
  ],
  cta: "Tanya perbaikan website via WA",
  wa: "Halo Adyan, website usahaku lagi lambat atau error. Mau tanya opsi perbaikan di adyan.admos.id/website/.",
} as const;
