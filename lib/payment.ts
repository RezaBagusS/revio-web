import { createSumopodPayment } from 'sumopod-pay';
import { createDuitkuInvoice } from '@/lib/duitku';
import {
  createUser,
  findTransactionByOrderId,
  findUserByEmail,
  generateLicenseKey,
  updateTransactionStatus,
  updateUserCreditsAndLastUsed,
} from '@/lib/sheets';
import { sendLicenseEmail } from '@/lib/resend';

export type PaymentProvider = 'sumopod' | 'duitku';

export function getActivePaymentProvider(): PaymentProvider {
  const raw = (process.env.PAYMENT_PROVIDER || 'sumopod').trim().toLowerCase();
  return raw === 'duitku' ? 'duitku' : 'sumopod';
}

function getAppUrl(): string {
  const rawAppUrl = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000')
    .trim()
    .replace(/\/+$/, '');
  return /^https?:\/\//i.test(rawAppUrl) ? rawAppUrl : `https://${rawAppUrl}`;
}

export async function createPaymentInvoice(params: {
  orderId: string;
  amount: number;
  productDetails: string;
  email: string;
  paymentMethod?: string;
}): Promise<{ provider: PaymentProvider; paymentUrl: string; reference: string }> {
  const provider = getActivePaymentProvider();

  if (provider === 'duitku') {
    const invoice = await createDuitkuInvoice({
      orderId: params.orderId,
      amount: params.amount,
      productDetails: params.productDetails,
      email: params.email,
      paymentMethod: params.paymentMethod || 'SP',
    });
    return {
      provider: 'duitku',
      paymentUrl: invoice.paymentUrl,
      reference: invoice.reference,
    };
  }

  const appUrl = getAppUrl();
  const payment = await createSumopodPayment({
    orderId: params.orderId,
    amount: params.amount,
    expiresInHours: 1,
    successReturnUrl: `${appUrl}/?payment=success`,
    cancelReturnUrl: `${appUrl}/?payment=cancel`,
  });

  return {
    provider: 'sumopod',
    paymentUrl: payment.paymentUrl,
    reference: payment.paymentId,
  };
}

export async function fulfillPaymentEvent(params: {
  orderId: string;
  amount: number;
  status: 'PAID' | 'FAILED' | 'EXPIRED';
  source: PaymentProvider;
}): Promise<
  | { ok: true; skipped: boolean }
  | { ok: false; status: number; error: string }
> {
  const { orderId, amount, status, source } = params;
  const tx = await findTransactionByOrderId(orderId);

  if (!tx || tx.status === 'PAID') {
    console.warn(`${source} webhook skipped:`, {
      orderId,
      found: !!tx,
      status: tx?.status,
    });
    return { ok: true, skipped: true };
  }

  if (Number(amount) !== tx.amount) {
    return { ok: false, status: 400, error: 'Amount mismatch' };
  }

  if (status === 'PAID') {
    await updateTransactionStatus(tx.rowIndex, 'PAID');

    const existingUser = await findUserByEmail(tx.email);
    let licenseKey: string;
    let totalCredits: number;

    if (existingUser) {
      licenseKey = existingUser.licenseKey;
      totalCredits = existingUser.remainingCredits + tx.creditsAdded;
      await updateUserCreditsAndLastUsed(existingUser.rowIndex, totalCredits);
    } else {
      licenseKey = generateLicenseKey();
      totalCredits = tx.creditsAdded;
      await createUser(licenseKey, tx.email, totalCredits);
    }

    await sendLicenseEmail({
      to: tx.email,
      licenseKey,
      creditsAdded: tx.creditsAdded,
      totalCredits,
    });
  } else {
    await updateTransactionStatus(tx.rowIndex, status);
  }

  return { ok: true, skipped: false };
}
