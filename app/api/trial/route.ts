import { NextRequest, NextResponse } from 'next/server';
import { createUser, findUserByEmail, generateLicenseKey } from '@/lib/sheets';
import { sendLicenseEmail } from '@/lib/resend';

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'throwawaymail.com',
  'temp-mail.org',
  'getnada.com',
  'mohmal.com',
  'maildrop.cc',
]);

const trialRateMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = trialRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    trialRateMap.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return false;
  }
  if (entry.count >= 3) return true;
  entry.count += 1;
  return false;
}

function normalizeEmail(raw: string): string {
  const [local, domain] = raw.trim().toLowerCase().split('@');
  if (!local || !domain) return raw.trim().toLowerCase();
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    const cleanLocal = local.split('+')[0].replace(/\./g, '');
    return `${cleanLocal}@gmail.com`;
  }
  return `${local.split('+')[0]}@${domain}`;
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: 'RATE_LIMITED', message: 'Terlalu banyak percobaan. Silakan coba lagi nanti.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { email } = body as { email?: string };

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'INVALID_EMAIL', message: 'Masukkan alamat email yang valid.' },
        { status: 400 }
      );
    }

    const domain = email.trim().toLowerCase().split('@')[1];
    if (DISPOSABLE_DOMAINS.has(domain)) {
      return NextResponse.json(
        { error: 'DISPOSABLE_EMAIL', message: 'Gunakan alamat email permanen (bukan temp-mail).' },
        { status: 400 }
      );
    }

    const canonicalEmail = normalizeEmail(email);
    const existing = await findUserByEmail(canonicalEmail);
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
      to: email.trim(),
      licenseKey,
      creditsAdded: trialCredits,
      totalCredits: trialCredits,
      isTrial: true,
    });

    await createUser(licenseKey, canonicalEmail, trialCredits);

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
