import type {
  Language,
  Purchase,
  PurchaseWithWarranty,
  StatusFilter,
  WarrantyStatus,
} from '../types';
import { getWarrantyInfo } from './warranty';

export const STATUS_FILTERS = ['all', 'covered', 'ending-soon', 'expired'] as const;

export type StatusFilterOption = (typeof STATUS_FILTERS)[number];

function compareStrings(a: string, b: string): number {
  if (a < b) {
    return -1;
  }
  if (a > b) {
    return 1;
  }
  return 0;
}

export function sortPurchasesByWarrantyEnd(
  purchases: readonly Purchase[],
  today?: string,
  language: Language = 'en',
): PurchaseWithWarranty[] {
  return purchases
    .map((purchase) => ({
      ...purchase,
      warranty: getWarrantyInfo(
        purchase.purchaseDate,
        purchase.warrantyMonths,
        today,
        language,
      ),
    }))
    .sort((a, b) => {
      const aExpired = a.warranty.status === 'expired';
      const bExpired = b.warranty.status === 'expired';
      if (aExpired !== bExpired) {
        return aExpired ? 1 : -1;
      }
      const byEnd = compareStrings(a.warranty.warrantyEnd, b.warranty.warrantyEnd);
      if (byEnd !== 0) {
        return aExpired ? -byEnd : byEnd;
      }
      const byName = compareStrings(
        a.itemName.toLowerCase(),
        b.itemName.toLowerCase()
      );
      if (byName !== 0) {
        return byName;
      }
      return compareStrings(a.id, b.id);
    });
}

export function searchPurchases(
  purchases: readonly PurchaseWithWarranty[],
  query: string
): PurchaseWithWarranty[] {
  const trimmed = query.trim();
  if (trimmed === '') {
    return purchases.slice();
  }
  const tokens = trimmed.toLowerCase().split(/\s+/).filter(Boolean);
  return purchases.filter((purchase) => {
    const haystack = [
      purchase.itemName,
      purchase.category,
      purchase.brand,
      purchase.shop,
      purchase.serialNumber,
      purchase.supportContact,
    ]
      .join(' ')
      .toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });
}

export function filterPurchasesByStatus(
  purchases: readonly PurchaseWithWarranty[],
  filter: StatusFilter
): PurchaseWithWarranty[] {
  if (filter === 'all') {
    return purchases.slice();
  }
  return purchases.filter((purchase) => purchase.warranty.status === filter);
}

export function selectPurchases(
  purchases: readonly Purchase[],
  query: string,
  filter: StatusFilter,
  today?: string,
  language: Language = 'en',
): PurchaseWithWarranty[] {
  const sorted = sortPurchasesByWarrantyEnd(purchases, today, language);
  const searched = searchPurchases(sorted, query);
  return filterPurchasesByStatus(searched, filter);
}

export function countPurchasesByStatus(
  purchases: readonly PurchaseWithWarranty[]
): Record<StatusFilter, number> {
  const counts: Record<StatusFilter, number> = {
    all: purchases.length,
    covered: 0,
    'ending-soon': 0,
    expired: 0,
  };
  for (const purchase of purchases) {
    const status: WarrantyStatus = purchase.warranty.status;
    counts[status] += 1;
  }
  return counts;
}
