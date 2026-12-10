import { NextRequest, NextResponse } from 'next/server';
import { createTransaction } from '@/lib/sheets';
import { createDuitkuInvoice } from '@/lib/duitku';

const PACKAGES: Record<string, { amount: number; credits: number; name: string }> = {
  starter: { amount: 49000, credits: 10, name: 'Paket Starter (10 Kredit)' },
  juragan: { amount: 99000, credits: 30, name: 'Paket Juragan (30 Kredit)' },
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, packageId, paymentMethod } = body as {
      email?: string;
      packageId?: string;
      paymentMethod?: string;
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

    const orderId = `INV-${Date.now()}`;

    await createTransaction({
      orderId,
      email,
      packageName: pkg.name,
      creditsAdded: pkg.credits,
      amount: pkg.amount,
      status: 'PENDING',
    });

    const ALLOWED_METHODS = ['NQ', 'BC', 'M2', 'I1', 'BR', 'BT'];
    const allowedMethod = paymentMethod && ALLOWED_METHODS.includes(paymentMethod) ? paymentMethod : 'NQ';
    const invoice = await createDuitkuInvoice({
      orderId,
      amount: pkg.amount,
      productDetails: pkg.name,
      email,
      paymentMethod: allowedMethod,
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
