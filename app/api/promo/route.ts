import { NextRequest, NextResponse } from 'next/server';
import { applyPromoCode, PACKAGES } from '@/lib/promo';

export async function POST(req: NextRequest) {
  try {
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
