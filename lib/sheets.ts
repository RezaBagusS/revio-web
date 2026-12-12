import crypto from 'crypto';

export interface UserRecord {
  rowIndex: number;
  licenseKey: string;
  email: string;
  remainingCredits: number;
  createdAt: string;
  lastUsedAt: string;
}

export interface TransactionRecord {
  rowIndex: number;
  orderId: string;
  email: string;
  packageName: string;
  creditsAdded: number;
  amount: number;
  status: string;
  createdAt: string;
  paymentUrl?: string;
}

export function generateLicenseKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let suffix = '';
  for (let i = 0; i < 8; i++) {
    suffix += chars.charAt(bytes[i] % chars.length);
  }
  return `PRO-${suffix}`;
}

async function callAppsScript<T>(action: string, payload: Record<string, unknown>): Promise<T> {
  const url = process.env.GOOGLE_APPS_SCRIPT_URL;
  const secret = process.env.GOOGLE_APPS_SCRIPT_SECRET || '';

  if (!url) {
    throw new Error('Missing GOOGLE_APPS_SCRIPT_URL in environment variables.');
  }

  const suffix =
    process.env.SHEET_SUFFIX !== undefined
      ? process.env.SHEET_SUFFIX
      : process.env.VERCEL_ENV === 'preview'
        ? ' - STG'
        : '';

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action,
      secret,
      sheetSuffix: suffix,
      ...payload,
    }),
    redirect: 'follow',
  });

  const text = await res.text();
  let data: { error?: string; result?: T };
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Apps Script returned non-JSON (status ${res.status}): ${text.slice(0, 150)}`);
  }

  if (!res.ok || data.error) {
    throw new Error(data.error || 'Google Apps Script request failed.');
  }

  return data.result as T;
}

export async function findUserByLicenseKey(licenseKey: string): Promise<UserRecord | null> {
  return callAppsScript<UserRecord | null>('findUserByLicenseKey', { licenseKey });
}

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  return callAppsScript<UserRecord | null>('findUserByEmail', { email });
}

export async function createUser(licenseKey: string, email: string, credits: number): Promise<void> {
  await callAppsScript<void>('createUser', { licenseKey, email, credits });
}

export async function updateUserCreditsAndLastUsed(
  rowIndex: number,
  remainingCredits: number,
  lastUsedAt?: string
): Promise<void> {
  await callAppsScript<void>('updateUserCreditsAndLastUsed', {
    rowIndex,
    remainingCredits,
    lastUsedAt,
  });
}

export async function createTransaction(tx: {
  orderId: string;
  email: string;
  packageName: string;
  creditsAdded: number;
  amount: number;
  status: string;
  paymentUrl?: string;
}): Promise<void> {
  await callAppsScript<void>('createTransaction', tx);
}

export async function findLatestPendingByEmail(email: string): Promise<TransactionRecord | null> {
  return callAppsScript<TransactionRecord | null>('findLatestPendingByEmail', { email });
}

export async function findTransactionByOrderId(orderId: string): Promise<TransactionRecord | null> {
  return callAppsScript<TransactionRecord | null>('findTransactionByOrderId', { orderId });
}

export async function updateTransactionStatus(rowIndex: number, status: string): Promise<void> {
  await callAppsScript<void>('updateTransactionStatus', { rowIndex, status });
}

export interface PromoRecord {
  code: string;
  type: 'PERCENT' | 'FIXED';
  value: number;
  active: boolean;
  expiresAt: string;
}

export async function findPromoByCode(code: string): Promise<PromoRecord | null> {
  return callAppsScript<PromoRecord | null>('findPromoByCode', { code });
}

export async function hasUsedPromo(email: string, code: string): Promise<boolean> {
  return callAppsScript<boolean>('hasUsedPromo', { email, code });
}
