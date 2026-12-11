import crypto from 'crypto';

function getDuitkuBaseUrl(): string {
  const env = process.env.DUITKU_ENV || 'sandbox';
  return env === 'production'
    ? 'https://passport.duitku.com/webapi/api/merchant/v2/inquiry'
    : 'https://sandbox.duitku.com/webapi/api/merchant/v2/inquiry';
}

export function verifyDuitkuCallbackSignature(
  merchantCode: string,
  amount: string,
  merchantOrderId: string,
  signature: string
): boolean {
  const apiKey = process.env.DUITKU_API_KEY || '';
  const expected = crypto
    .createHash('md5')
    .update(`${merchantCode}${amount}${merchantOrderId}${apiKey}`)
    .digest('hex');

  return expected.toLowerCase() === signature.toLowerCase();
}

export async function createDuitkuInvoice(params: {
  orderId: string;
  amount: number;
  productDetails: string;
  email: string;
  paymentMethod?: string;
}): Promise<{ paymentUrl: string; reference: string }> {
  const merchantCode = process.env.DUITKU_MERCHANT_CODE;
  const apiKey = process.env.DUITKU_API_KEY;
  const rawAppUrl = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').trim().replace(/\/+$/, '');
  const appUrl = /^https?:\/\//i.test(rawAppUrl) ? rawAppUrl : `https://${rawAppUrl}`;

  if (!merchantCode || !apiKey) {
    throw new Error('Missing DUITKU_MERCHANT_CODE or DUITKU_API_KEY.');
  }

  const signature = crypto
    .createHash('md5')
    .update(`${merchantCode}${params.orderId}${params.amount}${apiKey}`)
    .digest('hex');

  const payload = {
    merchantCode,
    paymentAmount: params.amount,
    paymentMethod: params.paymentMethod || 'SP',
    merchantOrderId: params.orderId,
    productDetails: params.productDetails,
    email: params.email,
    callbackUrl: `${appUrl}/api/duitku-callback`,
    returnUrl: `${appUrl}/?payment=success`,
    signature,
    expiryPeriod: 60,
  };

  const response = await fetch(getDuitkuBaseUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok || !data.paymentUrl) {
    throw new Error(data.Message || 'Gagal membuat invoice Duitku.');
  }

  return {
    paymentUrl: data.paymentUrl,
    reference: data.reference || '',
  };
}
