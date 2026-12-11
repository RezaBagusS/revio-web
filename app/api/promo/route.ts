import { NextRequest, NextResponse } from 'next/server';
import { applyPromoCode, PACKAGES } from '@/lib/promo';

const promoRateMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = promoRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    promoRateMap.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return false;
  }
  if (entry.count >= 10) return true;
  entry.count += 1;
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { valid: false, message: 'Terlalu banyak percobaan. Silakan coba lagi nanti.' },
        { status: 429 }
      );
    }
    const body = await req.json();
    const { packageId, promoCode } = body as { packageId?: string; promoCode?: string };

    const pkg = packageId ? PACKAGES[packageId] : undefined;
    if (!pkg) {
      return NextResponse.json({ error: 'INVALID_PACKAGE', message: 'Paket tidak ditemukan.' }, { status: 400 });
    }

    const result = await applyPromoCode(pkg.amount, promoCode);
    if (!result.valid) {
      return NextResponse.json(
        { valid: false, message: result.error || 'Kode promo tidak valid.' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        valid: true,
        code: result.code,
        discountLabel: result.discountLabel,
        originalAmount: pkg.amount,
        finalAmount: result.finalAmount,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error in /api/promo:', error);
    return NextResponse.json({ error: 'INTERNAL_ERROR', message: 'Gagal memvalidasi kode promo.' }, { status: 500 });
  }
}
