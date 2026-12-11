import { NextRequest, NextResponse } from 'next/server';
import { findUserByEmail } from '@/lib/sheets';

const checkRateMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = checkRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    checkRateMap.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return false;
  }
  if (entry.count >= 10) return true;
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

    const user = await findUserByEmail(normalizeEmail(email));
    if (!user) {
      return NextResponse.json(
        { found: false, message: 'Email ini belum terdaftar atau belum memiliki kredit.' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        found: true,
        remainingCredits: user.remainingCredits,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error in /api/check-credits:', error);
    return NextResponse.json(
      { error: 'INTERNAL_ERROR', message: 'Gagal memeriksa sisa kredit.' },
      { status: 500 }
    );
  }
}
