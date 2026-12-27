import { IDBFactory } from 'fake-indexeddb';
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  BillFile,
  Complaint,
  Purchase,
  PurchaseFields,
} from '../types';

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

function makeRestorePurchase(
  id: string,
  overrides: Partial<Purchase> = {},
): Purchase {
  return {
    ...makeFields({
      itemName: `Restored ${id}`,
      bill: {
        name: `${id}-bill.png`,
        type: 'image/png',
        size: 'restored bill bytes'.length,
        blob: new Blob(['restored bill bytes'], { type: 'image/png' }),
      },
    }),
    id,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeRestoreComplaint(
  id: string,
  purchaseId: string,
  overrides: Partial<Complaint> = {},
): Complaint {
  return {
    id,
    purchaseId,
    fault: 'Restored fault',
    startedDate: '2026-01-10',
    message: 'Restored message',
    language: 'en',
    status: 'open',
    createdAt: '2026-01-10T00:00:00.000Z',
    updatedAt: '2026-01-10T00:00:00.000Z',
    ...overrides,
  };
}

async function readBillText(purchase: Purchase | undefined): Promise<string> {
  expect(purchase?.bill).not.toBeNull();
  return (await purchase?.bill?.blob.text()) ?? '';
}

describe('backup importData', () => {
  it('merges incoming records and bill files while keeping existing data', async () => {
    const db = await import('./db');
    const existing = await db.createPurchase(makeFields({ itemName: 'My Kettle' }));
    const existingComplaint = await db.createComplaint({
      purchaseId: existing.id,
      fault: 'Kettle leaks.',
      startedDate: '2026-01-02',
      message: 'Kettle leaks.',
      language: 'en',
    });

    const incoming = makeRestorePurchase('restored-1');
    const incomingComplaint = makeRestoreComplaint('restored-c1', incoming.id);
    const result = await db.importData('merge', {
      purchases: [incoming],
      complaints: [incomingComplaint],
    });

    expect(result).toEqual({ purchases: 1, complaints: 1 });
    const purchases = await db.listPurchases();
    expect(purchases.map((item) => item.id).sort()).toEqual(
      [existing.id, 'restored-1'].sort(),
    );
    const restored = purchases.find((item) => item.id === 'restored-1');
    expect(restored?.bill?.name).toBe('restored-1-bill.png');
    expect(await readBillText(restored)).toBe('restored bill bytes');
    expect(await db.listComplaints()).toEqual(
      expect.arrayContaining([existingComplaint, incomingComplaint]),
    );
  });

  it('updates matching ids on merge', async () => {
    const db = await import('./db');
    const existing = makeRestorePurchase('same-id');
    await db.importData('merge', { purchases: [existing], complaints: [] });

    const updated = makeRestorePurchase('same-id', {
      itemName: 'Updated Item',
      bill: null,
    });
    await db.importData('merge', { purchases: [updated], complaints: [] });

    const purchases = await db.listPurchases();
    expect(purchases).toHaveLength(1);
    expect(purchases[0].itemName).toBe('Updated Item');
    expect(purchases[0].bill).toBeNull();
  });

  it('replaces all existing records, bills and complaints with the backup', async () => {
    const db = await import('./db');
    const oldPurchase = await db.createPurchase(
      makeFields({
        itemName: 'Old Item',
        bill: {
          name: 'old-bill.png',
          type: 'image/png',
          size: 9,
          blob: new Blob(['old bytes'], { type: 'image/png' }),
        },
      }),
    );
    await db.createComplaint({
      purchaseId: oldPurchase.id,
      fault: 'Old fault',
      startedDate: '2026-01-02',
      message: 'Old message',
      language: 'en',
    });

    const incoming = makeRestorePurchase('restored-2');
    const incomingComplaint = makeRestoreComplaint('restored-c2', incoming.id);
    const result = await db.importData('replace', {
      purchases: [incoming],
      complaints: [incomingComplaint],
    });

    expect(result).toEqual({ purchases: 1, complaints: 1 });
    const purchases = await db.listPurchases();
    expect(purchases.map((item) => item.id)).toEqual(['restored-2']);
    expect(purchases[0].bill?.name).toBe('restored-2-bill.png');
    expect(await readBillText(purchases[0])).toBe('restored bill bytes');
    const complaints = await db.listComplaints();
    expect(complaints).toEqual([incomingComplaint]);
    expect(await db.listComplaintsByPurchase(oldPurchase.id)).toEqual([]);
  });

  it('leaves existing data untouched when a replace import fails', async () => {
    const db = await import('./db');
    const existing = await db.createPurchase(
      makeFields({
        itemName: 'Keep Me',
        bill: {
          name: 'keep.png',
          type: 'image/png',
          size: 10,
          blob: new Blob(['keep bytes'], { type: 'image/png' }),
        },
      }),
    );
    const complaint = await db.createComplaint({
      purchaseId: existing.id,
      fault: 'Keep this complaint.',
      startedDate: '2026-01-02',
      message: 'Keep this message.',
      language: 'en',
    });

    const broken = makeRestorePurchase('broken');
    const invalid = {
      ...broken,
      id: { not: 'a key' },
    } as unknown as Purchase;

    await expect(
      db.importData('replace', {
        purchases: [broken, invalid],
        complaints: [],
      }),
    ).rejects.toThrow();

    const purchases = await db.listPurchases();
    expect(purchases).toHaveLength(1);
    expect(purchases[0].id).toBe(existing.id);
    expect(purchases[0].itemName).toBe('Keep Me');
    expect(await readBillText(purchases[0])).toBe('keep bytes');
    expect(await db.listComplaints()).toEqual([complaint]);
  });

  it('leaves existing data untouched when a merge import fails', async () => {
    const db = await import('./db');
    const existing = await db.createPurchase(makeFields({ itemName: 'Keep Me' }));

    const good = makeRestorePurchase('would-be-added');
    const broken = {
      ...makeRestorePurchase('broken'),
      id: { not: 'a key' },
    } as unknown as Purchase;

    await expect(
      db.importData('merge', { purchases: [good, broken], complaints: [] }),
    ).rejects.toThrow();

    const purchases = await db.listPurchases();
    expect(purchases.map((item) => item.id)).toEqual([existing.id]);
  });
});

describe('deleteSampleData', () => {
  it('removes only sample purchases, their bills and their complaints', async () => {
    const db = await import('./db');
    const real = await db.createPurchase(
      makeFields({
        itemName: 'Real Item',
        bill: {
          name: 'real-bill.png',
          type: 'image/png',
          size: 10,
          blob: new Blob(['real bytes'], { type: 'image/png' }),
        },
      }),
    );
    const realComplaint = await db.createComplaint({
      purchaseId: real.id,
      fault: 'Real fault',
      startedDate: '2026-01-02',
      message: 'Real message',
      language: 'en',
    });

    const sample = makeRestorePurchase('sample-1', { isSample: true });
    const sampleComplaint = makeRestoreComplaint('sample-c1', sample.id);
    await db.importData('merge', {
      purchases: [sample],
      complaints: [sampleComplaint],
    });

    const result = await db.deleteSampleData();
    expect(result).toEqual({ purchases: 1, complaints: 1 });

    const purchases = await db.listPurchases();
    expect(purchases.map((item) => item.id)).toEqual([real.id]);
    expect(await readBillText(purchases[0])).toBe('real bytes');
    expect(await db.listComplaints()).toEqual([realComplaint]);
    expect(await db.listComplaintsByPurchase(sample.id)).toEqual([]);
  });

  it('removes samples loaded by the earlier version without touching user records', async () => {
    const db = await import('./db');
    const real = await db.createPurchase(
      makeFields({ itemName: 'My real mixer' }),
    );
    const legacySamples = [
      makeRestorePurchase('sample-wireless-headphones', {
        itemName: 'Sample — Wireless Headphones',
        category: 'Sample',
        isSample: true,
      }),
      makeRestorePurchase('sample-mixer-grinder', {
        itemName: 'Sample — Mixer Grinder',
        category: 'Sample',
        isSample: true,
      }),
      makeRestorePurchase('sample-electric-kettle', {
        itemName: 'Sample — Electric Kettle',
        category: 'Sample',
        isSample: true,
      }),
    ];
    const legacyComplaint = makeRestoreComplaint(
      'sample-complaint-jar',
      'sample-mixer-grinder',
      { fault: 'Sample complaint: the jar leaks from the bottom seal.' },
    );

    await db.importData('merge', {
      purchases: legacySamples,
      complaints: [legacyComplaint],
    });

    await expect(db.deleteSampleData()).resolves.toEqual({
      purchases: 3,
      complaints: 1,
    });

    const purchases = await db.listPurchases();
    expect(purchases.map((item) => item.id)).toEqual([real.id]);
    expect(await db.listComplaints()).toEqual([]);
  });
});

describe('localized database errors', () => {
  it('returns errors in the selected interface language', async () => {
    const db = await import('./db');
    db.setDatabaseLanguage('hi');
    await expect(db.updatePurchase('missing', makeFields())).rejects.toThrow(
      'खरीद नहीं मिली।',
    );
    db.setDatabaseLanguage('en');
  });
});
