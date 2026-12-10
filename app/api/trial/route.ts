import { NextRequest, NextResponse } from 'next/server';
import { createUser, findUserByEmail, generateLicenseKey } from '@/lib/sheets';
import { sendLicenseEmail } from '@/lib/resend';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email } = body as { email?: string };

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'INVALID_EMAIL', message: 'Masukkan alamat email yang valid.' },
        { status: 400 }
      );
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        {
          error: 'ALREADY_CLAIMED',
          message: 'Email ini sudah pernah mengklaim kredit gratis.',
        },
        { status: 409 }
      );
    }

    const licenseKey = generateLicenseKey();
    const trialCredits = 3;

    await sendLicenseEmail({
      to: email,
      licenseKey,
      creditsAdded: trialCredits,
      totalCredits: trialCredits,
      isTrial: true,
    });

    await createUser(licenseKey, email, trialCredits);

    return NextResponse.json(
      {
        success: true,
        message: 'License Key dengan 3 kredit gratis telah dikirim ke email Anda.',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error in /api/trial:', error);
    return NextResponse.json(
      { error: 'INTERNAL_ERROR', message: 'Gagal memproses klaim kredit gratis.' },
      { status: 500 }
    );
  }
}
