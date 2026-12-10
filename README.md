# Revio.my.id — Web & API Backend

Platform Micro-SaaS berbasis AI untuk membantu *seller* e-commerce dan affiliator Indonesia menganalisis ulasan pembeli Shopee menjadi **Pain Points**, **Judul & Deskripsi SEO**, **5 Skrip Video Pendek**, dan **FAQ CS** dalam hitungan detik.

---

## Tech Stack

- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS + Lucide Icons
- **AI Engine:** DeepSeek API (Streaming via OpenAI-compatible SDK)
- **Database (MVP):** Google Sheets (via Google Apps Script Web App)
- **Payment Gateway:** Duitku (QRIS & Virtual Account + MD5 Signature Verification)
- **Transactional Email:** Resend
- **Hosting:** Vercel

---

## Struktur Proyek

```text
web/
├── app/
│   ├── api/
│   │   ├── analyze/route.ts          # Streaming analisis ulasan via DeepSeek
│   │   ├── verify-license/route.ts   # Validasi License Key & cek saldo kredit
│   │   ├── trial/route.ts            # Klaim 3 kredit gratis (Lead Magnet)
│   │   ├── checkout/route.ts         # Buat invoice Duitku (QRIS & VA)
│   │   └── duitku-callback/route.ts  # Webhook verifikasi pembayaran Duitku
│   ├── icon.png                      # Favicon aplikasi
│   ├── layout.tsx                    # Root layout & Google Fonts
│   └── page.tsx                      # Landing Page & Checkout Modal
├── lib/
│   ├── deepseek.ts                   # Helper streaming DeepSeek API
│   ├── duitku.ts                     # Helper invoice & verifikasi MD5 Duitku
│   ├── resend.ts                     # Helper pengiriman email License Key
│   └── sheets.ts                     # Helper baca/tulis Google Sheets
└── public/
    └── logo.png                      # Logo resmi Revio.my.id
```

---

## Menjalankan Secara Lokal

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Konfigurasi Environment Variables:**
   Buat file `.env.local` di root folder `web/` dan isi variabel berikut:
   ```env
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   NEXT_PUBLIC_APP_NAME="Revio.my.id"

   DEEPSEEK_API_KEY="sk-..."
   DEEPSEEK_BASE_URL="https://api.deepseek.com"
   DEEPSEEK_MODEL="deepseek-chat"

   GOOGLE_APPS_SCRIPT_URL="https://script.google.com/macros/s/.../exec"
   GOOGLE_APPS_SCRIPT_SECRET="your-secret"

   DUITKU_ENV="sandbox"
   DUITKU_MERCHANT_CODE="DSXXXXX"
   DUITKU_API_KEY="your-duitku-api-key"

   RESEND_API_KEY="re_..."
   RESEND_FROM_EMAIL="onboarding@resend.dev"
   ```

3. **Jalankan development server:**
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Deployment

Proyek ini di-deploy ke **Vercel**:
1. Hubungkan repository GitHub ke Vercel.
2. Masukkan seluruh variabel `.env.local` ke **Settings → Environment Variables**.
3. Pastikan `DUITKU_ENV="production"` dan `RESEND_FROM_EMAIL` menggunakan domain terverifikasi saat *live*.
