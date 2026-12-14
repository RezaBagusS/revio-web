import { NextRequest, NextResponse } from 'next/server';
import {
  createTransaction,
  findLatestPendingByEmail,
  hasUsedPromo,
  updateTransactionStatus,
} from '@/lib/sheets';
import { createPaymentInvoice } from '@/lib/payment';
import { applyPromoCode, PACKAGES } from '@/lib/promo';

const checkoutRateMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = checkoutRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    checkoutRateMap.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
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
    const { email, packageId, promoCode, forceNew } = body as {
      email?: string;
      packageId?: string;
      promoCode?: string;
      forceNew?: boolean;
    };

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'INVALID_EMAIL', message: 'Alamat email tidak valid.' },
        { status: 400 }
      );
    }

    const pkg = packageId ? PACKAGES[packageId] : undefined;
    if (!pkg) {
      return NextResponse.json(
        { error: 'INVALID_PACKAGE', message: 'Paket tidak ditemukan.' },
        { status: 400 }
      );
    }

    const canonicalEmail = normalizeEmail(email);
    const promoResult = await applyPromoCode(pkg.amount, promoCode);
    if (promoResult.valid && promoResult.code) {
      const alreadyUsed = await hasUsedPromo(canonicalEmail, promoResult.code);
      if (alreadyUsed) {
        return NextResponse.json(
          { error: 'PROMO_ALREADY_USED', message: 'Anda sudah pernah menggunakan kode promo ini.' },
          { status: 409 }
        );
      }
    }

    const latestPending = await findLatestPendingByEmail(canonicalEmail);
    if (latestPending) {
      const createdTime = new Date(latestPending.createdAt).getTime();
      const isExpired = !isNaN(createdTime) && Date.now() - createdTime >= 60 * 60 * 1000;

      if (isExpired || forceNew) {
        await updateTransactionStatus(latestPending.rowIndex, 'CLOSED');
      } else if (latestPending.paymentUrl) {
        return NextResponse.json(
          {
            error: 'PENDING_EXISTS',
            message: 'Anda masih memiliki transaksi yang belum dibayar.',
            pendingOrder: {
              orderId: latestPending.orderId,
              packageName: latestPending.packageName,
              amount: latestPending.amount,
              paymentUrl: latestPending.paymentUrl,
            },
          },
          { status: 409 }
        );
      }
    }

    const orderId = `INV-${Date.now()}`;
    const finalAmount = promoResult.valid ? promoResult.finalAmount : pkg.amount;

    const invoice = await createPaymentInvoice({
      orderId,
      amount: finalAmount,
      productDetails: pkg.name,
      email: canonicalEmail,
      paymentMethod: 'SP',
    });

    await createTransaction({
      orderId,
      email: canonicalEmail,
      packageName: promoResult.valid ? `${pkg.name} [${promoResult.code}]` : pkg.name,
      creditsAdded: pkg.credits,
      amount: finalAmount,
      status: 'PENDING',
      paymentUrl: invoice.paymentUrl,
    });

    return NextResponse.json(
      {
        orderId,
        paymentUrl: invoice.paymentUrl,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error in /api/checkout:', error);
    return NextResponse.json(
      { error: 'CHECKOUT_FAILED', message: 'Gagal membuat transaksi pembayaran.' },
      { status: 500 }
    );
  }
}
