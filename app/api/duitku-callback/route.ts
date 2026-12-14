import { NextRequest, NextResponse } from 'next/server';
import { verifyDuitkuCallbackSignature } from '@/lib/duitku';
import { fulfillPaymentEvent } from '@/lib/payment';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const merchantCode = String(formData.get('merchantCode') || '');
    const amount = String(formData.get('amount') || '');
    const merchantOrderId = String(formData.get('merchantOrderId') || '');
    const resultCode = String(formData.get('resultCode') || '');
    const signature = String(formData.get('signature') || '');

    console.log('Duitku callback received:', {
      merchantOrderId,
      amount,
      resultCode,
      vercelEnv: process.env.VERCEL_ENV,
      sheetSuffix: process.env.SHEET_SUFFIX,
    });

    if (!verifyDuitkuCallbackSignature(merchantCode, amount, merchantOrderId, signature)) {
      console.error('Duitku callback invalid signature:', { merchantOrderId });
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    const result = await fulfillPaymentEvent({
      orderId: merchantOrderId,
      amount: Number(amount),
      status: resultCode === '00' ? 'PAID' : 'FAILED',
      source: 'duitku',
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return new NextResponse('OK', { status: 200 });
  } catch (error) {
    console.error('Error in /api/duitku-callback:', error);
    return NextResponse.json({ error: 'Callback error' }, { status: 500 });
  }
}
