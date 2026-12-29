// Как выглядит страница. Настройки общие для всех книг, а любой книге можно дать свои.
import { t } from "../say.js";
export const THEMES = { // бумага, буквы, тусклые буквы, акцент, тёмная ли
  day: ["#ffffff", "#1b1f1d", "#6a736e", "#c2205a", 0], paper: ["#f8efdc", "#38291c", "#806a55", "#a8482b", 0], stone: ["#dcdeda", "#232725", "#5d6561", "#1f6f58", 0], dusk: ["#22282a", "#cfd3cd", "#8d9793", "#ffb86b", 1], night: ["#000000", "#b4b4ae", "#777", "#e58a6a", 1],
};
export const themeName = k => ({ day: t("Белая"), paper: t("Бумага"), stone: t("Серая"), dusk: t("Сумерки"), night: t("Ночь") })[k];
export const FONTS = [["literata", "Literata", '"Literata",Georgia,serif'], ["ptserif", "PT Serif", '"PT Serif",Georgia,serif'], ["georgia", "Georgia", 'Georgia,"Times New Roman",serif'], ["ny", "New York", 'ui-serif,"New York","Literata",serif'], ["palatino", "Palatino", 'Palatino,"Palatino Linotype","Book Antiqua","PT Serif",serif'], ["golos", "Golos", '"Golos Text",system-ui,sans-serif'], ["system", "", "system-ui,-apple-system,sans-serif"], ["andika", "Andika", '"Andika","Golos Text",sans-serif'], ["podkova", "Podkova", '"Podkova","Literata",serif']];
export const BASE = { theme: "auto", light: "paper", dark: "dusk", font: "literata", size: 19, bold: 400, line: 1.5, letter: 0, word: 0, margin: 6, just: true, hyph: true, indent: 1.4, gap: 0, flow: "pages", anim: "slide", both: false, two: true, own: false, dim: 0, crop: false, pdf: "page" };
const LIMIT = { size: [12, 44], bold: [300, 800], line: [1.1, 2.4], letter: [-.03, .2], word: [-.05, .6], margin: [2, 16], indent: [0, 3], gap: [0, 1.5], dim: [0, 85] };
export const load = () => { try { return { ...BASE, ...JSON.parse(localStorage.getItem("look") || "{}") }; } catch { return { ...BASE }; } };
export const save = l => { try { localStorage.setItem("look", JSON.stringify(l)); } catch { /* останется до закрытия */ } };
export const step = (l, k, d) => { const [a, b] = LIMIT[k]; return { ...l, [k]: +Math.max(a, Math.min(b, l[k] + d)).toFixed(3) }; };
const night = matchMedia("(prefers-color-scheme:dark)");
export const theme = l => l.theme === "auto" ? night.matches ? l.dark : l.light : l.theme === "clock" ? (h => h >= 21 || h < 7 ? l.dark : l.light)(new Date().getHours()) : THEMES[l.theme] ? l.theme : "paper";
export const onNight = f => night.addEventListener("change", f);
export function paint(el, l) {
  const [bg, ink, dim, acc, dark] = THEMES[theme(l)], s = el.style, f = FONTS.find(x => x[0] === l.font) || FONTS[0]; el.dataset.dark = dark; el.dataset.theme = theme(l); s.colorScheme = dark ? "dark" : "light";
  for (const [k, v] of Object.entries({ "--paper": bg, "--text": ink, "--soft": dim, "--acc": acc, "--ff": f[2], "--fw": l.bold, "--ls": l.letter + "em", "--ws": l.word + "em", "--al": l.just ? "justify" : "start", "--hy": l.hyph ? "auto" : "manual", "--ind": l.indent + "em", "--gap": l.gap + "em", "--dim": l.dim / 100 })) s.setProperty(k, v);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
}
export const keyOf = l => ["font", "size", "bold", "line", "letter", "word", "margin", "just", "hyph", "indent", "gap", "flow", "two", "own"].map(k => l[k]).join("|"); // от чего зависит разбивка на страницы

