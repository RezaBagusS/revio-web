import { Resend } from 'resend';

export async function sendLicenseEmail(params: {
  to: string;
  licenseKey: string;
  creditsAdded: number;
  totalCredits: number;
  isTrial?: boolean;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'noreply@revio.id';

  if (!apiKey) {
    console.warn('RESEND_API_KEY is not set; skipping email delivery.');
    return;
  }

  const resend = new Resend(apiKey);
  const subject = params.isTrial
    ? `[Revio.id] 3 Kredit Gratis & License Key Anda: ${params.licenseKey}`
    : `[Revio.id] Pembayaran Berhasil! License Key Anda: ${params.licenseKey}`;

  const { error } = await resend.emails.send({
    from: `Revio.id <${fromEmail}>`,
    to: params.to,
    subject,
    html: `
      <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
        <h2 style="color: #ea580c;">Terima kasih telah menggunakan Revio.id!</h2>
        <p>${
          params.isTrial
            ? 'Berikut adalah License Key gratis Anda dengan saldo <strong>3 Kredit</strong>:'
            : `Pembayaran Anda telah kami terima. Saldo kredit Anda bertambah <strong>${params.creditsAdded} Kredit</strong>.`
        }</p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0; text-align: center;">
          <div style="font-size: 12px; color: #64748b; margin-bottom: 4px;">LICENSE KEY ANDA</div>
          <div style="font-size: 24px; font-weight: bold; letter-spacing: 2px; color: #0f172a;">${params.licenseKey}</div>
          <div style="font-size: 13px; color: #16a34a; margin-top: 8px;">Total Saldo Kredit: <strong>${params.totalCredits} Kredit</strong></div>
        </div>
        <p style="font-size: 14px; color: #475569;">
          <strong>Cara Menggunakan:</strong><br/>
          1. Buka ekstensi Chrome <strong>Revio.id</strong>.<br/>
          2. Masukkan License Key di atas dan klik <em>Aktifkan Lisensi</em>.<br/>
          3. Buka halaman produk Shopee mana saja lalu klik <em>Analisis & Buat Skrip</em>.
        </p>
      </div>
    `,
  });

  if (error) {
    console.error('Resend error:', error);
    throw new Error(error.message || 'Gagal mengirim email via Resend.');
  }
}
