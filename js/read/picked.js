// Меню у выделенных слов. Своё меню айфона (словарь, перевод) остаётся вверху, наше стоит внизу и ему не мешает.
import * as reader from "./reader.js";
import * as marks from "./marks.js";
import { t } from "../say.js";
let bar = null, sel = null, later = 0;
const icon = { note: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>', find: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', wiki: '<path d="M3 6l4 12 5-10 5 10 4-12"/>', tr: '<path d="M4 6h9M8.5 4v2M11 6c-1 4-4 7-7 8M6 9c1 2 4 4 6 5M13 20l4-10 4 10M14.5 17h5"/>', share: '<path d="M12 15V4M8 8l4-4 4 4M5 12v8h14v-8"/>', pic: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 17l5-5 4 4 3-3 4 4"/>', say: '<path d="M4 10v4h4l5 4V6L8 10zM16 9c1.500 1.500 1.500 4.500 0 6"/>', dict: '<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 9h6M9 13h4"/>' };
export const actions = []; // другие части добавляют сюда свои кнопки: { id, icon, name, show(sel), run(sel) }
function read() { const { eng } = reader.now(), s = eng?.selection?.(); if (!s || !s.text.trim()) return null; return s; }
export function watch() { document.addEventListener("selectionchange", () => { clearTimeout(later); later = setTimeout(() => { if (!reader.now().eng || document.querySelector("dialog[open]")) return; const s = read(); if (s) { sel = s; show(); } else hide(); }, 180); }); }
export function hide() { if (bar) bar.hidden = true; }
function show() {
  const { root } = reader.now(); if (!bar?.isConnected) { bar = document.createElement("div"); bar.id = "pickbar"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", t("Что сделать с выделенным")); root.append(bar); bar.addEventListener("pointerdown", e => e.preventDefault()); bar.addEventListener("click", act); } reader.toggle(false);
  const one = !/\s/.test(sel.text.trim()) && sel.text.trim().length < 40, b = (id, n) => `<button data-a="${id}">${reader.svg(icon[id])}<span>${n}</span></button>`; bar.innerHTML = `${marks.inks(null)}<div class="pickrow">${b("note", t("Заметка"))}${b("copy", t("Копировать"))}${b("find", t("Найти"))}${actions.filter(a => a.show?.(sel) !== false).map(a => `<button data-x="${a.id}">${reader.svg(a.icon)}<span>${a.name()}</span></button>`).join("")}${one ? b("dict", t("Словарь")) : ""}${b("tr", t("Перевести"))}${b("wiki", t("Википедия"))}${b("say", t("Вслух"))}${b("pic", t("Картинкой"))}${b("share", t("Отправить"))}</div>`; bar.hidden = false;
}
const off = () => { getSelection()?.removeAllRanges(); hide(); }, web = u => window.open(u, "_blank", "noopener");
async function act(e) {
  const s = sel, c = e.target.closest("[data-ink]"), a = e.target.closest("[data-a]")?.dataset.a, x = e.target.closest("[data-x]")?.dataset.x; if (!s) return; const text = s.text.trim(), { b } = reader.now(), lang = document.documentElement.lang, wl = (b.lang || lang).slice(0, 2).toLowerCase(), wiki = /^[a-z]{2}$/.test(wl) ? wl : lang;
  if (c) { off(); await marks.paint(s, c.dataset.ink); } else if (a === "note") { off(); marks.edit(await marks.paint(s, marks.last()), true); } else if (a === "copy") { try { await navigator.clipboard.writeText(text); reader.say(t("Скопировано")); } catch { document.execCommand?.("copy"); } off(); }
  else if (a === "find") { off(); (await import("./find.js")).panel(text.slice(0, 60)); } else if (a === "dict") web(`https://${wiki}.wiktionary.org/wiki/${encodeURIComponent(text.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "").toLowerCase())}`); else if (a === "wiki") web(`https://${wiki}.wikipedia.org/w/index.php?search=${encodeURIComponent(text.slice(0, 200))}`);
  else if (a === "tr") web(`https://translate.google.com/?sl=auto&tl=${lang === wl ? (lang === "en" ? "ru" : "en") : lang}&op=translate&text=${encodeURIComponent(text.slice(0, 1500))}`); else if (a === "share") { off(); marks.send(`«${text}»\n${b.author ? b.author + ", " : ""}${b.title}`); } else if (a === "pic") { off(); (await import("./quote.js")).open(text, b); } else if (a === "say") { off(); (await import("./aloud.js")).phrase(text); } else if (x) { off(); actions.find(q => q.id === x)?.run(s); }
}
