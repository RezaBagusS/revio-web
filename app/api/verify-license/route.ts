import { NextRequest, NextResponse } from 'next/server';
import { findUserByLicenseKey } from '@/lib/sheets';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': process.env.CHROME_EXTENSION_ORIGIN || '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const verifyRateMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = verifyRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    verifyRateMap.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return false;
  }
  if (entry.count >= 10) return true;
  entry.count += 1;
  return false;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { valid: false, error: 'RATE_LIMITED', message: 'Terlalu banyak percobaan. Coba lagi nanti.' },
        { status: 429, headers: CORS_HEADERS }
      );
    }
    const body = await req.json();
    const { licenseKey } = body as { licenseKey?: string };

    if (!licenseKey || typeof licenseKey !== 'string') {
      return NextResponse.json(
        { valid: false, error: 'INVALID_LICENSE', message: 'License Key wajib diisi.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const user = await findUserByLicenseKey(licenseKey);
    if (!user) {
      return NextResponse.json(
        { valid: false, error: 'INVALID_LICENSE', message: 'License Key tidak ditemukan.' },
        { status: 404, headers: CORS_HEADERS }
      );
    }

    return NextResponse.json(
      {
        valid: true,
        licenseKey: user.licenseKey,
        remainingCredits: user.remainingCredits,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (error) {
    console.error('Error in /api/verify-license:', error);
    return NextResponse.json(
      { valid: false, error: 'INTERNAL_ERROR', message: 'Gagal memverifikasi License Key.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
