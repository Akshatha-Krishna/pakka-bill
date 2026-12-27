import { describe, expect, it } from 'vitest';
import type { Purchase, PurchaseWithWarranty, StatusFilter } from '../types';
import {
  STATUS_FILTERS,
  countPurchasesByStatus,
  filterPurchasesByStatus,
  searchPurchases,
  selectPurchases,
  sortPurchasesByWarrantyEnd,
} from './purchases';

type PurchaseInput = Pick<
  Purchase,
  'id' | 'itemName' | 'purchaseDate' | 'warrantyMonths'
> &
  Partial<Purchase>;

function makePurchase(input: PurchaseInput): Purchase {
  return {
    id: input.id,
    itemName: input.itemName,
    category: input.category ?? 'General',
    brand: input.brand ?? 'Generic',
    shop: input.shop ?? 'Local Store',
    purchaseDate: input.purchaseDate,
    price: input.price ?? null,
    warrantyMonths: input.warrantyMonths,
    serialNumber: input.serialNumber ?? '',
    supportContact: input.supportContact ?? '',
    notes: input.notes ?? '',
    bill: input.bill ?? null,
    createdAt: input.createdAt ?? '2025-01-01T00:00:00.000Z',
    updatedAt: input.updatedAt ?? '2025-01-01T00:00:00.000Z',
  };
}

const TODAY = '2026-02-01';

const p1 = makePurchase({
  id: 'p1',
  itemName: 'Zeta Laptop',
  category: 'Electronics',
  brand: 'Acme',
  shop: 'Tech Bazaar',
  purchaseDate: '2025-01-10',
  warrantyMonths: 12,
  serialNumber: 'SN-ZETA-1',
  supportContact: 'support@acme.test',
});

const p2 = makePurchase({
  id: 'p2',
  itemName: 'alpha Mixer',
  category: 'Kitchen',
  brand: 'Bosch',
  shop: 'Home Depot',
  purchaseDate: '2025-03-15',
  warrantyMonths: 12,
  serialNumber: 'SN-ALPHA-2',
  supportContact: 'care@bosch.test',
});

const p3 = makePurchase({
  id: 'p3',
  itemName: 'Beta Kettle',
  category: 'Kitchen',
  brand: 'Philips',
  shop: 'Home Depot',
  purchaseDate: '2025-03-15',
  warrantyMonths: 12,
  serialNumber: 'SN-BETA-3',
  supportContact: 'help@philips.test',
});

const p4 = makePurchase({
  id: 'p4',
  itemName: 'Old Phone',
  category: 'Electronics',
  brand: 'Nokia',
  shop: 'Corner Shop',
  purchaseDate: '2024-01-01',
  warrantyMonths: 6,
  serialNumber: 'SN-OLD-4',
  supportContact: 'help@nokia.test',
});

const p5 = makePurchase({
  id: 'p5',
  itemName: 'Gamma Toaster',
  category: 'Kitchen',
  brand: 'Bosch',
  shop: 'Mega Mart',
  purchaseDate: '2025-08-10',
  warrantyMonths: 6,
  serialNumber: 'SN-GAMMA-5',
  supportContact: 'care@bosch.test',
});

const purchases: Purchase[] = [p1, p2, p3, p4, p5];

function enriched(today: string = TODAY): PurchaseWithWarranty[] {
  return sortPurchasesByWarrantyEnd(purchases, today);
}

function ids(list: readonly PurchaseWithWarranty[]): string[] {
  return list.map((purchase) => purchase.id);
}

describe('STATUS_FILTERS', () => {
  it('lists all, covered, ending-soon, expired in order', () => {
    expect([...STATUS_FILTERS]).toEqual([
      'all',
      'covered',
      'ending-soon',
      'expired',
    ]);
  });
});

