// Книги лежат в большой памяти браузера (IndexedDB). Здесь только «положить» и «достать», без знаний о книгах.
import { Sorry } from "./sorry.js";
// books: сведения о книге; files: сам файл; parts: куски текста [книга, номер]; assets: картинки и шрифты [книга, ключ]; notes: пометки; maps: карты; days: минуты чтения по дням; keep: разное
const STORES = { books: "id", files: "id", parts: ["id", "n"], assets: ["id", "key"], notes: "id", maps: "id", days: "id", keep: "id" };
let base = null, opening = null;
export const open = () => opening ||= new Promise((ok, no) => {
  if (!globalThis.indexedDB) return no(new Sorry("nostore")); let q; try { q = indexedDB.open("polka", 1); } catch { return no(new Sorry("nostore")); }
  q.onupgradeneeded = () => { for (const [n, key] of Object.entries(STORES)) if (!q.result.objectStoreNames.contains(n)) q.result.createObjectStore(n, { keyPath: key }); };
  q.onsuccess = () => { base = q.result; base.onversionchange = () => { base.close(); opening = null; }; base.onclose = () => { opening = null; }; ok(base); }; q.onerror = () => { opening = null; no(new Sorry("nostore")); }; q.onblocked = () => {};
});
const run = async (names, mode, work) => { const db = await open(); return new Promise((ok, no) => { let t; try { t = db.transaction(names, mode); } catch (e) { opening = null; return no(e); } let out; t.oncomplete = () => ok(out?.result !== undefined || out instanceof IDBRequest ? out.result : out); t.onabort = () => no(t.error || new Error("abort")); t.onerror = () => {}; out = work(t); }); };
export const get = (s, key) => run(s, "readonly", t => t.objectStore(s).get(key));
export const all = s => run(s, "readonly", t => t.objectStore(s).getAll());
export const keys = s => run(s, "readonly", t => t.objectStore(s).getAllKeys());
export const put = (s, v) => run(s, "readwrite", t => { t.objectStore(s).put(v); });
export const del = (s, key) => run(s, "readwrite", t => { t.objectStore(s).delete(key); });
export const range = (s, id) => run(s, "readonly", t => t.objectStore(s).getAll(IDBKeyRange.bound([id], [id, []])));
export const erase = id => run(["books", "files", "parts", "assets"], "readwrite", t => { t.objectStore("books").delete(id); t.objectStore("files").delete(id); for (const s of ["parts", "assets"]) t.objectStore(s).delete(IDBKeyRange.bound([id], [id, []])); });
// меняем запись, не теряя того, что в ней успели поменять рядом
export const change = (s, key, f) => run(s, "readwrite", t => { const o = t.objectStore(s), q = o.get(key), out = {}; q.onsuccess = () => { const v = f(q.result); if (v) { o.put(v); out.result = v; } }; return out; });
// картинки храним байтами: старые айфоны теряли в базе сами файлы
export const pack = async blob => blob.size > 4e7 ? { blob: new Blob([blob], { type: blob.type }), type: blob.type } : { data: await blob.arrayBuffer(), type: blob.type }; // а большую запись целиком в память не поднять, её кладём файлом
export const unpack = r => r && (r.blob || new Blob([r.data], { type: r.type || "" }));
export async function room() { try { const e = await navigator.storage.estimate(); return { used: e.usage || 0, all: e.quota || 0 }; } catch { return null; } }
export async function stay() { try { return await navigator.storage.persisted() || await navigator.storage.persist(); } catch { return false; } }
