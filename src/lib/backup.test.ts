import { describe, expect, it } from 'vitest';
import type { Complaint, Purchase } from '../types';
import {
  BACKUP_APP_ID,
  BACKUP_VERSION,
  exportBackup,
  parseBackup,
  suggestBackupFileName,
  type BackupBill,
} from './backup';

const BILL_TEXT = 'receipt image bytes';

function makePurchase(overrides: Partial<Purchase> = {}): Purchase {
  return {
    id: 'p1',
    itemName: 'Sony Headphones',
    category: 'Electronics',
    brand: 'Sony',
    shop: 'Croma',
    purchaseDate: '2025-06-10',
    price: 29999.5,
    warrantyMonths: 12,
    serialNumber: 'SN-1',
    supportContact: 'care@brand.in',
    notes: 'Kept in the box.',
    bill: {
      name: 'receipt.png',
      type: 'image/png',
      size: new Blob([BILL_TEXT]).size,
      blob: new Blob([BILL_TEXT], { type: 'image/png' }),
    },
    createdAt: '2025-06-10T10:00:00.000Z',
    updatedAt: '2025-06-10T10:00:00.000Z',
    ...overrides,
  };
}

function makeComplaint(overrides: Partial<Complaint> = {}): Complaint {
  return {
    id: 'c1',
    purchaseId: 'p1',
    fault: 'Left earcup is silent.',
    startedDate: '2026-01-15',
    message: 'Hello, the left earcup is silent.',
    language: 'en',
    status: 'open',
    createdAt: '2026-01-15T10:00:00.000Z',
    updatedAt: '2026-01-15T10:00:00.000Z',
    ...overrides,
  };
}

async function basePayload(): Promise<Record<string, unknown>> {
  const text = await exportBackup([makePurchase()], [makeComplaint()]);
  return JSON.parse(text) as Record<string, unknown>;
}

function withPurchases(
  payload: Record<string, unknown>,
  purchases: unknown[],
): string {
  return JSON.stringify({ ...payload, purchases });
}

function withComplaints(
  payload: Record<string, unknown>,
  complaints: unknown[],
): string {
  return JSON.stringify({ ...payload, complaints });
}

describe('exportBackup and parseBackup', () => {
  it('round-trips purchases, complaints and bill files', async () => {
    const purchase = makePurchase();
    const complaint = makeComplaint();
    const text = await exportBackup(
      [purchase],
      [complaint],
      '2026-02-01T00:00:00.000Z',
    );
    const raw = JSON.parse(text) as {
      app: string;
      version: number;
      exportedAt: string;
      purchases: Array<Record<string, unknown>>;
      complaints: unknown[];
    };

    expect(raw.app).toBe(BACKUP_APP_ID);
    expect(raw.version).toBe(BACKUP_VERSION);
    expect(raw.exportedAt).toBe('2026-02-01T00:00:00.000Z');
    expect(raw.complaints).toEqual([complaint]);

    const serialized = raw.purchases[0];
    expect(serialized.id).toBe('p1');
    expect(serialized).not.toHaveProperty('bill.blob');
    const bill = serialized.bill as BackupBill;
    expect(bill.name).toBe('receipt.png');
    expect(bill.type).toBe('image/png');
    expect(bill.size).toBe(BILL_TEXT.length);
    expect(bill.dataBase64).toBe(btoa(BILL_TEXT));

    const result = parseBackup(text);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.complaints).toEqual([complaint]);
    expect(result.data.purchases).toHaveLength(1);
    const restored = result.data.purchases[0];
    expect(restored.itemName).toBe('Sony Headphones');
    expect(restored.bill?.name).toBe('receipt.png');
    expect(restored.bill?.type).toBe('image/png');
    expect(restored.bill?.size).toBe(BILL_TEXT.length);
    expect(await restored.bill?.blob.text()).toBe(BILL_TEXT);
  });

  it('round-trips records without bills and preserves sample markers', async () => {
    const purchase = makePurchase({ bill: null, isSample: true });
    const text = await exportBackup([purchase], []);
    const result = parseBackup(text);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.purchases[0].bill).toBeNull();
    expect(result.data.purchases[0].isSample).toBe(true);
  });

  it('suggests a backup file name from the date', () => {
    expect(suggestBackupFileName('2026-02-01')).toBe(
      'pakka-bill-backup-2026-02-01.json',
    );
    expect(suggestBackupFileName('not-a-date')).toBe(
      'pakka-bill-backup-backup.json',
    );
  });
});

