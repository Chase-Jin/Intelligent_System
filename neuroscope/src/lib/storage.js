export function loadLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(`neuroscope-${key}`)) ?? fallback; } catch { return fallback; }
}
export function saveLocal(key, value) {
  try { localStorage.setItem(`neuroscope-${key}`, JSON.stringify(value)); return true; } catch { return false; }
}
let database;
function db() {
  if (!database) database = new Promise((resolve, reject) => {
    const request = indexedDB.open('neuroscope-library', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('imports', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return database;
}
export async function getImports() {
  const instance = await db();
  return new Promise((resolve, reject) => {
    const request = instance.transaction('imports').objectStore('imports').getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function putImport(model) {
  const instance = await db();
  return new Promise((resolve, reject) => {
    const transaction = instance.transaction('imports', 'readwrite');
    transaction.objectStore('imports').put(model);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}
const sourceCache = new Map();
export async function getSource(model) {
  if (model.source) return model.source;
  if (!sourceCache.has(model.file)) {
    const request = fetch(`${import.meta.env.BASE_URL}sources/${model.file.replace(/\.[^.]+$/, '')}.json`).then(response => {
      if (!response.ok) throw new Error('源文件加载失败');
      return response.json();
    }).catch(error => { sourceCache.delete(model.file); throw error; });
    sourceCache.set(model.file, request);
  }
  return sourceCache.get(model.file);
}
