import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Purchase, PurchaseFields } from '../types';

const DB_NAME = 'pakka-bill';
const DB_VERSION = 1;
const STORE_NAME = 'purchases';

interface PakkaBillDB extends DBSchema {
  purchases: {
    key: string;
    value: Purchase;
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
    upgrade(database) {
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'id' });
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
    (db) => db.getAll(STORE_NAME),
  );
}

export async function getPurchase(id: string): Promise<Purchase | undefined> {
  return withDatabase(
    'Pakka Bill could not load that purchase from local storage.',
    (db) => db.get(STORE_NAME, id),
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
      await db.add(STORE_NAME, purchase);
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
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);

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
      await db.delete(STORE_NAME, id);
    },
  );
}