describe('backup validation', () => {
  it('rejects invalid JSON', () => {
    expect(parseBackup('{not json')).toEqual({
      ok: false,
      error: 'invalidJson',
    });
    expect(parseBackup('')).toEqual({ ok: false, error: 'invalidJson' });
  });

  it('rejects files that are not Pakka Bill backups', () => {
    expect(parseBackup('{"hello":"world"}')).toEqual({
      ok: false,
      error: 'notBackup',
    });
    expect(parseBackup('[]')).toEqual({ ok: false, error: 'notBackup' });
    expect(
      parseBackup(JSON.stringify({ app: BACKUP_APP_ID, version: 1 })),
    ).toEqual({ ok: false, error: 'notBackup' });
  });

  it('rejects unsupported backup versions', async () => {
    const payload = await basePayload();
    const text = JSON.stringify({ ...payload, version: BACKUP_VERSION + 1 });
    expect(parseBackup(text)).toEqual({
      ok: false,
      error: 'unsupportedVersion',
    });
    expect(
      parseBackup(JSON.stringify({ ...payload, version: 0 })),
    ).toEqual({ ok: false, error: 'unsupportedVersion' });
  });

  it('rejects invalid purchase records', async () => {
    const payload = await basePayload();
    const base = payload.purchases as Array<Record<string, unknown>>;
    const purchase = base[0];

    const invalidPurchases: Array<Record<string, unknown>> = [
      { ...purchase, id: '' },
      { ...purchase, itemName: '   ' },
      { ...purchase, purchaseDate: '2025-02-30' },
      { ...purchase, warrantyMonths: 0 },
      { ...purchase, warrantyMonths: 12.5 },
      { ...purchase, price: -1 },
      { ...purchase, price: 'free' },
      { ...purchase, brand: 42 },
      { ...purchase, brand: 'x'.repeat(200) },
      { ...purchase, createdAt: '' },
      { ...purchase, isSample: 'yes' },
    ];

    for (const invalid of invalidPurchases) {
      expect(parseBackup(withPurchases(payload, [invalid]))).toEqual({
        ok: false,
        error: 'invalidData',
      });
    }
  });

  it('rejects invalid, damaged or unsupported bill files', async () => {
    const payload = await basePayload();
    const base = payload.purchases as Array<Record<string, unknown>>;
    const purchase = base[0];
    const bill = purchase.bill as Record<string, unknown>;

    const invalidBills: Array<Record<string, unknown>> = [
      { ...bill, name: '' },
      { ...bill, type: 'image/svg+xml' },
      { ...bill, size: 0 },
      { ...bill, size: 999 },
      { ...bill, dataBase64: 'not base64!' },
      { ...bill, dataBase64: btoa('short') },
      { ...bill, dataBase64: '' },
    ];

    for (const invalidBill of invalidBills) {
      expect(
        parseBackup(
          withPurchases(payload, [{ ...purchase, bill: invalidBill }]),
        ),
      ).toEqual({ ok: false, error: 'invalidData' });
    }

    expect(
      parseBackup(withPurchases(payload, [{ ...purchase, bill: 'file' }])),
    ).toEqual({ ok: false, error: 'invalidData' });
  });

  it('rejects duplicate purchase ids and invalid complaints', async () => {
    const payload = await basePayload();
    const basePurchases = payload.purchases as Array<Record<string, unknown>>;
    const purchase = basePurchases[0];
    const complaints = payload.complaints as Array<Record<string, unknown>>;
    const complaint = complaints[0];

    expect(parseBackup(withPurchases(payload, [purchase, purchase]))).toEqual({
      ok: false,
      error: 'invalidData',
    });

    const invalidComplaints: Array<Record<string, unknown>> = [
      { ...complaint, id: '' },
      { ...complaint, purchaseId: 'missing-purchase' },
      { ...complaint, startedDate: '2026-02-30' },
      { ...complaint, language: 'fr' },
      { ...complaint, status: 'closed' },
      { ...complaint, message: 'x'.repeat(10001) },
      { ...complaint, createdAt: '' },
    ];

    for (const invalid of invalidComplaints) {
      expect(parseBackup(withComplaints(payload, [invalid]))).toEqual({
        ok: false,
        error: 'invalidData',
      });
    }

    expect(parseBackup(withComplaints(payload, [complaint, complaint]))).toEqual(
      { ok: false, error: 'invalidData' },
    );
  });

  it('validates the whole file and rejects if a later record is damaged', async () => {
    const payload = await basePayload();
    const basePurchases = payload.purchases as Array<Record<string, unknown>>;
    const good = basePurchases[0];
    const damaged = { ...good, id: 'p2', purchaseDate: 'not-a-date' };

    const result = parseBackup(withPurchases(payload, [good, damaged]));
    expect(result).toEqual({ ok: false, error: 'invalidData' });
  });
});