describe('sortPurchasesByWarrantyEnd', () => {
  it('puts still-covered items first (soonest ending first), then most recently expired', () => {
    const result = enriched();
    expect(ids(result)).toEqual(['p5', 'p2', 'p3', 'p1', 'p4']);
    expect(result[0].warranty.warrantyEnd).toBe('2026-02-10');
    expect(result[0].warranty.status).toBe('ending-soon');
    expect(result[0].warranty.detailLabel).toBe('9 days left');
    expect(result[1].warranty.warrantyEnd).toBe('2026-03-15');
    expect(result[1].warranty.status).toBe('covered');
    expect(result[2].warranty.warrantyEnd).toBe('2026-03-15');
    expect(result[2].warranty.status).toBe('covered');
    expect(result[3].warranty.warrantyEnd).toBe('2026-01-10');
    expect(result[3].warranty.status).toBe('expired');
    expect(result[4].warranty.warrantyEnd).toBe('2024-07-01');
    expect(result[4].warranty.status).toBe('expired');
  });

  it('orders expired items by most recent end date first', () => {
    const expiredOnly = sortPurchasesByWarrantyEnd(
      [
        makePurchase({
          id: 'oldest',
          itemName: 'Oldest',
          purchaseDate: '2023-01-01',
          warrantyMonths: 12,
        }),
        makePurchase({
          id: 'newest',
          itemName: 'Newest',
          purchaseDate: '2025-01-01',
          warrantyMonths: 12,
        }),
        makePurchase({
          id: 'middle',
          itemName: 'Middle',
          purchaseDate: '2024-01-01',
          warrantyMonths: 12,
        }),
      ],
      TODAY,
    );
    expect(ids(expiredOnly)).toEqual(['newest', 'middle', 'oldest']);
  });

  it('tie-breaks by item name case-insensitively, then id', () => {
    const tieByCase: Purchase[] = [
      makePurchase({
        id: 'z2',
        itemName: 'alpha',
        purchaseDate: '2025-03-15',
        warrantyMonths: 12,
      }),
      makePurchase({
        id: 'z3',
        itemName: 'Beta',
        purchaseDate: '2025-03-15',
        warrantyMonths: 12,
      }),
      makePurchase({
        id: 'z1',
        itemName: 'Alpha',
        purchaseDate: '2025-03-15',
        warrantyMonths: 12,
      }),
    ];
    expect(ids(sortPurchasesByWarrantyEnd(tieByCase, TODAY))).toEqual([
      'z1',
      'z2',
      'z3',
    ]);
  });

  it('uses id when names are equal ignoring case', () => {
    const sameName: Purchase[] = [
      makePurchase({
        id: 'b',
        itemName: 'Widget',
        purchaseDate: '2025-01-01',
        warrantyMonths: 12,
      }),
      makePurchase({
        id: 'a',
        itemName: 'WIDGET',
        purchaseDate: '2025-01-01',
        warrantyMonths: 12,
      }),
    ];
    expect(ids(sortPurchasesByWarrantyEnd(sameName, TODAY))).toEqual(['a', 'b']);
  });

  it('does not mutate the input array or its objects', () => {
    const input: Purchase[] = [p2, p1];
    const snapshot = input.map((purchase) => ({ ...purchase }));
    const result = sortPurchasesByWarrantyEnd(input, TODAY);
    expect(input.map((purchase) => purchase.id)).toEqual(['p2', 'p1']);
    expect(input).toEqual(snapshot);
    expect(input[0]).not.toHaveProperty('warranty');
    expect(input[1]).not.toHaveProperty('warranty');
    expect(result).not.toBe(input);
    expect(result[0]).not.toBe(p2);
  });

  it('returns an empty array for empty input', () => {
    expect(sortPurchasesByWarrantyEnd([], TODAY)).toEqual([]);
  });
});

describe('searchPurchases', () => {
  it('matches across itemName, category, brand, shop, serialNumber, supportContact', () => {
    const list = enriched();
    expect(ids(searchPurchases(list, 'Laptop'))).toEqual(['p1']);
    expect(ids(searchPurchases(list, 'electronics'))).toEqual(['p1', 'p4']);
    expect(ids(searchPurchases(list, 'Bosch'))).toEqual(['p5', 'p2']);
    expect(ids(searchPurchases(list, 'Mega Mart'))).toEqual(['p5']);
    expect(ids(searchPurchases(list, 'SN-ZETA-1'))).toEqual(['p1']);
    expect(ids(searchPurchases(list, 'help@nokia.test'))).toEqual(['p4']);
  });

  it('is case-insensitive and trims surrounding whitespace', () => {
    const list = enriched();
    expect(ids(searchPurchases(list, '  KITCHEN  '))).toEqual(['p5', 'p2', 'p3']);
    expect(ids(searchPurchases(list, 'HoMe DePoT'))).toEqual(['p2', 'p3']);
  });

  it('requires every whitespace-separated token to match', () => {
    const list = enriched();
    expect(ids(searchPurchases(list, 'kitchen bosch'))).toEqual(['p5', 'p2']);
    expect(ids(searchPurchases(list, 'bosch gamma'))).toEqual(['p5']);
    expect(ids(searchPurchases(list, 'kitchen nokia'))).toEqual([]);
    expect(ids(searchPurchases(list, 'kitchen   alpha'))).toEqual(['p2']);
  });

  it('returns a shallow copy for empty or whitespace-only queries', () => {
    const list = enriched();
    const empty = searchPurchases(list, '');
    expect(empty).toEqual(list);
    expect(empty).not.toBe(list);
    expect(empty[0]).toBe(list[0]);

    const spaces = searchPurchases(list, '   ');
    expect(spaces).toEqual(list);
    expect(spaces).not.toBe(list);
  });

  it('returns an empty array when nothing matches', () => {
    expect(searchPurchases(enriched(), 'no-such-token')).toEqual([]);
  });
});

