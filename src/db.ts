import type { Category, StoredPhoto } from './types';

const DB_NAME = 'lichtblick-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB ist nicht verfügbar'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Datenbank konnte nicht geöffnet werden'));
    request.onblocked = () => reject(new Error('Datenbank ist blockiert'));
  });
  dbPromise.catch(() => {
    dbPromise = null;
  });
  return dbPromise;
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Datenbankfehler'));
    tx.onabort = () => reject(tx.error ?? new Error('Datenbankfehler'));
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Datenbankfehler'));
  });
}

export async function idbGetAllPhotos(): Promise<StoredPhoto[]> {
  const db = await openDb();
  const tx = db.transaction('photos', 'readonly');
  return requestResult(tx.objectStore('photos').getAll() as IDBRequest<StoredPhoto[]>);
}

export async function idbPutPhoto(photo: StoredPhoto): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('photos', 'readwrite');
  tx.objectStore('photos').put(photo);
  await transactionDone(tx);
}

export async function idbDeletePhoto(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('photos', 'readwrite');
  tx.objectStore('photos').delete(id);
  await transactionDone(tx);
}

export type DbChanges = {
  put?: StoredPhoto[];
  remove?: string[];
  categories?: Category[];
  seeded?: boolean;
};

/** Schreibt alle Änderungen in einer Transaktion – ganz oder gar nicht. */
export async function idbApplyChanges({ put = [], remove = [], categories, seeded }: DbChanges): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(['photos', 'meta'], 'readwrite');
  const photoStore = tx.objectStore('photos');
  const metaStore = tx.objectStore('meta');
  for (const id of remove) photoStore.delete(id);
  for (const photo of put) photoStore.put(photo);
  if (categories) metaStore.put(categories, 'categories');
  if (seeded !== undefined) metaStore.put(seeded, 'seeded');
  await transactionDone(tx);
}

async function getMeta<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  const tx = db.transaction('meta', 'readonly');
  const value = await requestResult(tx.objectStore('meta').get(key) as IDBRequest<T | undefined>);
  return value ?? undefined;
}

export async function loadCategories(): Promise<Category[]> {
  return (await getMeta<Category[]>('categories')) ?? [];
}

export async function wasSeeded(): Promise<boolean> {
  return Boolean(await getMeta<boolean>('seeded'));
}

export function storageErrorMessage(error: unknown, fallback: string): string {
  const quota =
    error instanceof DOMException && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED');
  return quota ? 'Der Speicher ist voll. Sichere deine Fotos über „Backup“ und lösche danach einige Fotos.' : fallback;
}
