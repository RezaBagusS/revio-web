import { NextRequest, NextResponse } from 'next/server';
import { createTransaction } from '@/lib/sheets';
import { createDuitkuInvoice } from '@/lib/duitku';

const PACKAGES: Record<string, { amount: number; credits: number; name: string }> = {
  starter: { amount: 15000, credits: 5, name: 'Paket Starter (5 Kredit)' },
  medium: { amount: 30000, credits: 12, name: 'Paket Medium (12 Kredit)' },
  extra: { amount: 70000, credits: 30, name: 'Paket Extra (30 Kredit)' },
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

    const invoice = await createDuitkuInvoice({
      orderId,
      amount: pkg.amount,
      productDetails: pkg.name,
      email,
      paymentMethod: 'SP',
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
