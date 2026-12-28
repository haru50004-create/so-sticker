// Saves everything on this phone (IndexedDB). Falls back to memory when the browser refuses.
const STORES = ['entries', 'thumbs', 'photos', 'meta'];
let db = null;
const mem = Object.fromEntries(STORES.map(s => [s, new Map()]));
export const saves = () => !!db;
export const open = () => new Promise(done => {
  try {
    const q = indexedDB.open('so-sticker', 1);
    q.onupgradeneeded = () => STORES.forEach(s => q.result.createObjectStore(s, { keyPath: 'id' }));
    q.onsuccess = () => { db = q.result; db.onversionchange = () => db.close(); done(); };
    q.onerror = q.onblocked = () => done();
  } catch { done(); }
});
const ask = q => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
export const get = (s, id) => db ? ask(db.transaction(s).objectStore(s).get(id)) : Promise.resolve(mem[s].get(id));
export const all = s => db ? ask(db.transaction(s).objectStore(s).getAll()) : Promise.resolve([...mem[s].values()]);
/** ops: [store, 'put', value] or [store, 'delete', id] or [store, 'clear']. All of them are saved, or none. */
export const write = ops => db ? new Promise((ok, no) => {
  const x = db.transaction(STORES, 'readwrite');
  x.oncomplete = () => ok(); x.onerror = x.onabort = () => no(x.error);
  for (const [s, o, v] of ops) o === 'clear' ? x.objectStore(s).clear() : x.objectStore(s)[o](v);
}) : Promise.resolve(ops.forEach(([s, o, v]) => o === 'put' ? mem[s].set(v.id, v) : o === 'clear' ? mem[s].clear() : mem[s].delete(v)));