const seg = (name, now, list) => `<div class="pick" role="group">${list.map(([v, n]) => `<button data-set="${name}:${v}" aria-pressed="${String(now) === String(v)}">${n}</button>`).join("")}</div>`;
const row = (label, k, d, show) => `<div class="stp"><span>${label}</span><button data-step="${k}:${-d}" aria-label="${label}: ${t("меньше")}">−</button><b>${show}</b><button data-step="${k}:${d}" aria-label="${label}: ${t("больше")}">+</button></div>`;
const flag = (label, k, on, note = "") => `<label class="rflag"><span>${label}${note ? `<small>${note}</small>` : ""}</span><input type="checkbox" data-flag="${k}" ${on ? "checked" : ""}></label>`;
export function panel(l, o) { // o: { mine: у книги свой вид, kind: "text" | "pages", faces: в книге есть свои шрифты }
  const pct = x => Math.round(x * 100), text = o.kind === "text", now = theme(l);
  return `<h2>${t("Вид страницы")}</h2>
  <div class="papers">${Object.entries(THEMES).map(([k, [bg, ink]]) => `<button data-set="theme:${k}" aria-pressed="${l.theme === k}" class="${now === k && l.theme !== k ? "rnow" : ""}" style="background:${bg};color:${ink}"><b>${t("Аа")}</b>${themeName(k)}</button>`).join("")}</div>
  ${seg("theme", l.theme, [["auto", t("Как в телефоне")], ["clock", t("По часам")]])}
  <label class="slide"><span>${t("Затемнить")}</span><input type="range" min="0" max="85" value="${l.dim}" data-range="dim"></label>
  ${text ? `<div class="rsize"><button data-step="size:-1" aria-label="${t("Мельче")}"><span style="font-size:17px">А</span></button><b>${l.size}</b><button data-step="size:1" aria-label="${t("Крупнее")}"><span style="font-size:28px">А</span></button></div>
  <div class="rfonts">${FONTS.map(([k, n, f]) => `<button data-set="font:${k}" aria-pressed="${l.font === k && !l.own}" style="font-family:${f.replaceAll('"', "'")}">${n || t("Системный")}</button>`).join("")}${o.faces ? `<button data-set="own:true" aria-pressed="${l.own}">${t("Как в книге")}</button>` : ""}</div>` : ""}
  ${text ? `<button class="plainbtn" data-easy>${t("Лёгкое чтение: крупно, просторно, простые буквы")}</button>` : ""}
  <h3>${t("Листание")}</h3>
  ${seg("flow", l.flow, [["pages", t("Страницы")], ["scroll", t("Лента")]])}
  ${l.flow === "pages" ? seg("anim", l.anim, [["slide", t("Сдвиг")], ["curl", t("Переворот")], ["fade", t("Растворение")], ["none", t("Сразу")]]) + flag(t("Обе стороны листают вперёд"), "both", l.both, t("Удобно держать телефон одной рукой")) + flag(t("Две страницы, если экран широкий"), "two", l.two) : ""}
  ${text ? `<details><summary>${t("Точная настройка")}</summary>
  ${row(t("Между строками"), "line", .1, l.line.toFixed(1))}${row(t("Поля"), "margin", 1, l.margin)}${row(t("Жирность"), "bold", 50, l.bold)}${row(t("Между буквами"), "letter", .01, pct(l.letter))}${row(t("Между словами"), "word", .05, pct(l.word))}${row(t("Отступ абзаца"), "indent", .2, l.indent.toFixed(1))}${row(t("Между абзацами"), "gap", .1, l.gap.toFixed(1))}
  ${flag(t("Ровный правый край"), "just", l.just)}${flag(t("Переносы слов"), "hyph", l.hyph)}</details>` : flag(t("Обрезать белые поля"), "crop", l.crop)}
  ${flag(t("Только для этой книги"), "@mine", o.mine)}
  <button class="plainbtn" data-reset>${t("Вернуть как было")}</button>`;
}
