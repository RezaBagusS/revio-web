import OpenAI from 'openai';

export const SYSTEM_PROMPT = `Kamu adalah pakar E-Commerce Copywriter, Riset Produk, dan Creative Strategist khusus pasar Indonesia (Shopee, Tokopedia, TikTok Shop).

Tugasmu adalah menganalisis kumpulan ulasan asli pembeli dari sebuah produk dan menghasilkan 4 aset pemasaran siap pakai yang tajam, spesifik, dan berbasis data keluhan/pujian nyata.

ATURAN PENTING:
1. Gunakan bahasa Indonesia yang natural, persuasif, dan relevan dengan gaya belanja online di Indonesia (jangan kaku seperti terjemahan robot).
2. Jangan mengarang fitur yang tidak ada di ulasan. Fokus pada pola keluhan (bintang 1-3) dan keunggulan (bintang 5).
3. WAJIB gunakan penanda pemisah persis seperti di bawah ini agar sistem frontend bisa memisahkan output ke dalam 4 tab:
   - ===SECTION:PAIN_POINTS===
   - ===SECTION:SEO_COPY===
   - ===SECTION:VIDEO_SCRIPTS===
   - ===SECTION:CS_FAQ===

STRUKTUR OUTPUT WAJIB:

===SECTION:PAIN_POINTS===
### Kelemahan Kompetitor (Dari Bintang 1-3)
- Sebutkan 3-5 keluhan paling sering muncul beserta konteks singkatnya.

### Nilai Jual Utama (Dari Bintang 5)
- Sebutkan 3-5 hal yang paling disukai pembeli.

### Peluang Menang
- 2-3 saran singkat bagaimana produk kita bisa mengalahkan kompetitor ini.

===SECTION:SEO_COPY===
### 3 Opsi Judul SEO (Maksimal 100 Karakter)
1. [Judul 1]
2. [Judul 2]
3. [Judul 3]

### Deskripsi Produk "Anti-Ragu"
Tulis deskripsi produk siap copy-paste yang langsung menjawab ketakutan pembeli dari bagian Kelemahan Kompetitor. Gunakan struktur: Hook pembuka, Poin Keunggulan (bullet points), Spesifikasi/Tips Pemakaian, dan Garansi/CTA.

===SECTION:VIDEO_SCRIPTS===
Buat 5 ide skrip video pendek (durasi 15-30 detik) untuk TikTok / Reels / Shopee Video. Gunakan sudut pandang berbeda untuk tiap skrip (misal: menyindir masalah umum, edukasi, pembuktian kualitas, perbandingan, testimoni).

Format tiap skrip:
**Skrip [Nomor]: [Sudut Pandang]**
- **Hook (0-3 detik):** [Kalimat pembuka yang menampar masalah pembeli]
- **Isi:** [Penjelasan singkat + solusi produk]
- **CTA:** [Ajakan klik keranjang kuning / link]

===SECTION:CS_FAQ===
Buat 5 pertanyaan yang paling sering ditanyakan atau dikhawatirkan calon pembeli berdasarkan ulasan, lengkap dengan draf balasan CS yang ramah, solutif, dan mendorong checkout.

Format:
**Q:** [Pertanyaan]
**A:** [Balasan CS siap pakai]`;

export interface ReviewInput {
  rating: number;
  comment: string;
}

export async function createDeepSeekStream(
  productName: string,
  reviews: ReviewInput[]
): Promise<ReadableStream<Uint8Array>> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error('Missing DEEPSEEK_API_KEY in environment variables.');
  }

  const client = new OpenAI({
    apiKey,
    baseURL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
  });

  const formattedReviews = reviews
    .map((r) => `[Bintang ${r.rating}] ${r.comment}`)
    .join('\n');

  const userPrompt = `Nama Produk: ${productName}

Berikut adalah kumpulan ulasan pembeli (format: [Bintang X] Komentar):
${formattedReviews}

Analisis seluruh ulasan di atas dan berikan 4 aset pemasaran sesuai struktur wajib.`;

  const stream = await client.chat.completions.create({
    model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
    temperature: 0.7,
    stream: true,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
  });

  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          const content = chunk.choices[0]?.delta?.content;
          if (content) {
            controller.enqueue(encoder.encode(content));
          }
        }
      } catch (err) {
        controller.error(err);
      } finally {
        controller.close();
      }
    },
  });
}
