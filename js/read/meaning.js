// Карточка «что значит слово». Открывается поверх книги, никуда не уводит и работает без интернета.
import * as reader from "./reader.js";
import * as words from "./words.js";
import { gunzipSync, strFromU8 } from "../../vendor/fflate/fflate.js";
import { t, quoted } from "../say.js";
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), BOX = "slovar";
const plain = async r => strFromU8(gunzipSync(new Uint8Array(await r.arrayBuffer())));
const box = async () => { try { return await caches.open(BOX); } catch { return null; } }; // не везде есть склад: тогда просто качаем
const grabbing = new Map();
function piece(name) { // кусок словаря: из склада в телефоне, а если его там нет, из сети
  if (!grabbing.has(name)) grabbing.set(name, (async () => {
    const key = `dict/${name}?${(await words.head()).v}`, c = await box(), had = await c?.match(key); if (had) return had; const r = await fetch(key); if (!r.ok) throw new Error(name); const b = await r.blob(); try { await c?.put(key, new Response(b)); } catch { /* места нет, прочтём так */ } return new Response(b);
  })().finally(() => grabbing.delete(name)));
  return grabbing.get(name).then(r => r.clone());
}
words.source(async name => { if (name !== "index.bin") return plain(await piece(name)); const r = await fetch("dict/index.bin"); if (!r.ok) throw new Error(name); return plain(r); });
/** Тихо скачать весь словарь, чтобы он был под рукой без связи. Зовём, когда открыта русская книга */
let busy = false; export async function stock() {
  if (busy || !globalThis.caches || navigator.onLine === false || navigator.connection?.saveData) return; busy = true;
  try { const h = await words.head(); if (localStorage.slovar === h.v) return; const c = await box(); if (!c) return; let n = 0;
    const one = async () => { while (n < h.n) await piece(String(n++).padStart(3, "0") + ".bin"); }; await Promise.all([one(), one(), one()]);
    for (const k of await c.keys()) if (!k.url.endsWith("?" + h.v)) await c.delete(k); localStorage.slovar = h.v;
  } catch { /* связь пропала, докачаем в другой раз */ } finally { busy = false; }
}
export const russian = b => b.lang ? /^ru/i.test(b.lang) : /[а-яё]/i.test(b.title || "");
export const fits = s => { const w = s.trim(); return w.length < 60 && /\p{L}/u.test(w) && w.split(/\s+/).length < 6; };

