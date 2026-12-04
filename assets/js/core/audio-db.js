/**
 * Stockage des messages vocaux dans IndexedDB.
 * (localStorage ne peut pas garder de fichiers audio : dans la version
 * précédente, les notes vocales disparaissaient au rechargement.)
 */
const DB_NAME = "santezig-audio";
const STORE = "memos";
let dbPromise;

function open() {
  if (!("indexedDB" in window)) return Promise.reject(new Error("IndexedDB indisponible"));
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function tx(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const result = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(result?.result);
    t.onerror = () => reject(t.error);
  });
}

export const saveMemo = (id, blob) => tx("readwrite", (s) => s.put(blob, id)).catch(() => null);
export const getMemo = (id) => tx("readonly", (s) => s.get(id)).catch(() => null);
export const deleteMemo = (id) => tx("readwrite", (s) => s.delete(id)).catch(() => null);
export const clearMemos = () => tx("readwrite", (s) => s.clear()).catch(() => null);
