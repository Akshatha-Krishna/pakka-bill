import { daysBetween } from './warranty';

export function getWarrantyProgress(
  purchaseDate: string,
  warrantyEnd: string,
  today: string,
): number {
  const totalDays = daysBetween(purchaseDate, warrantyEnd);
  const elapsedDays = daysBetween(purchaseDate, today);

  if (totalDays <= 0) {
    return elapsedDays >= 0 ? 100 : 0;
  }

  const ratio = Math.min(1, Math.max(0, elapsedDays / totalDays));
  return Math.round(ratio * 100);
}
