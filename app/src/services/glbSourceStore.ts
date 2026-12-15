// threejs-glb-texturas-skinning-v208: o GLB original (com texturas,
// esqueleto e clips) fica em IndexedDB no telemóvel. O localStorage guarda
// só a malha leve de reserva + sourceKey; o Three.js lê o original daqui.
const DB_NAME = 'space-memory-glb-v208';
const STORE = 'sources';
const MAX_BYTES = 30 * 1024 * 1024;
const MAX_ITEMS = 12;

interface StoredSource { key: string; blob: Blob; at: number; name: string }

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB indisponível')); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE, { keyPath: 'key' }); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB falhou'));
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = run(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('IndexedDB falhou'));
    });
  } finally { db.close(); }
}

export async function storeGlbSource(blob: Blob, name: string): Promise<string> {
  if (!blob || blob.size <= 0 || blob.size > MAX_BYTES) throw new Error('GLB fora do limite de 30 MB para guardar o original.');
  const key = `glb_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  await tx('readwrite', (s) => s.put({ key, blob, at: Date.now(), name: name.slice(0, 100) } satisfies StoredSource));
  // Poda: manter os 12 mais recentes para não encher o telemóvel.
  try {
    const all = await tx<StoredSource[]>('readonly', (s) => s.getAll() as IDBRequest<StoredSource[]>);
    const old = [...all].sort((a, b) => b.at - a.at).slice(MAX_ITEMS);
    for (const item of old) await tx('readwrite', (s) => s.delete(item.key));
  } catch { /* poda é opcional */ }
  return key;
}

export async function loadGlbSource(key?: string): Promise<Blob | null> {
  if (!key) return null;
  try {
    const item = await tx<StoredSource | undefined>('readonly', (s) => s.get(key) as IDBRequest<StoredSource | undefined>);
    return item?.blob instanceof Blob ? item.blob : null;
  } catch { return null; }
}
