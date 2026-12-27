import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  Complaint,
  ComplaintInput,
  ComplaintStatus,
  Purchase,
  PurchaseFields,
} from '../types';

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
      rejectBlocked?.(
        new Error(
          'Pakka Bill could not open its local database because another tab is blocking it. Close the other Pakka Bill tabs and try again.',
        ),
      );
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
    throw toError(error, 'Pakka Bill could not open its local database.');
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
  return withDatabase(
    'Pakka Bill could not load your purchases from local storage.',
    (db) => db.getAll(PURCHASE_STORE),
  );
}

export async function getPurchase(id: string): Promise<Purchase | undefined> {
  return withDatabase(
    'Pakka Bill could not load that purchase from local storage.',
    (db) => db.get(PURCHASE_STORE, id),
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
    'Pakka Bill could not save the purchase to local storage.',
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
    'Pakka Bill could not update the purchase in local storage.',
    async (db) => {
      const tx = db.transaction(PURCHASE_STORE, 'readwrite');
      const store = tx.objectStore(PURCHASE_STORE);

      try {
        const existing = await store.get(id);
        if (!existing) {
          throw new Error('Purchase not found.');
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
    'Pakka Bill could not delete the purchase from local storage.',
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
  return withDatabase(
    'Pakka Bill could not load your complaints from local storage.',
    (db) => db.getAll(COMPLAINT_STORE),
  );
}

export async function listComplaintsByPurchase(
  purchaseId: string,
): Promise<Complaint[]> {
  return withDatabase(
    'Pakka Bill could not load complaints for this purchase from local storage.',
    (db) =>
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
    'Pakka Bill could not save the complaint to local storage.',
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
    'Pakka Bill could not update the complaint in local storage.',
    async (db) => {
      const tx = db.transaction(COMPLAINT_STORE, 'readwrite');
      const store = tx.objectStore(COMPLAINT_STORE);

      try {
        const existing = await store.get(id);
        if (!existing) {
          throw new Error('Complaint not found.');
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
    'Pakka Bill could not delete the complaint from local storage.',
    async (db) => {
      await db.delete(COMPLAINT_STORE, id);
    },
  );
}
