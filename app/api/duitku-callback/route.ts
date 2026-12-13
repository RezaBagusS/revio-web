import { NextRequest, NextResponse } from 'next/server';
import { verifyDuitkuCallbackSignature } from '@/lib/duitku';
import {
  createUser,
  findTransactionByOrderId,
  findUserByEmail,
  generateLicenseKey,
  updateTransactionStatus,
  updateUserCreditsAndLastUsed,
} from '@/lib/sheets';
import { sendLicenseEmail } from '@/lib/resend';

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

    const tx = await findTransactionByOrderId(merchantOrderId);
    if (!tx || tx.status === 'PAID') {
      console.warn('Duitku callback skipped:', { merchantOrderId, found: !!tx, status: tx?.status });
      return new NextResponse('OK', { status: 200 });
    }

    if (Number(amount) !== tx.amount) {
      return NextResponse.json({ error: 'Amount mismatch' }, { status: 400 });
    }

    if (resultCode === '00') {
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
      await updateTransactionStatus(tx.rowIndex, 'FAILED');
    }

    return new NextResponse('OK', { status: 200 });
  } catch (error) {
    console.error('Error in /api/duitku-callback:', error);
    return NextResponse.json({ error: 'Callback error' }, { status: 500 });
  }
}
