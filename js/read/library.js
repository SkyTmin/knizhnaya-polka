// Книги читателя: список в памяти, карточка на полке, добавление, сведения, удаление.
import * as vault from "./vault.js";
import { take, thumb } from "./add.js";
import { Sorry, sayError } from "./sorry.js";
import { t, tn } from "../say.js";

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const mine = { list: [], covers: new Map(), ready: false };
const PAINTS = ["#7a3b2e", "#2f5d62", "#5b4b8a", "#8a5a14", "#1f5a44", "#8a2a4f", "#3a4a63", "#6b6322"]; export const hue = b => PAINTS[[...(b.hash || b.id)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % PAINTS.length];
export async function load() {
  try { mine.list = (await vault.all("books")).filter(b => !b.gone).map(fresh); } catch { mine.list = []; mine.off = true; } mine.ready = true; mine.list.sort((a, b) => (b.opened || b.added) - (a.opened || a.added)); return mine.list;
}
function fresh(b) { try { const q = JSON.parse(localStorage.getItem("at:" + b.id) || "null"); if (q && q.t > (b.saved || 0)) { b.at = q.at; b.away = q.away; if (q.tat != null) b.tat = q.tat; b.far = Math.max(b.far || 0, q.far || 0); b.saved = q.t; } } catch { /* хватит того, что в базе */ } return b; } // последнее место записано ещё и сюда: успевает даже при внезапном закрытии
export const find = id => mine.list.find(b => b.id === id);
export async function update(id, f) { const b = find(id), live = b ? { at: b.at, far: b.far, away: b.away, tat: b.tat } : {}, r = await vault.change("books", id, x => x && { ...x, ...live, ...f(x), saved: Date.now() }); if (!r) return null; /* место в памяти всегда свежее, чем в базе */ if (b) { for (const k of Object.keys(b)) delete b[k]; Object.assign(b, r); } else mine.list.unshift(r); return r; }
export function cover(b) { if (!b.cover) return null; if (!mine.covers.has(b.id)) mine.covers.set(b.id, URL.createObjectURL(vault.unpack(b.cover))); return mine.covers.get(b.id); }
export const share = b => b.done ? 1 : b.kind === "pages" ? (b.far || b.at || 0) / Math.max(1, b.chars - 1) : (b.far || b.at || 0) / (b.chars || 1);
export const DOTS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="19" cy="12" r="2.1"/></svg>', dots = b => `<button class="bookdots" data-more="${esc(b.id)}" aria-label="${t("Сведения о книге")}: ${esc(b.title)}">${DOTS}</button>`;
export function card(b) { // обложка на полке
  const c = cover(b), p = Math.round(share(b) * 100), kind = b.format.toUpperCase();
  return `<div class="slot"><a class="vol own" href="#chitat=${esc(b.id)}" data-own="${esc(b.id)}" style="--spine:${hue(b)}" aria-label="${esc(b.title)}">${c ? `<img class="face" src="${c}" alt="" loading="lazy">` : `<span class="blank"><b>${esc(b.title)}</b><i></i><span>${esc(b.author)}</span></span>`}<span class="p"><i style="width:${p}%"></i>${b.done ? t("Прочитана") : p || b.opened ? `${p}%` : `<em>${t("Новая")}</em>`}</span></a>${dots(b)}</div>`;
}
export const ACCEPT = ""; // айфон прячет незнакомые форматы, если их перечислить, поэтому пускаем любой файл и разбираемся сами

/* ---------- Добавление ---------- */
export async function bring(files, ui) { // ui: { card: диалог, redraw(), done(id) }
  files = [...files]; const queue = files.length > 1 ? await (await import("./formats/audio.js")).gather(files).catch(() => files) : files, ok = [], twins = [], bad = [], box = ui.card; let i = 0, stop = false; if (!queue.length) return; busy = true;
  box.innerHTML = `<div class="adding"><div class="addstack" aria-hidden="true"><i></i><i></i><i></i></div><h2>${t("Ставлю на полку")}</h2><p id="addname" role="status"></p><div class="meter"><i id="addbar"></i></div><div id="addask"></div></div>`; if (!box.open) box.showModal(); const shut = e => { e.preventDefault(); }; box.addEventListener("cancel", shut);
  const ask = again => new Promise(r => { const a = box.querySelector("#addask"); a.innerHTML = `<form><label>${again ? t("Не подошёл. Попробуй ещё раз") : t("Файл закрыт паролем. Введи его")}<input type="password" autocomplete="off"></label><button class="go">${t("Открыть")}</button><button type="button" class="plainbtn">${t("Пропустить")}</button></form>`; a.querySelector("input").focus(); a.querySelector("form").onsubmit = e => { e.preventDefault(); const v = a.querySelector("input").value; a.innerHTML = ""; r(v); }; a.querySelector("[type=button]").onclick = () => { a.innerHTML = ""; r(null); }; });
  while (i < queue.length && !stop) { const f = queue[i++]; box.querySelector("#addname").textContent = queue.length > 1 ? t("{n} из {m}: {name}", { n: i, m: queue.length, name: f.name }) : f.name; const bar = box.querySelector("#addbar"); bar.style.width = "4%";
    try { const r = await take(f, { ask, say: x => { bar.style.width = Math.max(4, Math.round(x * 100)) + "%"; } }); if (r.pack) { queue.splice(i, 0, ...r.pack); continue; } (r.twin ? twins : ok).push(r.id); } catch (e) { console.error(e); bad.push([f.name, sayError(e)]); if (e?.code === "nostore" || e?.code === "full" || e?.name === "QuotaExceededError") stop = true; } }
  box.removeEventListener("cancel", shut); busy = false; await load(); ui.redraw(); const all = [...ok, ...twins], b = all.length && find(all[0]);
  if (!bad.length && all.length === 1 && ok.length === 1) { box.innerHTML = info(b, true); return all; }
  box.innerHTML = `<div class="added"><button class="x" aria-label="${t("Закрыть")}">×</button><h2>${ok.length ? t("На полке") + ": " + tn(ok.length, "новая книга", "новые книги", "новых книг") : twins.length ? t("Эта книга уже на полке") : t("Не получилось")}</h2>${bad.map(([n, w]) => `<p class="badfile"><b>${esc(n)}</b>${esc(w)}</p>`).join("")}${twins.length && ok.length ? `<p class="dim">${t("Уже были на полке")}: ${twins.map(x => esc(find(x)?.title)).join(", ")}</p>` : ""}${b && all.length === 1 ? `<a class="go" href="#chitat=${esc(b.id)}" data-read>${t("Читать")}</a>` : ""}</div>`;
  return all;
}
const mb = n => n > 1e6 ? (n / 1e6).toFixed(n > 1e7 ? 0 : 1).replace(".", ",") + " " + t("МБ") : Math.max(1, Math.round(n / 1e3)) + " " + t("КБ");
const spell = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? t("{n} мин", { n: m }) : t("{n} ч", { n: Math.floor(m / 60) }) + (m % 60 ? " " + t("{n} мин", { n: m % 60 }) : ""); };
export function info(b, just, extra = "", tied = false) { // tied: книга стоит на полке вместе со своей картой
  const c = cover(b), started = share(b) > 0 && !b.done;
  return `<div class="about" data-id="${esc(b.id)}"><button class="x" aria-label="${t("Закрыть")}">×</button>${just ? `<p class="tag">${t("Книга на полке")}</p>` : ""}<div class="abtop">${c ? `<img src="${c}" alt="">` : `<span class="blank mini" style="--spine:${hue(b)}"><b>${esc(b.title)}</b></span>`}<div><h2>${esc(b.title)}</h2>${b.author ? `<p>${esc(b.author)}</p>` : ""}${b.series ? `<p class="dim">${esc(b.series)}${b.num ? ", " + esc(b.num) : ""}</p>` : ""}<p class="dim">${b.format.toUpperCase()}, ${mb(b.size)}${b.kind === "pages" ? ", " + tn(b.chars, "страница", "страницы", "страниц") : b.kind === "audio" ? ", " + spell(b.chars) : ""}</p></div></div>
  <a class="go fullw" href="#chitat=${esc(b.id)}" data-read>${b.kind === "audio" ? started ? t("Слушать дальше") : b.done ? t("Послушать снова") : t("Слушать") : started ? t("Читать дальше") : b.done ? t("Перечитать") : t("Читать")}</a>${extra}${b.about ? `<details${just ? " open" : ""}><summary>${t("О чём книга")}</summary><p>${esc(b.about)}</p></details>` : ""}
  ${just ? "" : `<div class="deeds"><button class="endit" data-do="${b.done ? "undone" : "done"}">${b.done ? "" : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l5 5L19.500 7"/></svg>`}${b.done ? t("Снять «Прочитана»") : t("Книга прочитана")}</button><button data-do="tags">${t("Подборки")}</button><button data-do="edit">${t("Исправить название")}</button><button data-do="save">${t("Сохранить файл")}</button><button data-do="${b.hidden ? "unhide" : "hide"}">${b.hidden ? t("Показать на полке") : t("Скрыть с полки")}</button><button data-do="gone" class="risky">${tied ? t("Убрать файл, карта останется") : t("Убрать с полки")}</button></div>`}</div>`;
}
export function edit(b) { return `<form class="about edit" data-id="${esc(b.id)}"><button type="button" class="x" aria-label="${t("Закрыть")}">×</button><h2>${t("Исправить название")}</h2><label>${t("Название")}<input name="title" value="${esc(b.title)}" maxlength="300" required></label><label>${t("Автор")}<input name="author" value="${esc(b.author)}" maxlength="200"></label><label>${t("Серия")}<input name="series" value="${esc(b.series)}" maxlength="120"></label><label class="filebtn">${t("Выбрать обложку")}<input type="file" accept="image/*" name="cover"></label><button class="go fullw">${t("Сохранить")}</button></form>`; }
export async function saveEdit(form) { const id = form.dataset.id, f = form.elements, pic = f.cover.files[0] && await thumb(f.cover.files[0]); if (pic && mine.covers.has(id)) { URL.revokeObjectURL(mine.covers.get(id)); mine.covers.delete(id); } return update(id, () => ({ title: f.title.value.trim(), author: f.author.value.trim(), series: f.series.value.trim(), ...(pic ? { cover: pic } : {}) })); }
export async function original(b) { const r = await vault.get("files", b.id); if (!r) throw new Sorry("broken"); return new File([vault.unpack(r)], r.name || b.title + "." + b.format, { type: r.type || "application/octet-stream" }); }
export async function hand(file) { // отдать файл человеку: на телефоне через «Поделиться», на компьютере скачать
  if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e?.name === "AbortError") return false; }
  return save(file);
}
export function save(file) { // просто скачать
  const u = URL.createObjectURL(file), a = document.createElement("a"); a.href = u; a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); return true;
}
export async function away(id) { await update(id, () => ({ gone: Date.now() })); mine.list = mine.list.filter(b => b.id !== id); } // сначала прячем: можно передумать
export async function back(id) { await vault.change("books", id, b => { if (!b) return null; const { gone, ...r } = b; return { ...r, saved: Date.now() }; }); await load(); }
export async function sweep() { // убираем удалённое и обрывки книг, которые не успели добавиться
  try { const books = await vault.all("books"), have = new Set(books.map(b => b.id)); for (const b of books) if (b.gone && Date.now() - b.gone > 6e4) { await vault.erase(b.id); await vault.erase(b.id + ":text"); try { localStorage.removeItem("at:" + b.id); } catch { /* ничего */ } }
    if (busy) return; const lost = new Set(); for (const s of ["files", "parts", "assets"]) for (const k of await vault.keys(s)) { const id = [].concat(k)[0]; if (!have.has(id.replace(/:text$/, ""))) lost.add(id); } if (!busy) for (const id of lost) await vault.erase(id); } catch { /* в другой раз */ }
}
let busy = false;
