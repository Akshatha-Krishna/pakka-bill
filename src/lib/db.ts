import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  Complaint,
  ComplaintInput,
  ComplaintStatus,
  Language,
  Purchase,
  PurchaseFields,
} from '../types';
import { translate, type MessageKey } from './i18n';

let currentLanguage: Language = 'en';

export function setDatabaseLanguage(language: Language): void {
  currentLanguage = language;
}

function dbMessage(key: MessageKey): string {
  return translate(currentLanguage, key);
}

const DB_NAME = 'pakka-bill';
const DB_VERSION = 2;
const PURCHASE_STORE = 'purchases';
const COMPLAINT_STORE = 'complaints';
const COMPLAINT_BY_PURCHASE_INDEX = 'by-purchase';

interface PakkaBillDB extends DBSchema {
  purchases: {
    key: string;
    value: Purchase;
  };
  complaints: {
    key: string;
    value: Complaint;
    indexes: {
      [COMPLAINT_BY_PURCHASE_INDEX]: string;
    };
  };
}

let dbPromise: Promise<IDBPDatabase<PakkaBillDB>> | null = null;

function toError(error: unknown, fallbackMessage: string): Error {
  if (error instanceof Error && error.message.trim() !== '') {
    return error;
  }
  if (typeof error === 'string' && error.trim() !== '') {
    return new Error(error);
  }
  return new Error(fallbackMessage);
}

function openDatabase(): Promise<IDBPDatabase<PakkaBillDB>> {
  if (dbPromise) {
    return dbPromise;
  }

  let rejectBlocked: ((reason: Error) => void) | undefined;
  const blocked = new Promise<never>((_, reject) => {
    rejectBlocked = reject;
  });

  let pending: Promise<IDBPDatabase<PakkaBillDB>>;
  const opening = openDB<PakkaBillDB>(DB_NAME, DB_VERSION, {
    upgrade(database, oldVersion) {
      if (!database.objectStoreNames.contains(PURCHASE_STORE)) {
        database.createObjectStore(PURCHASE_STORE, { keyPath: 'id' });
      }
      if (oldVersion < 2 && !database.objectStoreNames.contains(COMPLAINT_STORE)) {
        const complaintStore = database.createObjectStore(COMPLAINT_STORE, {
          keyPath: 'id',
        });
        complaintStore.createIndex(COMPLAINT_BY_PURCHASE_INDEX, 'purchaseId', {
          unique: false,
        });
      }
    },
    blocked() {
      rejectBlocked?.(new Error(dbMessage('db.openBlocked')));
    },
    blocking() {
      void dbPromise
        ?.then((database) => database.close())
        .catch(() => undefined);
      if (dbPromise === pending) {
        dbPromise = null;
      }
    },
    terminated() {
      if (dbPromise === pending) {
        dbPromise = null;
      }
    },
  });

  pending = Promise.race([opening, blocked]).catch((error: unknown) => {
    if (dbPromise === pending) {
      dbPromise = null;
    }
    void opening
      .then((database) => database.close())
      .catch(() => undefined);
    throw toError(error, dbMessage('db.openFailed'));
  });

  dbPromise = pending;
  return pending;
}

async function withDatabase<T>(
  fallbackMessage: string,
  operation: (db: IDBPDatabase<PakkaBillDB>) => Promise<T>,
): Promise<T> {
  try {
    const db = await openDatabase();
    return await operation(db);
  } catch (error) {
    throw toError(error, fallbackMessage);
  }
}

export async function listPurchases(): Promise<Purchase[]> {
  return withDatabase(dbMessage('db.loadPurchases'), (db) =>
    db.getAll(PURCHASE_STORE),
  );
}

export async function getPurchase(id: string): Promise<Purchase | undefined> {
  return withDatabase(dbMessage('db.loadPurchase'), (db) =>
    db.get(PURCHASE_STORE, id),
  );
}

export async function createPurchase(
  fields: PurchaseFields,
): Promise<Purchase> {
  const now = new Date().toISOString();
  const purchase: Purchase = {
    ...fields,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };

  await withDatabase(
    dbMessage('db.savePurchase'),
    async (db) => {
      await db.add(PURCHASE_STORE, purchase);
    },
  );

  return purchase;
}

export async function updatePurchase(
  id: string,
  fields: PurchaseFields,
): Promise<Purchase> {
  return withDatabase(
    dbMessage('db.updatePurchase'),
    async (db) => {
      const tx = db.transaction(PURCHASE_STORE, 'readwrite');
      const store = tx.objectStore(PURCHASE_STORE);

      try {
        const existing = await store.get(id);
        if (!existing) {
          throw new Error(dbMessage('db.purchaseNotFound'));
        }

        const updated: Purchase = {
          ...fields,
          id: existing.id,
          createdAt: existing.createdAt,
          updatedAt: new Date().toISOString(),
        };

        await store.put(updated);
        await tx.done;
        return updated;
      } catch (error) {
        await tx.done.catch(() => undefined);
        throw error;
      }
    },
  );
}

