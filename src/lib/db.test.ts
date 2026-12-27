import { IDBFactory } from 'fake-indexeddb';
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BillFile, Purchase, PurchaseFields } from '../types';

const DB_NAME = 'pakka-bill';

function makeFields(overrides: Partial<PurchaseFields> = {}): PurchaseFields {
  return {
    itemName: 'Legacy Speaker',
    category: 'Electronics',
    brand: 'Acme',
    shop: 'Corner Shop',
    purchaseDate: '2025-06-10',
    price: 4299.5,
    warrantyMonths: 12,
    serialNumber: 'SN-LEGACY-1',
    supportContact: '9876543210',
    notes: 'Kept from version 1.',
    bill: null,
    ...overrides,
  };
}

function createV1Database(purchase: Purchase): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains('purchases')) {
        database.createObjectStore('purchases', { keyPath: 'id' });
      }
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      const tx = database.transaction('purchases', 'readwrite');
      tx.objectStore('purchases').put(purchase);
      tx.oncomplete = () => {
        database.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    };
  });
}

const legacyBill: BillFile = {
  name: 'legacy-bill.png',
  type: 'image/png',
  size: 'legacy bill bytes'.length,
  blob: new Blob(['legacy bill bytes'], { type: 'image/png' }),
};

const legacyPurchase: Purchase = {
  ...makeFields({ bill: legacyBill }),
  id: 'legacy-1',
  createdAt: '2025-06-10T10:00:00.000Z',
  updatedAt: '2025-06-10T10:00:00.000Z',
};

beforeEach(() => {
  vi.resetModules();
  globalThis.indexedDB = new IDBFactory() as unknown as IDBFactory;
});

describe('IndexedDB upgrade to version 2', () => {
  it('keeps existing purchases and bills while adding the complaints store', async () => {
    await createV1Database(legacyPurchase);

    const db = await import('./db');
    const purchases = await db.listPurchases();
    expect(purchases).toHaveLength(1);
    expect(purchases[0].id).toBe('legacy-1');
    expect(purchases[0].itemName).toBe('Legacy Speaker');
    expect(purchases[0].notes).toBe('Kept from version 1.');
    expect(purchases[0].bill).not.toBeNull();
    expect(purchases[0].bill?.name).toBe('legacy-bill.png');
    expect(purchases[0].bill?.type).toBe('image/png');
    expect(purchases[0].bill?.size).toBe(legacyBill.size);
    expect(purchases[0].bill?.blob.type).toBe('image/png');
    expect(await purchases[0].bill?.blob.text()).toBe('legacy bill bytes');

    expect(await db.listComplaints()).toEqual([]);

    const complaint = await db.createComplaint({
      purchaseId: 'legacy-1',
      fault: 'Speaker crackles.',
      startedDate: '2026-01-02',
      message: 'Hello, the speaker crackles.',
      language: 'en',
    });
    expect(complaint.status).toBe('open');
    expect(await db.listComplaintsByPurchase('legacy-1')).toEqual([complaint]);
  });
});

describe('complaint persistence', () => {
  it('saves, updates status, reopens and deletes complaints', async () => {
    const db = await import('./db');
    const purchase = await db.createPurchase(makeFields());
    const complaint = await db.createComplaint({
      purchaseId: purchase.id,
      fault: 'No sound from the left speaker.',
      startedDate: '2026-01-02',
      message: 'Hello, no sound from the left speaker.',
      language: 'en',
    });

    expect(complaint.status).toBe('open');
    const inProgress = await db.updateComplaintStatus(
      complaint.id,
      'in-progress',
    );
    expect(inProgress.status).toBe('in-progress');
    expect(inProgress.message).toBe(complaint.message);
    expect(inProgress.createdAt).toBe(complaint.createdAt);

    const resolved = await db.updateComplaintStatus(complaint.id, 'resolved');
    expect(resolved.status).toBe('resolved');
    expect(await db.listComplaintsByPurchase(purchase.id)).toEqual([resolved]);

    await db.deleteComplaint(complaint.id);
    expect(await db.listComplaints()).toEqual([]);
  });

  it('deletes a purchase together with its complaints only', async () => {
    const db = await import('./db');
    const first = await db.createPurchase(makeFields({ itemName: 'First Item' }));
    const second = await db.createPurchase(makeFields({ itemName: 'Second Item' }));
    const firstComplaint = await db.createComplaint({
      purchaseId: first.id,
      fault: 'First fault',
      startedDate: '2026-01-02',
      message: 'First message',
      language: 'en',
    });
    const secondComplaint = await db.createComplaint({
      purchaseId: second.id,
      fault: 'Second fault',
      startedDate: '2026-01-03',
      message: 'Second message',
      language: 'hi',
    });

    await db.deletePurchase(first.id);

    const purchases = await db.listPurchases();
    expect(purchases.map((item) => item.id)).toEqual([second.id]);
    const complaints = await db.listComplaints();
    expect(complaints).toEqual([secondComplaint]);
    expect(await db.listComplaintsByPurchase(first.id)).toEqual([]);
    expect(await db.listComplaintsByPurchase(first.id)).not.toContainEqual(
      firstComplaint,
    );
  });
});
