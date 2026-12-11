import { findPromoByCode } from './sheets';

export const PACKAGES: Record<string, { amount: number; credits: number; name: string }> = {
  starter: { amount: 15000, credits: 5, name: 'Paket Starter (5 Kredit)' },
  medium: { amount: 30000, credits: 12, name: 'Paket Medium (12 Kredit)' },
  extra: { amount: 70000, credits: 30, name: 'Paket Extra (30 Kredit)' },
};

export async function applyPromoCode(baseAmount: number, promoCode?: string): Promise<{
  valid: boolean;
  code?: string;
  discountLabel?: string;
  finalAmount: number;
  error?: string;
}> {
  if (!promoCode || !promoCode.trim()) {
    return { valid: false, finalAmount: baseAmount };
  }

  const promo = await findPromoByCode(promoCode.trim().toUpperCase());
  if (!promo || !promo.active) {
    return { valid: false, finalAmount: baseAmount, error: 'Kode promo tidak ditemukan atau sudah tidak aktif.' };
  }

  if (promo.expiresAt) {
    const expiry = new Date(promo.expiresAt);
    if (!isNaN(expiry.getTime()) && expiry.getTime() < Date.now()) {
      return { valid: false, finalAmount: baseAmount, error: 'Kode promo sudah kedaluwarsa.' };
    }
  }

  let discount = 0;
  let discountLabel = '';
  if (promo.type === 'PERCENT') {
    discount = Math.round((baseAmount * promo.value) / 100);
    discountLabel = `Diskon ${promo.value}%`;
  } else {
    discount = promo.value;
    discountLabel = `Potongan Rp${promo.value.toLocaleString('id-ID')}`;
  }

  const finalAmount = Math.max(1000, baseAmount - discount);
  return {
    valid: true,
    code: promo.code,
    discountLabel,
    finalAmount,
  };
}