export async function deletePurchase(id: string): Promise<void> {
  await withDatabase(
    dbMessage('db.deletePurchase'),
    async (db) => {
      const tx = db.transaction([PURCHASE_STORE, COMPLAINT_STORE], 'readwrite');
      const purchaseStore = tx.objectStore(PURCHASE_STORE);
      const complaintStore = tx.objectStore(COMPLAINT_STORE);

      try {
        const related = await complaintStore
          .index(COMPLAINT_BY_PURCHASE_INDEX)
          .getAll(id);
        await Promise.all(
          related.map((complaint) => complaintStore.delete(complaint.id)),
        );
        await purchaseStore.delete(id);
        await tx.done;
      } catch (error) {
        await tx.done.catch(() => undefined);
        throw error;
      }
    },
  );
}

export async function listComplaints(): Promise<Complaint[]> {
  return withDatabase(dbMessage('db.loadComplaints'), (db) =>
    db.getAll(COMPLAINT_STORE),
  );
}

export async function listComplaintsByPurchase(
  purchaseId: string,
): Promise<Complaint[]> {
  return withDatabase(dbMessage('db.loadPurchaseComplaints'), (db) =>
    db.getAllFromIndex(
      COMPLAINT_STORE,
      COMPLAINT_BY_PURCHASE_INDEX,
      purchaseId,
    ),
  );
}

export async function createComplaint(
  input: ComplaintInput,
): Promise<Complaint> {
  const now = new Date().toISOString();
  const complaint: Complaint = {
    id: crypto.randomUUID(),
    purchaseId: input.purchaseId,
    fault: input.fault,
    startedDate: input.startedDate,
    message: input.message,
    language: input.language,
    status: input.status ?? 'open',
    createdAt: now,
    updatedAt: now,
  };

  await withDatabase(
    dbMessage('db.saveComplaint'),
    async (db) => {
      await db.add(COMPLAINT_STORE, complaint);
    },
  );

  return complaint;
}

export async function updateComplaintStatus(
  id: string,
  status: ComplaintStatus,
): Promise<Complaint> {
  return withDatabase(
    dbMessage('db.updateComplaint'),
    async (db) => {
      const tx = db.transaction(COMPLAINT_STORE, 'readwrite');
      const store = tx.objectStore(COMPLAINT_STORE);

      try {
        const existing = await store.get(id);
        if (!existing) {
          throw new Error(dbMessage('db.complaintNotFound'));
        }

        const updated: Complaint = {
          ...existing,
          status,
          updatedAt: new Date().toISOString(),
        };

        await store.put(updated);
        await tx.done;
        return updated;
      } catch (error) {
        await tx.done.catch(() => undefined);
        throw error;
      }
    },
  );
}

export async function deleteComplaint(id: string): Promise<void> {
  await withDatabase(
    dbMessage('db.deleteComplaint'),
    async (db) => {
      await db.delete(COMPLAINT_STORE, id);
    },
  );
}

export type ImportMode = 'merge' | 'replace';

export type ImportResult = {
  purchases: number;
  complaints: number;
};

export async function importData(
  mode: ImportMode,
  data: { purchases: readonly Purchase[]; complaints: readonly Complaint[] },
): Promise<ImportResult> {
  return withDatabase(
    dbMessage('db.restoreBackup'),
    async (db) => {
      const tx = db.transaction([PURCHASE_STORE, COMPLAINT_STORE], 'readwrite');
      const purchaseStore = tx.objectStore(PURCHASE_STORE);
      const complaintStore = tx.objectStore(COMPLAINT_STORE);

      try {
        if (mode === 'replace') {
          await Promise.all([
            purchaseStore.clear(),
            complaintStore.clear(),
          ]);
        }
        const writes: Array<Promise<unknown>> = [
          ...data.purchases.map(async (purchase) => {
            await purchaseStore.put(purchase);
          }),
          ...data.complaints.map(async (complaint) => {
            await complaintStore.put(complaint);
          }),
        ];
        await Promise.all(writes);
        await tx.done;
      } catch (error) {
        try {
          tx.abort();
        } catch {
          // The transaction may already be aborted by a failed request.
        }
        await tx.done.catch(() => undefined);
        throw error;
      }

      return {
        purchases: data.purchases.length,
        complaints: data.complaints.length,
      };
    },
  );
}

export type DeleteSampleResult = {
  purchases: number;
  complaints: number;
};

export async function deleteSampleData(): Promise<DeleteSampleResult> {
  return withDatabase(
    dbMessage('db.removeSamples'),
    async (db) => {
      const tx = db.transaction([PURCHASE_STORE, COMPLAINT_STORE], 'readwrite');
      const purchaseStore = tx.objectStore(PURCHASE_STORE);
      const complaintStore = tx.objectStore(COMPLAINT_STORE);

      try {
        const allPurchases = await purchaseStore.getAll();
        const samples = allPurchases.filter((purchase) => purchase.isSample);
        let complaintCount = 0;
        for (const sample of samples) {
          const related = await complaintStore
            .index(COMPLAINT_BY_PURCHASE_INDEX)
            .getAll(sample.id);
          for (const complaint of related) {
            await complaintStore.delete(complaint.id);
            complaintCount += 1;
          }
          await purchaseStore.delete(sample.id);
        }
        await tx.done;
        return { purchases: samples.length, complaints: complaintCount };
      } catch (error) {
        await tx.done.catch(() => undefined);
        throw error;
      }
    },
  );
}
