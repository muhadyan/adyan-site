import type { Copy } from "./types";
import { OFFERS, RENEWAL, rupiah } from "../data/offers";
import { LARIS_PRICING } from "../data/kasirHero";

export const id: Copy = {
  meta: {
    title: "Jasa Pembuatan Website, Aplikasi Kasir & Pembukuan | Adyan Rohutomo · Admos ERP",
    description:
      "Website usaha mulai Rp2,5 juta. Kasir & stok mulai Rp5 juta. Pembukuan mulai Rp10 juta. Dibuat oleh mantan VP Business yang kini di tahun ke-5 sebagai software engineer (ex Tokopedia). Yogyakarta.",
  },
  nav: { skip: "Langsung ke isi", langLabel: "Pilih bahasa", contact: "Chat WhatsApp" },
  wa: { message: "Halo Adyan, aku lihat adyan.admos.id. Mau diskusi sistem yang cocok untuk usahaku." },
  hero: {
    title: "Website dan sistem usaha yang ikut cara kerjamu.",
    lede: [
      { text: "Website mulai", price: rupiah(OFFERS.website.from, "id") },
      { text: "Kasir & stok mulai", price: rupiah(OFFERS.kasir.from, "id") },
      { text: "Pembukuan mulai", price: rupiah(OFFERS.pembukuan.from, "id") },
    ],
    cta: "Tanya kecocokan sistem via WA",
    ctaNote: "Ceritakan singkat usahamu, aku balas langsung dengan saran alur, perkiraan biaya, dan waktu.",
    reply: "Balas langsung dari Adyan",
    hours: "(Senin-Sabtu, 09.00-17.00 WIB, bukan admin CS).",
    trustHome: "Adyan Rohutomo (ex Tokopedia), balas langsung Senin-Sabtu 09.00-17.00 WIB, bukan admin CS.",
    shotsCaption: "Toko online Ummu Alfatih dan kasir Admos Laris (contoh data)",
  },
  lanes: {
    title: "Mulai dari yang paling bikin pusing",
    other: "Layanan lain",
    from: "mulai",
    items: [
      {
        slug: "website",
        meta: {
          title: "Jasa Pembuatan Website Usaha mulai Rp2,5 juta | Adyan Rohutomo · Admos ERP",
          description:
            "Website company profile, katalog, atau toko online yang bisa kamu update sendiri. Mulai Rp2,5 juta untuk 5-7 halaman, domain & hosting 1 tahun. Yogyakarta.",
        },
        wa: "Halo Adyan, aku lihat paket website di adyan.admos.id. Mau tanya untuk website usahaku.",
        card: {
          title: "Website",
          body: "Company profile, katalog, atau toko online. Isinya bisa kamu ubah sendiri.",
          cta: "Lihat paket website",
        },
        hero: {
          title: "Website usaha yang bisa kamu update sendiri dari HP.",
          lede: "Company profile, katalog, atau toko online. Rapi dibuka dari HP dan mudah ditemukan di Google. Untuk usaha di Jogja, Sleman, Solo, Semarang, dan seluruh Indonesia.",
          scope: "untuk 5-7 halaman, domain & hosting 1 tahun",
          cta: "Minta sketsa struktur web gratis via WA",
          ctaNote: "Sketsa struktur halaman gratis sebelum DP.",
          stickyLabel: "Tanya Website via WA",
        },
        packages: [
          {
            offer: "website",
            title: "Paket Website",
            lines: [
              "5-7 halaman desain khusus, rapi di HP",
              "Update isi sendiri (admin panel)",
              "Domain .com + hosting + SSL 1 tahun",
              "SEO dasar + Search Console",
              "3x revisi",
              "Selesai ±2 minggu",
            ],
            notes: [`Tahun ke-2 dst: ${rupiah(RENEWAL.website, "id")}/tahun (domain + hosting + SSL).`],
          },
        ],
        problems: [
          {
            need: "“Website susah diubah, harus minta tolong orang”",
            fix: "Admin panel untuk ganti foto, harga, dan teks sendiri dari HP supaya promo tidak tertunda.",
            proof: "Referensi: Toko online Ummu Alfatih (setup di Plugo) + integrasi pembukuan Admos",
          },
          {
            need: "“Usaha belum muncul di Google”",
            fix: "SEO dasar, metadata terstruktur, dan Search Console dipasang sejak hari pertama supaya mudah ditemukan.",
            proof: "Standar build custom: sitemap otomatis, schema lokal, & Google Search Console",
          },
          {
            need: "“Website berat dibuka di HP”",
            fix: "Halaman ringan tanpa script berlebih supaya cepat tampil walau dibuka dari sinyal HP lemah.",
            proof: "Referensi UI mobile-fast: accounting.admos.id & laris.admos.id",
          },
        ],
        faq: [
          {
            q: "Domain dan website atas nama siapa?",
            a: "Atas nama usahamu. Domain, akun hosting, dan source code didaftarkan atas nama klien, jadi tetap milikmu walau nanti ganti developer.",
          },
          {
            q: "Bisa jadi toko online dengan pembayaran?",
            a: "Bisa. Pembayaran online (QRIS, transfer bank, e-wallet) lewat payment gateway dihitung sebagai fitur tambahan di penawaran tertulis.",
          },
          {
            q: "Setelah tahun pertama bayar berapa?",
            a: `${rupiah(RENEWAL.website, "id")}/tahun untuk domain .com, hosting, dan SSL. Isi website tetap bisa kamu ubah sendiri lewat admin panel.`,
          },
        ],
      },
      {
        slug: "kasir",
        meta: {
          title: "Aplikasi Kasir & Stok untuk Usaha mulai Rp5 juta | Adyan Rohutomo · Admos ERP",
          description:
            "Sistem kasir dan stok sesuai alur tokomu: kasir di HP, stok real-time, scan barcode/QR, laporan harian. Mulai Rp5 juta untuk 1 outlet. Yogyakarta.",
        },
        wa: "Halo Adyan, aku dari link kasir adyan.admos.id. Mau tanya soal kasir & stok untuk usahaku.",
        card: {
          title: "Kasir & stok",
          body: "Kasir di HP, stok berkurang tiap ada yang terjual, laporan harian langsung jadi.",
          cta: "Lihat paket kasir",
        },
        hero: {
          title: "Kasir HP & stok rapi untuk toko, bazar, dan jualan online.",
          lede: "Scan QR tiap barang, stok langsung berkurang saat lunas, dan kasir tunai tetap jalan saat sinyal hilang (QRIS butuh jaringan).",
          scope: "untuk 1 outlet, akun kasir + admin",
          cta: "Tanya kecocokan alur kasir via WA",
          ctaNote: "Balas langsung dari Adyan (Senin-Sabtu, 09.00-17.00 WIB, bukan admin CS).",
          stickyLabel: "Tanya Kasir via WA",
        },
        packages: [
          {
            offer: "kasir",
            title: "Paket Kasir & Stok",
            lines: [
              "1 outlet, akun kasir + admin",
              "Stok real-time",
              "Scan barcode/QR pakai HP",
              "Struk + laporan harian",
              "1x training, 60 hari pendampingan",
              "Selesai ±3-4 minggu",
            ],
            notes: [],
          },
        ],
        problems: [
          {
            need: "“Penjualan masih dicatat di buku atau bon”",
            fix: "Tiap transaksi tercatat di kasir, struk bisa diprint, pesanan yang dibatalkan tetap ada jejaknya.",
            proof: "Contoh: Admos Laris",
          },
          {
            need: "“Stok di catatan nggak pernah cocok dengan rak”",
            fix: "Stok per produk berkurang saat pesanan lunas dan tidak pernah menghalangi penjualan, label QR untuk tiap varian.",
            proof: "Contoh: Admos Laris",
          },
          {
            need: "“Jualan di bazar, sinyal sering hilang”",
            fix: "Penjualan tunai tetap tercatat saat jaringan gedung mati. QRIS tetap butuh jaringan.",
            proof: "Contoh: kasir bazar Ummu Alfatih (uji coba Admos Laris)",
          },
        ],
        faq: [
          {
            q: "Bisa untuk lebih dari satu outlet?",
            a: "Bisa. Paket ini dihitung untuk 1 outlet. Outlet tambahan, gudang, atau transfer stok antar cabang masuk ke penawaran tertulis.",
          },
          {
            q: "Perlu beli alat khusus?",
            a: "Tidak harus. Kasir jalan di HP, tablet, atau laptop yang sudah ada. Printer struk dan scanner barcode bisa ditambah kalau perlu.",
          },
          {
            q: "Data stok lama di Excel bisa dipindah?",
            a: "Bisa. Kirim file Excel-nya, data produk dan stok awal aku impor sebelum kasir mulai dipakai.",
          },
        ],
      },
      {
        slug: "pembukuan",
        meta: {
          title: "Sistem Pembukuan & ERP untuk Usaha mulai Rp10 juta | Adyan Rohutomo · Admos ERP",
          description:
            "Pembukuan dengan draf jurnal dari transaksi: laba rugi, neraca, arus kas. Mulai Rp10 juta untuk 1-3 cabang. ERP Finance, HR & GA per modul mulai Rp25 juta. Yogyakarta.",
        },
        wa: "Halo Adyan, aku lihat halaman pembukuan di adyan.admos.id. Mau diskusi soal rapikan pembukuan usahaku.",
        card: {
          title: "Pembukuan & ERP",
          body: "AI menyusun draf jurnal dari foto nota atau transaksi, kamu tinggal setujui, sampai laba rugi dan neraca. ERP per modul untuk Finance, HR, dan GA.",
          cta: "Lihat paket pembukuan",
        },
        hero: {
          title: "Laporan laba rugi dan arus kas rapi tanpa rekap nota tiap malam.",
          lede: "Foto nota atau catat transaksi, AI menyusun draf jurnal yang tinggal kamu setujui.",
          scope: "untuk 1-3 cabang, impor data awal dari Excel",
          cta: "Kirim 1 contoh rekap Excel via WA",
          ctaNote: "Dicek langsung oleh Adyan (5+ th Finance). Gratis sebelum ada komitmen.",
          stickyLabel: "Tanya Pembukuan via WA",
        },
        packages: [
          {
            offer: "pembukuan",
            title: "Paket Pembukuan",
            lines: [
              "AI menyusun draf jurnal dari foto nota atau transaksi, kamu tinggal setujui",
              "Laba rugi, neraca, arus kas",
              "1-3 cabang",
              "Impor data awal dari Excel",
              "1x training, 90 hari pendampingan",
              "Selesai ±4-6 minggu",
            ],
            notes: [],
          },
          {
            offer: "erp",
            title: "Paket ERP",
            lines: [
              "Finance, HR, dan GA, dibangun per modul",
              "Tiap modul langsung bisa dipakai",
              "Ikut alur dan persetujuan di kantormu",
            ],
            notes: [],
          },
        ],
        problems: [
          {
            need: "“Laporan keuangan baru jadi tiap akhir bulan”",
            fix: "Jurnal, laba rugi, neraca, dan arus kas langsung tersusun dari transaksi.",
            proof: "Contoh: Admos Accounting",
          },
          {
            need: "“Nota numpuk, diinput satu per satu”",
            fix: "Foto nota, AI bikin draf jurnalnya, kamu tinggal setujui.",
            proof: "Contoh: Admos Accounting",
          },
          {
            need: "“Finance, HR, dan GA pakai file yang beda-beda”",
            fix: "ERP yang ikut alur kantormu: keuangan, karyawan, aset, dan persetujuan dalam satu tempat.",
            proof: "Pengalaman: 5+ tahun memimpin Finance, HR, dan GA",
          },
        ],
        faq: [
          {
            q: "Bedanya dengan aplikasi akuntansi langganan?",
            a: "Aplikasi langganan punya alurnya sendiri. Sistem ini dibangun mengikuti alur usahamu, dan source code serta datanya milikmu.",
          },
          {
            q: "Data lama di Excel bisa dipindah?",
            a: "Bisa. Saldo awal, daftar akun, dan data transaksi dari Excel aku impor sebelum sistem dipakai.",
          },
          {
            q: "ERP harus dibangun sekaligus?",
            a: "Tidak. ERP dibangun per modul, misalnya Finance dulu, lalu HR dan GA. Tiap modul langsung bisa dipakai.",
          },
        ],
      },
    ],
  },
  price: {
    heading: "Yang kamu dapat",
    from: "Mulai dari",
    final:
      "Harga final aku hitung setelah lihat alur usaha kamu, dan kamu dapat penawaran tertulis per fitur sebelum ada pembayaran apa pun.",
    finalShort: "Harga final setelah penawaran tertulis per fitur.",
    allTitle: "Berlaku untuk semua paket",
    all: [
      "Penawaran tertulis per fitur sebelum bayar",
      "30% DP, 40% saat demo, 30% serah terima",
      "Source code, database & akun hosting atas nama klien",
      "Garansi bug 90 hari, perawatan opsional ±10-15%/tahun",
    ],
    riskStrip: "Estimasi tertulis sebelum bayar. DP 30%. Garansi bug 90 hari.",
    problemsTitle: "Masalah yang biasanya selesai",
    faqTitle: "Yang sering ditanya",
  },
  proof: [
    { value: "5+", label: "tahun di Finance, HR, dan GA" },
    { value: "2023-2025", label: "software engineer di Tokopedia" },
    { value: "3", label: "sistem jalan di Ummu Alfatih sejak 2025" },
    { value: "90 hari", label: "garansi bug di semua paket" },
  ],
  products: {
    title: "Produk yang aku bangun sendiri",
    intro: "Tiga produk ini aku rancang, bangun, dan jalankan sendiri dari nol sampai live.",
    visit: "Buka situsnya",
    statusLabel: "Status",
    stackLabel: "Dibuat dengan",
    items: [
      {
        slug: "admos-accounting",
        name: "Admos Accounting",
        tagline: "Pembukuan simpel untuk UMKM",
        summary:
          "Jurnal, daftar akun, aset, dan laporan keuangan di satu tempat. Foto nota, AI bikin draf jurnalnya, kamu tinggal setujui.",
        points: [
          "5 laporan keuangan setelah disimpan: laba rugi, neraca, arus kas, buku besar, neraca saldo",
          "Langganan dibayar lewat QRIS dan 14 metode lain (Duitku)",
          "3.500+ tes otomatis menjaga angka tetap benar",
        ],
        status: "Live, sudah menerima pembayaran",
        stack: ["Go", "PostgreSQL", "Next.js", "AI"],
      },
      {
        slug: "admos-laris",
        name: "Admos Laris",
        tagline: "Kasir untuk stan fashion di pameran dan bazar",
        summary:
          "Label QR untuk tiap varian, scan pakai kamera HP, bayar QRIS atau tunai, struk untuk pembeli. Penjualan tunai tetap jalan saat jaringan gedung mati, QRIS tetap butuh jaringan.",
        points: [
          "Layar kedua menghadap pembeli, update langsung selama ada jaringan",
          "Saldo dicatat sebagai buku besar yang tidak bisa diubah diam-diam",
          "Satu Akun Admos dengan Admos Accounting. Penjualan Laris langsung tercatat di pembukuan, kalau usahanya juga pakai Accounting",
        ],
        status:
          `Live. Gratis ${LARIS_PRICING.freeOrders} pesanan lunas pertama/bulan, lalu ${rupiah(LARIS_PRICING.perOrder, "id")}/pesanan (biaya QRIS ${LARIS_PRICING.qrisFee.id} dari penyedia tetap berlaku).`,
        stack: ["Go", "PostgreSQL", "Next.js PWA", "QRIS"],
      },
      {
        slug: "ringkasaja",
        name: "RingkasAja",
        tagline: "Dari chat ke resi, 30 detik",
        summary:
          "Tempel chat orderan, AI baca alamatnya, bandingkan ongkir, pesan kurir, lalu lacak paketnya. Uang pembeli tidak pernah lewat sistem.",
        points: [
          "16 status order yang diuji satu per satu",
          "Dompet dengan pembukuan double-entry",
          "Terhubung ke WhatsApp, kurir, dan pembayaran",
        ],
        status: "Beta, khusus undangan",
        stack: ["Go", "PostgreSQL", "Next.js", "WhatsApp API"],
      },
    ],
  },
  showcase: {
    title: "Ummu Alfatih: toko online, pembukuan, dan kasir bazar",
    body: "Brand busana muslimah dari Yogyakarta. Toko online (Plugo) aku bantu siapkan, pembukuannya jalan di Admos Accounting, dan kasir bazarnya sedang uji coba Admos Laris.",
    visit: "Lihat tokonya",
    testimonial: {
      quote:
        "Dulu penjualan bazar dan stok kami catat manual, rekapnya makan waktu. Sekarang toko online, pembukuan, dan kasir bazar kami tersambung, jadi laporannya lebih cepat kelihatan. Mas Adyan juga cepat bantu kalau ada kendala.",
      by: "Ummu Alfatih, brand busana muslimah, Yogyakarta",
    },
    workedAt: "Pernah kerja di: Tokopedia, Katalis AI, Solarchapter, Refactory.",
  },
  clients: {
    title: "Klien dan tempat kerja",
    intro:
      "Untuk bisnis, aku pegang sistemnya dari depan sampai belakang. Di perusahaan teknologi, bagianku backend: server, database, dan integrasi di balik layar.",
    visit: "Lihat situsnya",
    featured: [
      {
        slug: "ummu-alfatih",
        name: "Ummu Alfatih",
        role: "Toko online dan sistem bisnis",
        period: "2025 sampai sekarang",
        summary:
          "Brand busana muslimah dari Yogyakarta. Toko online (Plugo) aku bantu siapkan, pembukuannya jalan di Admos Accounting, dan kasir bazarnya sedang uji coba Admos Laris.",
        figures: [
          { value: "3", label: "sistem: toko online, pembukuan, kasir bazar" },
          { value: "2025 →", label: "masih jalan sampai sekarang" },
        ],
      },
      {
        slug: "trading-card-platform",
        name: "Platform pencarian kartu game Jepang",
        role: "Senior Backend Engineer",
        period: "2025 sampai sekarang",
        summary:
          "API pencarian inti ditulis ulang dari Laravel ke Go (20M+ req/month, puncak 2.77M req/hari). Di server 16 GB yang sama, rata-rata latensi turun dari ~80ms ke ~16ms (p95 ~200ms ke ~55ms); turun ke 2 vCPU / 4 GB memangkas biaya dari ~$159/mo ke ~$40/mo (-75%) dengan p95 harian ~92ms.",
        figures: [
          { value: "~80ms → ~16ms", label: "avg di box 16 GB" },
          { value: "~$159 → ~$40", label: "biaya server/bulan (-75%)" },
          { value: "~92ms", label: "p95 harian (2 vCPU / 4 GB)" },
        ],
      },
      {
        slug: "tokopedia",
        name: "Tokopedia",
        role: "Software Engineer, Backend (Promotion)",
        period: "2023 sampai 2025",
        summary: "Integrasi backend promosi Tokopedia dengan TikTok Shop, termasuk voucher dan gratis ongkir.",
        figures: [
          { value: "2023-2025", label: "backend Promotion" },
          { value: "ex Tokopedia", label: "integrasi TikTok Shop" },
        ],
      },
      {
        slug: "katalis",
        name: "Katalis AI",
        role: "Founding Backend Engineer",
        period: "2023 sampai 2025",
        summary: "Membangun backend dari nol untuk aplikasi AI yang membantu perusahaan mengoptimalkan konten marketing.",
        figures: [
          { value: "0 → 1", label: "backend dari nol" },
          { value: "CI/CD", label: "deploy otomatis" },
        ],
      },
      {
        slug: "wateriq",
        name: "WaterIQ",
        role: "Backend Initiator, Solarchapter",
        period: "2023",
        summary: "Sistem IoT untuk memantau air bersih di desa-desa Indonesia. Backend-nya aku bangun dari awal.",
        figures: [
          { value: "0 → 1", label: "backend dari nol" },
          { value: "IoT", label: "data sensor terjadwal" },
        ],
      },
    ],
    othersTitle: "Juga pernah mengerjakan backend untuk",
    others: [
      { name: "Lion Parcel", note: "lewat Refactory, 2022" },
      { name: "Lemonilo", note: "lewat Refactory, 2022" },
      { name: "Jaklingko", note: "lewat Refactory, 2022" },
      { name: "Work Life and Beyond", note: "aplikasi HR, 2023" },
    ],
  },
  why: {
    title: "Dulu di kursi Finance, sekarang yang membangun sistemnya",
    trustLine:
      "5+ tahun di Finance hingga VP Business, sekarang Software Engineer tahun ke-5 (ex Tokopedia). Langsung kerja dengan yang membangun sistemnya.",
    story: [
      "Sebelum menulis kode, aku kerja 5+ tahun di Finance. Naik jadi Finance Manager, lalu VP Business yang memimpin tim Finance, HR, dan General Affairs.",
      "Jadi waktu kamu bilang “stok nggak cocok” atau “laporan telat terus”, aku tahu rasanya. Aku pernah di kursi itu.",
      "Sekarang aku di tahun ke-5 sebagai software engineer, termasuk dua tahun di Tokopedia. Sistem yang aku bikin adalah sistem yang dulu aku pengen punya.",
    ],
    photoAlt: "Foto Adyan Rohutomo",
  },
  process: {
    title: "Cara kerjanya",
    steps: [
      {
        title: "Ngobrol dulu",
        body: "Ceritakan alur usahamu lewat WhatsApp atau call. Aku bantu pilah mana yang perlu dibikin dan mana yang cukup pakai aplikasi yang sudah ada.",
        tag: "Gratis",
      },
      {
        title: "Penawaran tertulis",
        body: "Daftar fitur, contoh tampilan, jadwal, dan harga per fitur. Belum ada pembayaran di tahap ini.",
        tag: "30% DP setelah penawaran disetujui",
      },
      {
        title: "Bangun",
        body: "Tiap minggu ada demo yang bisa kamu coba sendiri. Masukanmu langsung dikerjakan.",
        tag: "40% saat demo",
      },
      {
        title: "Serah terima",
        body: "Source code, database, dan akun hosting atas nama klien. Timmu diajari cara pakainya. Garansi bug 90 hari.",
        tag: "30% saat serah terima",
      },
    ],
  },
  faq: {
    title: "Yang sering ditanya",
    items: [
      {
        q: "Berapa biayanya?",
        a: `Website mulai ${rupiah(OFFERS.website.from, "id")}, kasir & stok mulai ${rupiah(OFFERS.kasir.from, "id")}, pembukuan mulai ${rupiah(OFFERS.pembukuan.from, "id")}, dan ERP mulai ${rupiah(OFFERS.erp.from, "id")}. Harga final mengikuti fitur, dan kamu dapat penawaran tertulis per fitur sebelum ada pembayaran apa pun.`,
      },
      {
        q: "Bagaimana pembayarannya?",
        a: "30% DP setelah penawaran disetujui, 40% saat demo, dan 30% saat serah terima.",
      },
      {
        q: "Source code dan data milik siapa?",
        a: "Milik klien. Source code, database, dan akun hosting dibuat atas nama usahamu, jadi kamu bebas lanjut dengan developer mana pun.",
      },
      {
        q: "Ada garansi?",
        a: "Ada. Bug yang muncul dalam 90 hari setelah serah terima diperbaiki tanpa biaya. Setelah itu tersedia perawatan opsional sekitar 10-15% dari nilai proyek per tahun.",
      },
      {
        q: "Berapa lama sampai bisa dipakai?",
        a: "Website sekitar 2 minggu, kasir & stok 3-4 minggu, pembukuan 4-6 minggu. ERP dibangun per modul, dan tiap modul langsung bisa dipakai.",
      },
      {
        q: "Bisa untuk usaha di luar Jogja?",
        a: "Bisa. Semua bisa dikerjakan online lewat WhatsApp dan Google Meet. Untuk usaha di Jogja dan sekitarnya, bisa juga ketemu langsung.",
      },
    ],
  },
  footer: {
    title: "Ceritakan kebutuhan usahamu",
    cta: "Chat Adyan via WA",
    email: "Atau email",
    visit: "Datang langsung (janjian dulu via WhatsApp)",
    hours: "Senin sampai Sabtu, 09.00 sampai 17.00",
    map: "Lokasi Admos ERP di Google Maps",
    github: "GitHub",
    linkedin: "LinkedIn",
  },
};
