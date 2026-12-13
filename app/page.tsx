'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  Bot,
  Clock,
  Lightbulb,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  X,
  ShieldCheck,
  Loader2,
  Gift,
} from 'lucide-react';

type PreviewTab = 'pain_points' | 'seo' | 'scripts' | 'faq';
type PolicyType = 'terms' | 'privacy' | 'refund' | null;

const PREVIEW_TABS: { id: PreviewTab; label: string }[] = [
  { id: 'pain_points', label: 'Bedah Pain Points' },
  { id: 'seo', label: 'SEO & Deskripsi' },
  { id: 'scripts', label: '5 Skrip Video' },
  { id: 'faq', label: 'FAQ CS' },
];

const FAQS = [
  {
    q: 'Apakah kredit memiliki masa berlaku atau hangus?',
    a: 'Tidak. Kredit yang Anda beli berlaku selamanya (tidak ada biaya langganan bulanan) dan hanya berkurang 1 kredit setiap kali Anda melakukan analisis produk.',
  },
  {
    q: 'Apakah aman untuk akun Shopee saya?',
    a: 'Sangat aman. Ekstensi Revio.my.id berjalan langsung di browser Anda dengan mengambil maksimal 80 ulasan berkualitas secara wajar tanpa bot server atau login password Shopee.',
  },
  {
    q: 'Bagaimana cara mendapatkan License Key setelah bayar?',
    a: 'Setelah pembayaran melalui QRIS, Virtual Account, atau E-Wallet berhasil diverifikasi otomatis oleh Duitku, License Key langsung dikirim ke email Anda dalam hitungan detik.',
  },
  {
    q: 'Bisakah saya mencoba gratis sebelum membeli paket?',
    a: 'Bisa! Anda bisa langsung klaim 3 Kredit Gratis di halaman ini cukup dengan memasukkan alamat email aktif Anda.',
  },
];

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState<PreviewTab>('pain_points');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [policyModal, setPolicyModal] = useState<PolicyType>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('payment') === 'success') {
        setPaymentSuccess(true);
      }
    }
  }, []);

  const [checkoutPkg, setCheckoutPkg] = useState<{
    id: 'starter' | 'medium' | 'extra';
    name: string;
    price: string;
  } | null>(null);
  const [checkoutEmail, setCheckoutEmail] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountLabel: string;
    finalAmount: number;
  } | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState('');
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [pendingOrder, setPendingOrder] = useState<{
    orderId: string;
    packageName: string;
    amount: number;
    paymentUrl: string;
  } | null>(null);

  // Check Credits Modal State
  const [checkModalOpen, setCheckModalOpen] = useState(false);
  const [checkEmail, setCheckEmail] = useState('');
  const [checkLoading, setCheckLoading] = useState(false);
  const [checkResult, setCheckResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [trialEmail, setTrialEmail] = useState('');
  const [trialLoading, setTrialLoading] = useState(false);
  const [trialMessage, setTrialMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function handleCheckCredits(e: React.FormEvent) {
    e.preventDefault();
    setCheckLoading(true);
    setCheckResult(null);
    try {
      const res = await fetch('/api/check-credits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: checkEmail }),
      });
      const data = await res.json();
      if (!res.ok || !data.found) {
        setCheckResult({ type: 'error', text: data.message || 'Email belum terdaftar.' });
        return;
      }
      setCheckResult({
        type: 'success',
        text: `Sisa kredit Anda saat ini: ${data.remainingCredits} Kredit.`,
      });
    } catch {
      setCheckResult({ type: 'error', text: 'Terjadi kesalahan jaringan.' });
    } finally {
      setCheckLoading(false);
    }
  }

  async function handleApplyPromo() {
    if (!checkoutPkg || !promoInput.trim()) return;
    setPromoLoading(true);
    setPromoError('');
    try {
      const res = await fetch('/api/promo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packageId: checkoutPkg.id, promoCode: promoInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setAppliedPromo(null);
        setPromoError(data.message || 'Kode promo tidak valid.');
        return;
      }
      setAppliedPromo({
        code: data.code,
        discountLabel: data.discountLabel,
        finalAmount: data.finalAmount,
      });
    } catch {
      setPromoError('Gagal memeriksa kode promo.');
    } finally {
      setPromoLoading(false);
    }
  }

  async function submitCheckout(forceNew = false) {
    if (!checkoutPkg) return;
    setCheckoutLoading(true);
    setCheckoutError('');

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: checkoutEmail,
          packageId: checkoutPkg.id,
          promoCode: appliedPromo?.code,
          forceNew,
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data.pendingOrder) {
        setPendingOrder(data.pendingOrder);
        return;
      }
      if (!res.ok) {
        setCheckoutError(data.message || 'Gagal memproses checkout.');
        return;
      }
      window.location.href = data.paymentUrl;
    } catch {
      setCheckoutError('Terjadi kesalahan jaringan. Silakan coba lagi.');
    } finally {
      setCheckoutLoading(false);
    }
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    await submitCheckout(false);
  }

  async function handleTrial(e: React.FormEvent) {
    e.preventDefault();
    setTrialLoading(true);
    setTrialMessage(null);

    try {
      const res = await fetch('/api/trial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trialEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTrialMessage({ type: 'error', text: data.message || 'Gagal mengklaim kredit gratis.' });
        return;
      }
      setTrialMessage({ type: 'success', text: data.message });
      setTrialEmail('');
    } catch {
      setTrialMessage({ type: 'error', text: 'Terjadi kesalahan jaringan.' });
    } finally {
      setTrialLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <a href="#" className="font-extrabold text-xl tracking-tight text-slate-900 flex items-center gap-2">
            <img src="/logo.png" alt="Revio.my.id" className="w-8 h-8 rounded-lg object-cover" />
            Revio.my.id
            <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
              Web v1.0.0
            </span>
          </a>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#cara-kerja" className="hover:text-slate-900 transition">Cara Kerja</a>
            <a href="#fitur" className="hover:text-slate-900 transition">Fitur</a>
            <a href="#harga" className="hover:text-slate-900 transition">Harga</a>
            <a href="#faq" className="hover:text-slate-900 transition">FAQ</a>
            <button
              onClick={() => {
                setCheckModalOpen(true);
                setCheckResult(null);
              }}
              className="hover:text-orange-600 transition font-semibold"
            >
              Cek Kredit
            </button>
          </nav>
          <a
            href="#harga"
            className="bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition"
          >
            Mulai Sekarang
          </a>
        </div>
      </header>

      <main className="flex-1">
        {paymentSuccess && (
          <div className="bg-green-50 border-b border-green-200 px-4 py-3">
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-4 text-sm text-green-800">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                Pembayaran berhasil! Silakan cek inbox email Anda untuk melihat License Key &amp; saldo kredit terbaru.
              </div>
              <button onClick={() => setPaymentSuccess(false)} className="text-green-700 hover:text-green-900">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        {/* Hero Section */}
        <section className="py-16 md:py-24 bg-white">
          <div className="max-w-5xl mx-auto px-4 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-xs md:text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              Khusus Seller Shopee &amp; Affiliator
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900 max-w-3xl mx-auto leading-tight">
              Ubah Ulasan Kompetitor Jadi{' '}
              <span className="text-orange-600">Skrip Video &amp; Deskripsi Jualan</span> dalam 1 Klik
            </h1>
            <p className="mt-5 text-base md:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Berhenti menebak-nebak kemauan pembeli. Revio.my.id menyaring ratusan ulasan asli Shopee menjadi
              bedah kelemahan kompetitor, deskripsi SEO anti-ragu, 5 skrip video pendek, dan FAQ CS siap pakai.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href="#trial"
                className="w-full sm:w-auto bg-orange-600 hover:bg-orange-700 text-white font-semibold px-6 py-3.5 rounded-xl shadow-sm transition flex items-center justify-center gap-2"
              >
                <Gift className="w-4 h-4" />
                Coba 3 Kredit Gratis
              </a>
              <a
                href="https://chromewebstore.google.com/detail/paomboanchbladamdaaljkiidhbhdgfl"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white font-semibold px-6 py-3.5 rounded-xl transition flex items-center justify-center gap-2"
              >
                Install Ekstensi Chrome
              </a>
              <a
                href="#fitur"
                className="w-full sm:w-auto bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold px-6 py-3.5 rounded-xl transition"
              >
                Lihat Contoh Hasil
              </a>
            </div>
            <p className="mt-4 text-xs md:text-sm text-slate-500 font-medium">
              QRIS &amp; VA • Tanpa Langganan • Kredit Tidak Hangus
            </p>
          </div>
        </section>

        {/* Problem Section */}
        <section className="py-16 bg-slate-50 border-y border-slate-200">
          <div className="max-w-5xl mx-auto px-4">
            <h2 className="text-2xl md:text-3xl font-bold text-center text-slate-900 mb-10">
              Kenapa Riset Manual &amp; AI Biasa Kurang Efektif?
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-4">
                  <Bot className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 mb-2">AI Biasa Terlalu Generik</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Prompt biasa hanya menghasilkan kalimat klise karena tidak membaca keluhan nyata pembeli di lapangan.
                </p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-4">
                  <Clock className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 mb-2">Capek Riset Manual</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Membaca ratusan ulasan bintang 1–3 satu per satu hanya untuk mencari celah kompetitor memakan waktu berjam-jam.
                </p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-4">
                  <Lightbulb className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 mb-2">Kehabisan Ide Hook</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Sulit membuat hook 3 detik pertama yang langsung menampar masalah calon pembeli di TikTok &amp; Shopee Video.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Cara Kerja */}
        <section id="cara-kerja" className="py-16 bg-white">
          <div className="max-w-5xl mx-auto px-4">
            <h2 className="text-2xl md:text-3xl font-bold text-center text-slate-900 mb-12">
              Cara Kerja dalam 3 Langkah Simpel
            </h2>
            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  num: '01',
                  title: 'Buka Halaman Produk Shopee',
                  desc: 'Pilih produk kompetitor atau produk yang ingin Anda promosikan di browser Chrome.',
                },
                {
                  num: '02',
                  title: 'Klik Ekstensi Revio.my.id',
                  desc: 'Ekstensi otomatis mengambil & menyaring ulasan berkualitas di lokal tanpa risiko blokir.',
                },
                {
                  num: '03',
                  title: 'Terima 4 Aset Jualan Instan',
                  desc: 'Langsung dapatkan Pain Points, Deskripsi SEO, 5 Skrip Video, dan FAQ CS siap copy-paste.',
                },
              ].map((step) => (
                <div key={step.num} className="relative p-6 rounded-2xl border border-slate-200 bg-slate-50/50">
                  <div className="text-3xl font-extrabold text-orange-600 mb-3">{step.num}</div>
                  <h3 className="font-bold text-lg text-slate-900 mb-2">{step.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Preview */}
        <section id="fitur" className="py-16 bg-slate-50 border-y border-slate-200">
          <div className="max-w-4xl mx-auto px-4">
            <h2 className="text-2xl md:text-3xl font-bold text-center text-slate-900 mb-3">
              Contoh Output Analisis AI
            </h2>
            <p className="text-center text-slate-600 text-sm md:text-base mb-8">
              Studi kasus: <em>Sepatu Sneakers Pria Breathable Anti Slip</em>
            </p>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="flex flex-wrap border-b border-slate-200 bg-slate-50 p-2 gap-1">
                {PREVIEW_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs md:text-sm font-semibold transition ${activeTab === tab.id
                      ? 'bg-orange-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-200/60'
                      }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-6 text-sm leading-relaxed text-slate-700 space-y-4">
                {activeTab === 'pain_points' && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-red-50 border border-red-100">
                      <h4 className="font-bold text-red-700 flex items-center gap-2 mb-2">
                        <AlertTriangle className="w-4 h-4" /> Kelemahan Kompetitor (Bintang 1–3)
                      </h4>
                      <ul className="list-disc list-inside space-y-1 text-red-900">
                        <li>Ukuran lebih kecil dari standar lokal (banyak pembeli salah pilih size).</li>
                        <li>Sol terasa keras jika dipakai jalan kaki lebih dari 2 jam.</li>
                        <li>Lem di bagian ujung depan kurang rapi pada beberapa unit.</li>
                      </ul>
                    </div>
                    <div className="p-4 rounded-xl bg-green-50 border border-green-100">
                      <h4 className="font-bold text-green-700 flex items-center gap-2 mb-2">
                        <CheckCircle2 className="w-4 h-4" /> Nilai Jual Utama (Bintang 5)
                      </h4>
                      <ul className="list-disc list-inside space-y-1 text-green-900">
                        <li>Sirkulasi udara mesh sangat adem, kaki tidak mudah berkeringat.</li>
                        <li>Desain kasual mudah dipadukan dengan celana jeans maupun chino.</li>
                      </ul>
                    </div>
                  </div>
                )}

                {activeTab === 'seo' && (
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-bold text-slate-900 mb-2">3 Opsi Judul SEO</h4>
                      <ol className="list-decimal list-inside space-y-1 text-slate-700">
                        <li>Sepatu Sneakers Pria Breathable Empuk Anti Slip Kasual Kerja &amp; Kuliah</li>
                        <li>Sneakers Pria Mesh Adem Ringan Sol Empuk Nyaman Jalan Jauh</li>
                        <li>Sepatu Kasual Pria Anti Licin Desain Modern Nyaman Seharian</li>
                      </ol>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <h4 className="font-bold text-slate-900 mb-1">Deskripsi Produk &quot;Anti-Ragu&quot;</h4>
                      <p>
                        <strong>Capek beli sepatu yang bikin kaki lecet dan ukurannya kekecilan?</strong> Kini hadir
                        sneakers dengan <em>insole memory foam</em> empuk dan panduan ukuran CM akurat agar pas di kaki
                        sejak pemakaian pertama...
                      </p>
                    </div>
                  </div>
                )}

                {activeTab === 'scripts' && (
                  <div className="space-y-3">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-slate-900 mb-1">Skrip 1: Menyindir Masalah Umum</div>
                      <p><strong>Hook (0–3 detik):</strong> &quot;Jangan beli sneakers murah kalau ujung-ujungnya bikin tumit lecet pas jalan jauh!&quot;</p>
                      <p><strong>Isi:</strong> &quot;Lihat bedanya sol empuk ini, lentur ditekuk dan sirkulasi udaranya bikin kaki tetap adem seharian.&quot;</p>
                      <p><strong>CTA:</strong> &quot;Cek keranjang kuning sekarang mumpung stok size lengkap!&quot;</p>
                    </div>
                  </div>
                )}

                {activeTab === 'faq' && (
                  <div className="space-y-3">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <p className="font-bold text-slate-900">Q: Kak, ini ukurannya normal atau harus naik size?</p>
                      <p className="mt-1 text-slate-700">
                        <strong>A:</strong> Halo Kak! Untuk model ini disarankan ukur panjang telapak kaki dalam CM ya.
                        Jika kaki Kakak tipe lebar, boleh naik 1 size agar lebih nyaman dipakai seharian.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Lead Magnet: 3 Kredit Gratis */}
        <section id="trial" className="py-14 bg-orange-600 text-white">
          <div className="max-w-3xl mx-auto px-4 text-center">
            <h2 className="text-2xl md:text-3xl font-bold mb-2">Mau Coba Dulu? Klaim 3 Kredit Gratis!</h2>
            <p className="text-orange-100 text-sm md:text-base mb-6">
              Masukkan email aktif Anda. License Key dengan 3 kredit gratis langsung kami kirim ke inbox Anda.
            </p>
            <form onSubmit={handleTrial} className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
              <input
                type="email"
                required
                placeholder="emailanda@gmail.com"
                value={trialEmail}
                onChange={(e) => setTrialEmail(e.target.value)}
                className="flex-1 px-4 py-3 rounded-xl text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-300"
              />
              <button
                type="submit"
                disabled={trialLoading}
                className="bg-slate-900 hover:bg-slate-800 text-white font-semibold px-6 py-3 rounded-xl transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {trialLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                Kirim License Key
              </button>
            </form>
            {trialMessage && (
              <p
                className={`mt-3 text-sm font-medium ${trialMessage.type === 'success' ? 'text-white' : 'text-yellow-200'
                  }`}
              >
                {trialMessage.text}
              </p>
            )}
          </div>
        </section>

        {/* Pricing Section */}
        <section id="harga" className="py-16 bg-white">
          <div className="max-w-5xl mx-auto px-4">
            <h2 className="text-2xl md:text-3xl font-bold text-center text-slate-900 mb-3">
              Harga Simpel, Bayar Sekali Pakai Selamanya
            </h2>
            <p className="text-center text-slate-600 text-sm md:text-base mb-10">
              Tanpa langganan bulanan. 1 Kredit = 1 Analisis Produk Lengkap.
            </p>

            <div className="grid md:grid-cols-3 gap-6">
              {/* Starter */}
              <div className="p-6 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-lg text-slate-900">Paket Starter</h3>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-slate-900">Rp15.000</span>
                    <span className="text-sm text-slate-500">/ 5 Kredit</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">Rp3.000 per analisis produk</p>
                  <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600" /> 5 Kredit Analisis Produk
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600" /> Kredit Berlaku Selamanya
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600" /> 4 Aset Marketing Lengkap
                    </li>
                  </ul>
                </div>
                <button
                  onClick={() =>
                    setCheckoutPkg({ id: 'starter', name: 'Paket Starter (5 Kredit)', price: 'Rp15.000' })
                  }
                  className="mt-8 w-full py-3 rounded-xl border border-slate-300 hover:bg-slate-50 font-semibold text-slate-900 transition"
                >
                  Beli Paket Sekarang
                </button>
              </div>

              {/* Medium */}
              <div className="p-6 rounded-2xl border-2 border-orange-600 bg-white shadow-sm relative flex flex-col justify-between">
                <span className="absolute -top-3 right-6 bg-orange-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                  Paling Laris • Hemat 17%
                </span>
                <div>
                  <h3 className="font-bold text-lg text-slate-900">Paket Medium</h3>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-slate-900">Rp30.000</span>
                    <span className="text-sm text-slate-500">/ 12 Kredit</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">Rp2.500 per analisis produk</p>
                  <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600" /> 12 Kredit Analisis Produk
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600" /> Kredit Berlaku Selamanya
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600" /> 4 Aset Marketing Lengkap
                    </li>
                  </ul>
                </div>
                <button
                  onClick={() =>
                    setCheckoutPkg({ id: 'medium', name: 'Paket Medium (12 Kredit)', price: 'Rp30.000' })
                  }
                  className="mt-8 w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 font-semibold text-white transition"
                >
                  Beli Paket Sekarang
                </button>
              </div>

              {/* Extra */}
              <div className="p-6 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-lg text-slate-900">Paket Extra</h3>
                    <span className="text-xs font-semibold text-orange-700 bg-orange-50 px-2.5 py-0.5 rounded-full">
                      Hemat 22%
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-slate-900">Rp70.000</span>
                    <span className="text-sm text-slate-500">/ 30 Kredit</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">Rp2.333 per analisis produk</p>
                  <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600" /> 30 Kredit Analisis Produk
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600" /> Kredit Berlaku Selamanya
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600" /> 4 Aset Marketing Lengkap
                    </li>
                  </ul>
                </div>
                <button
                  onClick={() =>
                    setCheckoutPkg({ id: 'extra', name: 'Paket Extra (30 Kredit)', price: 'Rp70.000' })
                  }
                  className="mt-8 w-full py-3 rounded-xl border border-slate-300 hover:bg-slate-50 font-semibold text-slate-900 transition"
                >
                  Beli Paket Sekarang
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-16 bg-slate-50 border-t border-slate-200">
          <div className="max-w-3xl mx-auto px-4">
            <h2 className="text-2xl md:text-3xl font-bold text-center text-slate-900 mb-8">
              Pertanyaan yang Sering Diajukan
            </h2>
            <div className="space-y-3">
              {FAQS.map((item, idx) => (
                <div key={idx} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full px-5 py-4 text-left font-semibold text-slate-900 flex items-center justify-between text-sm md:text-base"
                  >
                    {item.q}
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 transition-transform ${openFaq === idx ? 'rotate-180' : ''
                        }`}
                    />
                  </button>
                  {openFaq === idx && (
                    <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">{item.a}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 py-12">
        <div className="max-w-5xl mx-auto px-4 grid md:grid-cols-3 gap-8 text-sm">
          <div>
            <div className="font-extrabold text-lg text-white mb-2">Revio.my.id</div>
            <p className="text-slate-400 leading-relaxed">
              Layanan perangkat lunak digital berbasis AI untuk membantu seller e-commerce dan affiliator Indonesia
              meriset ulasan produk secara otomatis.
            </p>
          </div>
          <div>
            <div className="font-bold text-white mb-2">Kontak Resmi</div>
            <ul className="space-y-1.5 text-slate-400">
              <li>
                Email:{' '}
                <a href="mailto:rezabagussaputrait@gmail.com" className="hover:text-white underline transition">
                  rezabagussaputrait@gmail.com
                </a>
              </li>
              <li>
                WhatsApp:{' '}
                <a
                  href="https://wa.me/6281331739568"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white underline transition"
                >
                  +62 813-3173-9568
                </a>
              </li>
              <li>Jam Operasional: Senin–Jumat, 09.00–17.00 WIB</li>
            </ul>
          </div>
          <div>
            <div className="font-bold text-white mb-2">Kebijakan</div>
            <ul className="space-y-1.5 text-slate-400">
              <li>
                <button onClick={() => setPolicyModal('terms')} className="hover:text-white transition">
                  Syarat &amp; Ketentuan
                </button>
              </li>
              <li>
                <button onClick={() => setPolicyModal('privacy')} className="hover:text-white transition">
                  Kebijakan Privasi
                </button>
              </li>
              <li>
                <button onClick={() => setPolicyModal('refund')} className="hover:text-white transition">
                  Kebijakan Pengembalian Dana
                </button>
              </li>
            </ul>
          </div>
        </div>
      </footer>

      {/* Checkout Modal */}
      {checkoutPkg && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative">
            <button
              onClick={() => {
                setCheckoutPkg(null);
                setAppliedPromo(null);
                setPromoInput('');
                setPromoError('');
                setPendingOrder(null);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Konfirmasi Pembelian</h3>
            <p className="text-sm text-slate-600 mb-4">
              {checkoutPkg.name} —{' '}
              {appliedPromo ? (
                <>
                  <span className="line-through text-slate-400 mr-1.5">{checkoutPkg.price}</span>
                  <strong className="text-orange-600">
                    Rp{appliedPromo.finalAmount.toLocaleString('id-ID')}
                  </strong>
                </>
              ) : (
                <strong>{checkoutPkg.price}</strong>
              )}
            </p>
            <form onSubmit={handleCheckout} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Alamat Email</label>
                <input
                  type="email"
                  required
                  placeholder="seller@gmail.com"
                  value={checkoutEmail}
                  onChange={(e) => setCheckoutEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <p className="mt-1 text-xs text-slate-500">License Key akan dikirim ke email ini.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Kode Promo (Opsional)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Contoh: LAUNCH20"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    disabled={promoLoading || !promoInput.trim()}
                    className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50"
                  >
                    {promoLoading ? '...' : 'Pakai'}
                  </button>
                </div>
                {appliedPromo && (
                  <p className="mt-1 text-xs text-green-600 font-medium">
                    ✓ Kode {appliedPromo.code} aktif ({appliedPromo.discountLabel})
                  </p>
                )}
                {promoError && <p className="mt-1 text-xs text-red-600 font-medium">{promoError}</p>}
              </div>
              <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                Metode Pembayaran: <strong className="text-slate-900">QRIS</strong> (Semua E-Wallet &amp; M-Banking)
              </div>
              {checkoutError && <p className="text-xs text-red-600 font-medium">{checkoutError}</p>}
              {pendingOrder ? (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5">
                  <p className="text-xs text-amber-900 font-medium">
                    Anda masih memiliki transaksi tertunda untuk <strong>{pendingOrder.packageName}</strong> (
                    <strong>Rp{pendingOrder.amount.toLocaleString('id-ID')}</strong>).
                  </p>
                  <div className="flex flex-col gap-2">
                    <a
                      href={pendingOrder.paymentUrl}
                      className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs text-center transition"
                    >
                      Lanjutkan Pembayaran (Rp{pendingOrder.amount.toLocaleString('id-ID')})
                    </a>
                    <button
                      type="button"
                      disabled={checkoutLoading}
                      onClick={() => submitCheckout(true)}
                      className="w-full py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition disabled:opacity-60"
                    >
                      {checkoutLoading ? 'Memproses...' : 'Buat Order Baru (Tutup Order Lama)'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={checkoutLoading}
                  className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {checkoutLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  Lanjut ke Pembayaran (Duitku)
                </button>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Check Credits Modal */}
      {checkModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative">
            <button
              onClick={() => setCheckModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Cek Sisa Kredit</h3>
            <p className="text-sm text-slate-600 mb-4">
              Masukkan email yang Anda gunakan saat mendaftar atau membeli paket.
            </p>
            <form onSubmit={handleCheckCredits} className="space-y-4">
              <input
                type="email"
                required
                placeholder="emailanda@gmail.com"
                value={checkEmail}
                onChange={(e) => setCheckEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              {checkResult && (
                <p
                  className={`text-sm font-medium ${
                    checkResult.type === 'success' ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {checkResult.text}
                </p>
              )}
              <button
                type="submit"
                disabled={checkLoading}
                className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {checkLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                Cek Sekarang
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Policy Modal */}
      {policyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl relative max-h-[80vh] overflow-y-auto">
            <button
              onClick={() => setPolicyModal(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-900 mb-3">
              {policyModal === 'terms' && 'Syarat & Ketentuan'}
              {policyModal === 'privacy' && 'Kebijakan Privasi'}
              {policyModal === 'refund' && 'Kebijakan Pengembalian Dana'}
            </h3>
            <div className="text-sm text-slate-600 space-y-3 leading-relaxed">
              {policyModal === 'terms' && (
                <p>
                  Layanan Revio.my.id menyediakan alat bantu analisis ulasan produk berbasis AI. Pengguna dilarang
                  menyalahgunakan License Key atau melakukan aktivitas yang melanggar hukum yang berlaku di Indonesia.
                </p>
              )}
              {policyModal === 'privacy' && (
                <p>
                  Kami hanya mengumpulkan alamat email Anda untuk keperluan pengiriman License Key dan pencatatan saldo
                  kredit. Kami tidak pernah menjual atau membagikan data email Anda kepada pihak ketiga.
                </p>
              )}
              {policyModal === 'refund' && (
                <p>
                  Karena produk berupa layanan digital (kredit analisis), pembelian yang sudah berhasil diproses tidak
                  dapat dibatalkan, kecuali terjadi kegagalan sistem dari pihak kami sehingga kredit tidak masuk dalam
                  1x24 jam.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
