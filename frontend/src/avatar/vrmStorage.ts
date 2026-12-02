const DB_NAME = 'pathlab-vrm-storage';
const STORE_NAME = 'models';
const SAVED_KEY = 'custom-instructor-vrm';

export interface StoredVrmRecord {
  fileName: string;
  buffer: ArrayBuffer;
  savedAt: number;
}

function openVrmDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open VRM IndexedDB'));
  });
}

export async function saveCustomVrmToBrowser(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  try {
    const db = await openVrmDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record: StoredVrmRecord = {
        fileName: file.name,
        buffer,
        savedAt: Date.now(),
      };
      store.put(record, SAVED_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to store VRM'));
    });
    db.close();
  } catch {
    // Fallback gracefully to in-memory Blob URL if IndexedDB is blocked
  }

  return URL.createObjectURL(new Blob([buffer], { type: 'model/gltf-binary' }));
}

export async function loadSavedVrmFromBrowser(): Promise<{
  objectUrl: string;
  fileName: string;
} | null> {
  try {
    const db = await openVrmDb();
    const record = await new Promise<StoredVrmRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SAVED_KEY);
      req.onsuccess = () => resolve(req.result as StoredVrmRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();

    if (!record || !record.buffer) return null;
    const objectUrl = URL.createObjectURL(
      new Blob([record.buffer], { type: 'model/gltf-binary' }),
    );
    return { objectUrl, fileName: record.fileName };
  } catch {
    return null;
  }
}

export async function clearSavedVrmFromBrowser(): Promise<void> {
  try {
    const db = await openVrmDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(SAVED_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore cleanup error
  }
}
