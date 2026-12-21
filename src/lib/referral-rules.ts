export const HARD_COPY_REFERRAL_RATE = 0.1;
export const DIGITAL_COPY_REFERRAL_RATE = 0.25;

export interface ReferralCommissionItem {
  format: string;
  price: number;
  qty: number;
}

export function referralCommission(items: ReferralCommissionItem[]): number {
  const total = items.reduce((sum, item) => {
    if (
      !Number.isFinite(item.price) ||
      !Number.isFinite(item.qty) ||
      item.price <= 0 ||
      item.qty <= 0
    )
      return sum;
    const rate =
      item.format === "hard"
        ? HARD_COPY_REFERRAL_RATE
        : item.format === "soft"
          ? DIGITAL_COPY_REFERRAL_RATE
          : 0;
    return sum + item.price * item.qty * rate;
  }, 0);
  return Math.round(total);
}

export function buildBookReferralUrl(origin: string, bookId: string, code: string): string {
  const normalizedCode = code.trim().toUpperCase();
  return `${origin}/books/${encodeURIComponent(bookId)}?ref=${encodeURIComponent(normalizedCode)}#buy`;
}