const LONG = 4; // сколько значений видно сразу
const sense = (s, i) => `<li>${s.label ? `<i>${esc(s.label)}</i> ` : ""}${esc(s.g)}${s.ref ? `<div class="wref" data-ref="${esc(s.ref)}"></div>` : ""}</li>`;
const says = l => l.map(p => `<li><b>${esc(p.phrase)}</b>${p.senses.map(s => `<span>${s.label ? `<i>${esc(s.label)}</i> ` : ""}${esc(s.g)}</span>`).join("")}</li>`).join("");
const chips = (l, kind) => `<div class="wchips">${l.map(([v, name]) => `<button data-${kind}="${esc(v)}">${esc(name)}</button>`).join("")}</div>`;
function tailNote(x) { return x === "с" ? t("Частица «-с» прибавляла вежливости: это сокращённое «сударь» или «сударыня».") : t("Слово стоит с частицей «-{x}».", { x }); }
export async function panel(text, around = "", lang = "ru", trail = []) {
  const clean = text.trim().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ""), job = panel.job = {}, site = (w, l = "ru") => `<p class="wsrc">${l === "ru" ? t("Значения из Викисловаря, лицензия CC BY-SA.") + " " : ""}<a href="https://${l}.wiktionary.org/wiki/${encodeURIComponent(w)}" target="_blank" rel="noopener">${t("Открыть на сайте")}</a></p>`;
  let d = null, pane = null; const card = html => { d = reader.sheet(html, "wordcard"); pane = d.querySelector(".inpane"); }, slow = setTimeout(() => panel.job === job && card(`<h2>${esc(clean)}</h2><p class="hint">${t("Ищу…")}</p>`), 250); // обычно ответ готов раньше, и «Ищу» не мелькает
  const live = () => { clearTimeout(slow); return panel.job === job && (!d || (d.open && d.classList.contains("wordcard"))); }, back = trail.length ? `<button class="wback" data-back>${t("Назад")}</button>` : "";
  if (!/[а-яё]/i.test(clean) || (reader.now().b?.lang && !russian(reader.now().b))) { live(); card(`<h2>${esc(clean)}</h2><p>${t("Свой словарь у нас пока только для русских слов.")}</p>${site(clean.toLowerCase(), lang)}`); return; }
  let r, talk = [], all = clean.split(/\s+/);
  try {
    if (all.length > 1) { const got = await Promise.all(all.map(w => words.find(w))); talk = (await words.talk(got.flatMap(x => x.list), clean)).filter(p => p.here); r = { list: [], parts: all.filter((w, i) => got[i].list.length || got[i].parts) }; }
    else { r = await words.find(clean); if (r.list.length) talk = await words.talk(r.list.slice(0, 2), around); }
  } catch { if (live()) card(`${back}<h2>${esc(clean)}</h2><p>${t("Словарь ещё не скачан, а связи нет. Открой любую русскую книгу с интернетом, и он останется в телефоне.")}</p>`); return; }
  if (!live()) return; card(""); let now = 0;
  const draw = () => {
    const e = r.list[now], here = talk.filter(p => p.here).filter((p, i, l) => l.findIndex(q => q.senses[0].g === p.senses[0].g) === i).slice(0, 3), more = talk.filter(p => !p.here).slice(0, 30), head = e ? e.word : clean;
    const notes = [r.tail && tailNote(r.tail), r.front && t("Приставка «{x}» тут значит «{y}».", { x: r.front, y: r.say })].filter(Boolean), others = r.list.map((x, i) => [i, x]).filter(([i]) => i !== now).slice(0, 4);
    pane.innerHTML = `${back}<h2>${esc(head)}</h2>${e ? `<p class="wpos">${esc(e.pos)}${words.key(clean) !== e.key ? ` · ${t("в книге {w}", { w: quoted(esc(clean)) })}` : ""}</p>` : ""}${here.length ? `<div class="where"><h3>${t("Здесь это выражение")}</h3><ul class="wsay">${says(here)}</ul></div>` : ""}${notes.map(n => `<p class="wnote">${esc(n)}</p>`).join("")}`
      + (e ? `<ol class="wlist">${e.senses.slice(0, LONG).map(sense).join("")}</ol>${e.senses.length > LONG ? `<details><summary>${t("Ещё значения: {n}", { n: e.senses.length - LONG })}</summary><ol class="wlist" start="${LONG + 1}">${e.senses.slice(LONG).map(sense).join("")}</ol></details>` : ""}${e.syn.length ? `<h3>${t("Близкие по смыслу")}</h3>${chips([...new Set(e.syn)].map(w => [w, w]), "w")}` : ""}${others.length ? `<h3>${t("Может быть и другое слово")}</h3>${chips(others.map(([i, x]) => [i, `${x.word}, ${x.pos}`]), "n")}` : ""}${more.length ? `<details class="wmore"><summary>${t("Выражения с этим словом: {n}", { n: more.length })}</summary><ul class="wsay">${says(more)}</ul></details>` : ""}`
        : r.parts?.length ? `<p class="hint">${all.length > 1 ? t("Нажми на слово, покажу, что оно значит.") : t("Слово составное, вот его части.")}</p>${chips(r.parts.map(w => [w, w]), "w")}` : `<p>${t("Такого слова в словаре нет.")}${/^[А-ЯЁ]/.test(clean) ? " " + t("Возможно, это имя или фамилия.") : ""}</p>`) + site(e ? e.word.replaceAll("\u0301", "") : clean.toLowerCase());
    refs(pane);
  };
  draw(); d.scrollTop = 0;
  d.onclick = e => { const q = e.target.closest("button"); if (!q || q.classList.contains("x")) return; if (q.dataset.n != null) { now = +q.dataset.n; draw(); d.scrollTop = 0; } else if (q.dataset.w) panel(q.dataset.w, "", "ru", [...trail, [text, around]]); else if ("back" in q.dataset) { const l = trail.slice(), [a, b] = l.pop(); panel(a, b, "ru", l); } };
}
async function refs(pane) { // «то же, что…»: сразу показываем, что значит то слово
  for (const el of pane.querySelectorAll("[data-ref]")) try { const [e] = await words.open(el.dataset.ref); const s = e?.senses.find(x => !x.ref) || e?.senses[0]; if (s && el.isConnected) el.innerHTML = `<button data-w="${esc(el.dataset.ref)}">${esc(e.word)}</button>: ${esc(s.g)}`; } catch { /* нет связи: строка и без этого понятна */ }
}
