import Link from 'next/link';

export const metadata = {
  title: 'Kebijakan Privasi — Revio.my.id',
  description: 'Kebijakan Privasi layanan web dan ekstensi Chrome Revio.my.id.',
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-14 px-4">
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
        <Link href="/" className="text-sm font-semibold text-orange-600 hover:underline">
          ← Kembali ke Beranda
        </Link>

        <h1 className="text-3xl font-extrabold text-slate-900 mt-4 mb-2">Kebijakan Privasi</h1>
        <p className="text-xs text-slate-500 mb-8">Terakhir diperbarui: 11 Desember 2026</p>

        <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
          <section>
            <h2 className="font-bold text-base text-slate-900 mb-1.5">1. Data yang Kami Kumpulkan</h2>
            <p>
              <strong>Revio.my.id</strong> hanya mengumpulkan alamat email Anda saat mendaftar kredit gratis atau
              melakukan pembelian paket kredit untuk keperluan pengiriman <em>License Key</em> dan pencatatan saldo
              kredit.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-base text-slate-900 mb-1.5">2. Penggunaan Ekstensi Chrome</h2>
            <p>
              Ekstensi Chrome Revio.my.id hanya membaca judul produk dan teks ulasan publik pada halaman produk Shopee
              yang sedang Anda buka ketika Anda menekan tombol analisis. Kami tidak mengumpulkan riwayat penjelajahan,
              kata sandi, atau data pribadi akun Shopee Anda.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-base text-slate-900 mb-1.5">3. Penyimpanan &amp; Keamanan Data</h2>
            <p>
              <em>License Key</em> dan hasil analisis terakhir disimpan secara lokal di browser Anda (
              <code>chrome.storage.local</code>). Kami tidak pernah menjual, menyewakan, atau membagikan data email Anda
              kepada pihak ketiga.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-base text-slate-900 mb-1.5">4. Kontak</h2>
            <p>
              Jika ada pertanyaan mengenai kebijakan privasi ini, hubungi kami melalui email{' '}
              <a href="mailto:rezabagussaputrait@gmail.com" className="text-orange-600 underline">
                rezabagussaputrait@gmail.com
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