describe('filterPurchasesByStatus', () => {
  const list = enriched();

  it('filters by each warranty status', () => {
    expect(ids(filterPurchasesByStatus(list, 'covered'))).toEqual(['p2', 'p3']);
    expect(ids(filterPurchasesByStatus(list, 'ending-soon'))).toEqual(['p5']);
    expect(ids(filterPurchasesByStatus(list, 'expired'))).toEqual(['p1', 'p4']);
  });

  it('returns a copy for all', () => {
    const all = filterPurchasesByStatus(list, 'all');
    expect(ids(all)).toEqual(['p5', 'p2', 'p3', 'p1', 'p4']);
    expect(all).not.toBe(list);
  });

  it('does not mutate the input', () => {
    const snapshot = ids(list);
    filterPurchasesByStatus(list, 'covered');
    filterPurchasesByStatus(list, 'all');
    expect(ids(list)).toEqual(snapshot);
  });
});

describe('selectPurchases', () => {
  it('sorts then searches then filters', () => {
    expect(ids(selectPurchases(purchases, '', 'all', TODAY))).toEqual([
      'p5',
      'p2',
      'p3',
      'p1',
      'p4',
    ]);
    expect(ids(selectPurchases(purchases, 'kitchen', 'all', TODAY))).toEqual([
      'p5',
      'p2',
      'p3',
    ]);
    expect(ids(selectPurchases(purchases, 'kitchen', 'covered', TODAY))).toEqual([
      'p2',
      'p3',
    ]);
    expect(ids(selectPurchases(purchases, '', 'expired', TODAY))).toEqual([
      'p1',
      'p4',
    ]);
    expect(
      ids(selectPurchases(purchases, 'bosch', 'ending-soon', TODAY))
    ).toEqual(['p5']);
    expect(ids(selectPurchases(purchases, 'phone', 'covered', TODAY))).toEqual(
      []
    );
  });

  it('returns a new array and does not mutate the input', () => {
    const input: Purchase[] = [p3, p1, p2];
    const snapshot = input.map((purchase) => ({ ...purchase }));
    const result = selectPurchases(input, '', 'all', TODAY);
    expect(input.map((purchase) => purchase.id)).toEqual(['p3', 'p1', 'p2']);
    expect(input).toEqual(snapshot);
    expect(input.every((purchase) => !('warranty' in purchase))).toBe(true);
    expect(result).not.toBe(input);
    expect(ids(result)).toEqual(['p2', 'p3', 'p1']);
  });
});

describe('countPurchasesByStatus', () => {
  it('counts all, covered, ending-soon and expired', () => {
    const list = enriched();
    expect(countPurchasesByStatus(list)).toEqual({
      all: 5,
      covered: 2,
      'ending-soon': 1,
      expired: 2,
    });
  });

  it('handles an empty list', () => {
    expect(countPurchasesByStatus([])).toEqual({
      all: 0,
      covered: 0,
      'ending-soon': 0,
      expired: 0,
    });
  });

  it('has keys compatible with StatusFilter', () => {
    const counts = countPurchasesByStatus(enriched());
    const filters: StatusFilter[] = ['all', 'covered', 'ending-soon', 'expired'];
    for (const filter of filters) {
      expect(typeof counts[filter]).toBe('number');
    }
  });
});
