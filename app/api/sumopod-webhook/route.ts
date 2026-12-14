import { NextRequest, NextResponse } from 'next/server';
import { verifyAndParseSumopodWebhook } from 'sumopod-pay';
import { fulfillPaymentEvent } from '@/lib/payment';

export async function POST(req: NextRequest) {
  try {
    const verified = await verifyAndParseSumopodWebhook(req);
    if (!verified.ok) {
      console.error('SumoPod webhook verification failed:', verified.error);
      return NextResponse.json({ error: verified.error }, { status: verified.status });
    }

    const { event, method } = verified;
    const { order_id: orderId, amount } = event.data;

    console.log('SumoPod webhook received:', {
      eventType: event.event_type,
      method,
      orderId,
      amount,
      vercelEnv: process.env.VERCEL_ENV,
      sheetSuffix: process.env.SHEET_SUFFIX,
    });

    if (event.event_type === 'payment.test') {
      return NextResponse.json(
        { ok: true, message: 'Test event acknowledged' },
        { status: 200 }
      );
    }

    const status =
      event.event_type === 'payment.completed'
        ? 'PAID'
        : event.event_type === 'payment.expired'
          ? 'EXPIRED'
          : 'FAILED';

    const result = await fulfillPaymentEvent({
      orderId,
      amount: Number(amount),
      status,
      source: 'sumopod',
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return new NextResponse('OK', { status: 200 });
  } catch (error) {
    console.error('Error in /api/sumopod-webhook:', error);
    return NextResponse.json({ error: 'Webhook error' }, { status: 500 });
  }
}
