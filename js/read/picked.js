// Меню у выделенных слов. Своё меню айфона (словарь, перевод) остаётся вверху, наше стоит внизу и ему не мешает.
import * as reader from "./reader.js";
import * as marks from "./marks.js";
import * as grab from "./grab.js";
import * as meaning from "./meaning.js";
import { t, quoted } from "../say.js";
let bar = null, sel = null, later = 0;
const icon = { note: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>', find: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', wiki: '<path d="M3 6l4 12 5-10 5 10 4-12"/>', tr: '<path d="M4 6h9M8.5 4v2M11 6c-1 4-4 7-7 8M6 9c1 2 4 4 6 5M13 20l4-10 4 10M14.5 17h5"/>', share: '<path d="M12 15V4M8 8l4-4 4 4M5 12v8h14v-8"/>', pic: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 17l5-5 4 4 3-3 4 4"/>', say: '<path d="M4 10v4h4l5 4V6L8 10zM16 9c1.500 1.500 1.500 4.500 0 6"/>', wide: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M4 12h16"/>', dict: '<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 9h6M9 13h4"/>' };
export const actions = []; // другие части добавляют сюда свои кнопки: { id, icon, name, show(sel), run(sel) }
function read() { const { eng } = reader.now(), s = eng?.selection?.(); if (!s || !s.text.trim()) return null; return s; }
let pressed = 0; // палец на нашем меню: айфон в этот миг снимает выделение, но меню прятать рано
function look() { if (!reader.now().eng || document.querySelector("dialog[open]") || Date.now() - pressed < 700) return; if (grab.busy()) return hide(); const s = read(); if (!s) return hide(); if (sel && bar && !bar.hidden && sel.a != null && sel.a === s.a && sel.b === s.b) return; sel = s; show(); }
export function watch() { document.addEventListener("selectionchange", () => { clearTimeout(later); later = setTimeout(look, 180); }); }
export const fingers = () => { clearTimeout(later); look(); };
export function hide() { if (bar) bar.hidden = true; }
function show() {
  const { root } = reader.now(); if (!bar?.isConnected) { bar = document.createElement("div"); bar.id = "pickbar"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", t("Что сделать с выделенным")); root.append(bar); bar.addEventListener("pointerdown", e => { pressed = Date.now(); if (e.pointerType === "mouse") e.preventDefault(); }); bar.addEventListener("touchend", () => { pressed = Date.now(); }); bar.addEventListener("click", act); } reader.toggle(false);
  const wide = grab.wider(), few = meaning.fits(sel.text), b = (id, n) => `<button data-a="${id}">${reader.svg(icon[id])}<span>${n}</span></button>`; bar.innerHTML = `${marks.inks(null)}<div class="pickrow">${few ? b("dict", t("Словарь")) : ""}${wide ? b("wide", wide.whole ? t("Весь абзац") : t("Предложение")) : ""}${b("note", t("Заметка"))}${b("copy", t("Копировать"))}${b("find", t("Найти"))}${actions.filter(a => a.show?.(sel) !== false).map(a => `<button data-x="${a.id}">${reader.svg(a.icon)}<span>${a.name()}</span></button>`).join("")}${b("tr", t("Перевести"))}${b("wiki", t("Википедия"))}${b("say", t("Вслух"))}${b("pic", t("Картинкой"))}${b("share", t("Отправить"))}</div>`; bar.hidden = false; const toast = document.getElementById("rsay"); if (toast) toast.hidden = true; bar.classList.toggle("lifted", low());
}
const low = () => { // выделено внизу страницы: меню поднимаем наверх, чтобы не закрыть слова
  const { eng, root } = reader.now(), r = sel.a != null && eng.range ? marks.pieces(eng, sel.a, sel.b).flatMap(x => [...x.getClientRects()]) : [...(getSelection()?.rangeCount ? getSelection().getRangeAt(0).getClientRects() : [])], h = root.getBoundingClientRect(), v = r.filter(q => q.right > h.left && q.left < h.right && q.bottom > h.top && q.top < h.bottom); if (!v.length) return false; const top = Math.min(...v.map(q => q.top)), end = Math.max(...v.map(q => q.bottom)); return end > h.bottom - 175 && top > h.top + 120; };
const nearby = s => { const { eng } = reader.now(); try { const r = s.a != null && eng.range?.(Math.max(0, s.a - 60), s.b + 60); return r ? r.toString().replaceAll("\u00ad", "") : s.text; } catch { return s.text; } }; // что стоит вокруг слова: вдруг это выражение
const off = () => { getSelection()?.removeAllRanges(); grab.clear(); hide(); }, web = u => window.open(u, "_blank", "noopener");
async function act(e) {
  const s = sel, c = e.target.closest("[data-ink]"), a = e.target.closest("[data-a]")?.dataset.a, x = e.target.closest("[data-x]")?.dataset.x; if (!s) return; const text = s.text.trim(), { b } = reader.now(), lang = document.documentElement.lang, wl = (b.lang || lang).slice(0, 2).toLowerCase(), wiki = /^[a-z]{2}$/.test(wl) ? wl : lang;
  if (a === "wide") { const w = grab.wider(); if (w) { grab.take(w.a, w.b); sel = grab.selection(); show(); } return; }
  if (c) { off(); await marks.paint(s, c.dataset.ink); } else if (a === "note") { const q = marks.lay(s, marks.last()); off(); marks.edit(q.m, true); await q.saved; } else if (a === "copy") { try { await navigator.clipboard.writeText(text); reader.say(t("Скопировано")); } catch { document.execCommand?.("copy"); } off(); }
  else if (a === "find") { off(); (await import("./find.js")).panel(text.slice(0, 60)); } else if (a === "dict") { const around = nearby(s); off(); meaning.panel(text, around, wiki); } else if (a === "wiki") web(`https://${wiki}.wikipedia.org/w/index.php?search=${encodeURIComponent(text.slice(0, 200))}`);
  else if (a === "tr") web(`https://translate.google.com/?sl=auto&tl=${lang === wl ? (lang === "en" ? "ru" : "en") : lang}&op=translate&text=${encodeURIComponent(text.slice(0, 1500))}`); else if (a === "share") { off(); marks.send(`${quoted(text)}\n${b.author ? b.author + ", " : ""}${b.title}`); } else if (a === "pic") { off(); (await import("./quote.js")).open(text, b); } else if (a === "say") { off(); (await import("./aloud.js")).phrase(text); } else if (x) { off(); actions.find(q => q.id === x)?.run(s); }
}
