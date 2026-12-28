// Резервная копия одним файлом. Восстановление объединяет: побеждает то, что новее, и ничего не пропадает.
import * as vault from "./vault.js";
import { openZip, zipper } from "./zip.js";
import { take } from "./add.js";
import { Sorry } from "./sorry.js";
const LOCAL = ["shelf", "reader", "look", "goals", "shelves", "inks", "pace", "mysort"], enc = new TextEncoder(), dec = new TextDecoder();
export async function make(withBooks, say = () => {}) {
  const z = zipper(), books = (await vault.all("books")).filter(b => !b.gone), local = {}; for (const k of LOCAL) { const v = localStorage.getItem(k); if (v) local[k] = v; } for (const b of books) { const q = localStorage.getItem("at:" + b.id); if (q) local["at:" + b.id] = q; }
  z.add("polka.json", enc.encode(JSON.stringify({ format: "polka-backup", version: 1, made: Date.now(), local, books: books.map(({ parts, cover, css, faces, text, pages, ...b }) => b), notes: await vault.all("notes"), maps: await vault.all("maps"), days: await vault.all("days") })));
  if (withBooks) for (const [i, b] of books.entries()) { const f = await vault.get("files", b.id); if (f) z.add(`books/${b.id}/${(f.name || "book").replace(/[\/\\]/g, "_")}`, new Uint8Array(await vault.unpack(f).arrayBuffer())); say((i + 1) / books.length); }
  const d = new Date(), p = n => String(n).padStart(2, "0"); try { localStorage.setItem("copied", Date.now()); } catch { /* напомним ещё раз */ } return new File([z.done()], `polka-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.zip`, { type: "application/zip" });
}
export async function isCopy(file) { try { const z = await openZip(file, true); return z.has("polka.json") ? z : null; } catch { return null; } }
export async function restore(zip, say = () => {}) { // → { books, notes, lost: [названия книг, чьих файлов в копии нет] }
  let j; try { j = JSON.parse(dec.decode(await zip.bytes("polka.json"))); } catch { throw new Sorry("broken"); } if (j.format !== "polka-backup" || !(j.version <= 1)) throw new Sorry("broken");
  const out = { books: 0, notes: 0, lost: [] }, have = new Map((await vault.all("books")).filter(b => !b.gone).map(b => [b.id, b])), num = v => typeof v === "number" && isFinite(v) ? v : 0;
  for (const [i, b] of (Array.isArray(j.books) ? j.books : []).entries()) { if (!b || !/^[\w-]{3,40}$/.test(b.id)) continue; const user = { title: String(b.title || ""), author: String(b.author || ""), series: String(b.series || ""), num: String(b.num || ""), at: num(b.at), far: num(b.far), done: !!b.done, added: num(b.added), opened: num(b.opened), saved: num(b.saved), finished: num(b.finished) || undefined, hidden: !!b.hidden, look: b.look && typeof b.look === "object" ? b.look : undefined, tags: Array.isArray(b.tags) ? b.tags.map(String) : undefined, view: b.view };
    const old = have.get(b.id); if (old) { if (user.saved > (old.saved || 0)) await vault.change("books", b.id, r => ({ ...r, ...user, far: Math.max(r.far || 0, user.far) })); continue; }
    const name = zip.names.find(n => n.startsWith(`books/${b.id}/`)); if (!name) { out.lost.push(user.title); continue; } try { await take(new File([await zip.slice(name) || await zip.bytes(name)], name.split("/").pop()), { id: b.id, keep: user }); out.books++; } catch (e) { if (e?.name === "QuotaExceededError" || e.code === "full") throw e; out.lost.push(user.title); } say((i + 1) / j.books.length); }
  for (const s of ["notes", "maps", "days"]) for (const x of Array.isArray(j[s]) ? j[s] : []) { if (typeof x?.id !== "string") continue; const o = await vault.get(s, x.id); if (!o || num(x.saved) > num(o.saved)) { if (s === "days" && o && num(o.s) > num(x.s)) continue; await vault.put(s, x); if (s === "notes" && !o) out.notes++; } }
  const loc = j.local && typeof j.local === "object" ? j.local : {}, parse = v => { try { return JSON.parse(v); } catch { return null; } }; const shelf = parse(loc.shelf); if (shelf) { const now = parse(localStorage.getItem("shelf")) || {}; for (const [k, v] of Object.entries(shelf)) if (/^[\w-]+$/.test(k) && v && typeof v === "object" && !(num(now[k]?.saved) >= num(v.saved))) now[k] = v; localStorage.setItem("shelf", JSON.stringify(now)); }
  for (const k of LOCAL.slice(1)) if (typeof loc[k] === "string" && !localStorage.getItem(k)) localStorage.setItem(k, loc[k]); for (const [k, v] of Object.entries(loc)) if (/^at:[\w-]+$/.test(k) && typeof v === "string") { const a = parse(v), b = parse(localStorage.getItem(k)); if (a && !(b && b.t >= a.t)) localStorage.setItem(k, v); } return out;
}
export const due = n => { try { return n > 0 && Date.now() - (+localStorage.getItem("copied") || 0) > 30 * 864e5; } catch { return false; } };
