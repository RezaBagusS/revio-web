import { NextRequest, NextResponse } from 'next/server';
import {
  createTransaction,
  findLatestPendingByEmail,
  hasUsedPromo,
  updateTransactionStatus,
} from '@/lib/sheets';
import { createDuitkuInvoice } from '@/lib/duitku';
import { applyPromoCode, PACKAGES } from '@/lib/promo';

export async function POST(req: NextRequest) {
  try {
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

    const latestPending = await findLatestPendingByEmail(email);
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
    const promoResult = await applyPromoCode(pkg.amount, promoCode);
    if (promoResult.valid && promoResult.code) {
      const alreadyUsed = await hasUsedPromo(email, promoResult.code);
      if (alreadyUsed) {
        return NextResponse.json(
          { error: 'PROMO_ALREADY_USED', message: 'Anda sudah pernah menggunakan kode promo ini.' },
          { status: 409 }
        );
      }
    }
    const finalAmount = promoResult.valid ? promoResult.finalAmount : pkg.amount;

    const invoice = await createDuitkuInvoice({
      orderId,
      amount: finalAmount,
      productDetails: pkg.name,
      email,
      paymentMethod: 'SP',
    });

    await createTransaction({
      orderId,
      email,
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
