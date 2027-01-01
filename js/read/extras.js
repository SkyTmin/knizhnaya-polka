// Подключает к экрану чтения всё сверх самих страниц: пометки, поиск, голос, линейку, время, вторую книгу.
import * as reader from "./reader.js";
import * as marks from "./marks.js";
import * as picked from "./picked.js";
import * as grab from "./grab.js";
import * as aloud from "./aloud.js";
import * as pace from "./pace.js";
import * as goals from "./goals.js";
import * as tempo from "./tempo.js";
import * as pair from "./pair.js";
import * as meaning from "./meaning.js";
import { t } from "../say.js";
const P = reader.plug, I = { say: '<path d="M4 10v4h4l5 4V6L8 10zM16 9c1.500 1.500 1.500 4.500 0 6M18.500 6.500c3 3 3 8 0 11"/>', glide: '<path d="M12 4v14M7 13l5 5 5-5M5 21h14"/>', word: '<path d="M3 12h4M17 12h4M9 8h6v8H9z"/>', rule: '<path d="M3 8h18v8H3zM7 8v3M11 8v4M15 8v3M19 8v4"/>', two: '<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>', note: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>' };
export const menu = []; // { icon, name, note?, run, show? }: другие части добавляют свои строки
export function wire(info) {
  P.open.push(() => { const { b, root } = reader.now(); marks.load(b.id); if (meaning.russian(b)) setTimeout(meaning.stock, 9000);  goals.load().then(() => reader.now().b && goals.start({ voice: () => aloud.playing() || pace.gliding() || !!document.querySelector(".flick[open]"), still: () => !!document.querySelector("dialog[open]") || reader.now().root.classList.contains("bars") || !!grab.now() })); const u = document.createElement("i"); u.id = "ribbonup"; u.hidden = true; root.append(u); });
  P.move.push(p => { if (!p.first) goals.moved(p); marks.ribbon(); requestAnimationFrame(() => { marks.draw(); grab.draw(); }); aloud.moved(); pace.lay(); pair.moved(); });
  P.done = P.done || []; P.done.push(tempo.finish); P.close.push(() => { goals.stop(); aloud.stop(); if (pace.gliding()) pace.unglide(); pace.setRule(0); pair.stop(); grab.clear(); picked.hide(); }); P.drawn.push(() => requestAnimationFrame(marks.draw)); P.refit.push(() => { pair.refit(); grab.clear(); });
  P.stage.push(el => grab.wire(el, picked.fingers));
  P.tap.push((x, y, e) => marks.at(x, y, e) || pace.glideTap() || pace.ruleTap(x)); P.keys.b = () => marks.toggle(); P.keys.n = () => marks.note(at()); picked.watch(); document.addEventListener("visibilitychange", () => { if (document.hidden) goals.flush(); });
  P.actions = { ribbon: () => marks.toggle(), find: async () => (await import("./find.js")).panel(), marks: () => marks.panel(), more: () => more(info) };
}
const at = () => { const { pos } = reader.now(); return pos.start ?? pos.at; };
function more(info) {
  const text = reader.now().b.kind === "text" || reader.now().textMode, m = pace.ruling(), list = [{ icon: I.say, name: t("Читать вслух"), run: aloud.start, show: aloud.can() }, { icon: I.glide, name: t("Лента едет сама"), run: pace.glide }, { icon: I.word, name: t("По одному слову"), run: pace.flick, show: text }, { icon: I.two, name: pair.on() ? t("Убрать вторую книгу") : t("Вторая книга рядом"), run: () => pair.on() ? (pair.stop(), reader.prefer({})) : pair.pick(), show: text && pair.can() }, { icon: I.note, name: t("Заметка к странице"), run: () => marks.note(at()) }, ...menu, { icon: I.info, name: t("О книге"), run: () => info(reader.now().b) }].filter(x => typeof x.show === "function" ? x.show() : x.show !== false);
  const d = reader.sheet(`<h2>${t("Ещё")}</h2><div class="morel">${list.map((x, i) => `<button data-i="${i}">${reader.svg(x.icon)}<span>${x.name}</span></button>`).join("")}</div>${text ? `<h3>${reader.svg(I.rule)}${t("Линейка")}</h3><div class="pick">${[[0, t("Нет")], ["1", t("Строка")], ["3", t("Три строки")], ["p", t("Абзац")]].map(([v, n]) => `<button data-rule="${v}" aria-pressed="${String(m) === String(v)}">${n}</button>`).join("")}</div>` : ""}`, "rlow"); d.onclick = e => { const i = e.target.closest("[data-i]"), r = e.target.closest("[data-rule]"); if (i) { d.close(); list[+i.dataset.i].run(); } if (r) { pace.setRule(r.dataset.rule === "0" ? 0 : r.dataset.rule); d.close(); reader.toggle(false); } };
}
