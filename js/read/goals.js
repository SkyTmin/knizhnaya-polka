// Время чтения, цели, дни подряд, «дочитаешь примерно к…», напоминание в календарь и перерыв для глаз. Всё остаётся в телефоне.
import * as vault from "./vault.js";
import * as reader from "./reader.js";
import * as tempo from "./tempo.js";
import * as cheer from "./cheer.js";
import { t } from "../say.js";
export const key = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const get = () => { try { return { min: 20, books: 12, on: true, rest: 0, ...JSON.parse(localStorage.getItem("goals") || "{}") }; } catch { return { min: 20, books: 12, on: true, rest: 0 }; } }, put = g => { try { localStorage.setItem("goals", JSON.stringify(g)); } catch { /* до закрытия */ } }; export { get as goals };
let sec = 0, chars = 0, timer = 0, long = 0, days = null;
export async function load() { days = new Map((await vault.all("days").catch(() => [])).filter(d => /^\d{4}-\d\d-\d\d$/.test(d.id)).map(d => [d.id, { ...d, s: +d.s || 0, p: +d.p || 0 }])); return days; }
/* ---------- Часы страницы ---------- */
// cur: что сейчас перед глазами. all: сколько страница открыта, eye: сколько из этого человек правда читал. was: что уже прочитано, второй раз не меряем.
let cur = null, spent = new Map(), was = [], clock = 0, beatId = 0, voice = () => false, still = () => false;
const flowing = () => { const { b, L, textMode } = reader.now(); return L?.flow === "scroll" && (b.kind === "text" || textMode); }, face = (p, first) => ({ a: p.start ?? p.at, e: p.end ?? p.at, to: p.start ?? p.at, eye: 0, all: 0, put: 0, lent: 0, bad: false, first, run: flowing() });
export function start(o = {}) { voice = o.voice || voice; still = o.still || still; const { b, pos, textMode } = reader.now(); if (!b) return; sec = chars = long = 0; spent = new Map(); was = b.done || textMode || !b.far ? [] : [[0, b.far]]; tempo.depart(b, textMode, sumOf(b.id)); cur = face(pos, b.far > 0 && pos.at > 0); /* открыл на середине страницы: её целиком не мерить */ clock = Date.now(); clearInterval(beatId); beatId = setInterval(beat, 1000); }
export function stop() { beat(); clearInterval(beatId); beatId = 0; const kept = flush(), { b, textMode } = reader.now(); if (b) tempo.seal(b, textMode); cur = null; kept.then(crown); }
function linger() { const { b, textMode } = reader.now(); if (!cur || !b || b.away) return; const s = Math.min(cur.eye, tempo.limit(b, textMode, Math.max(1, cur.e - cur.a))); if (s > cur.lent && tempo.linger(b, textMode, cur.a, s - cur.lent)) cur.lent = s; } // страницу ещё не перевернул, а время на ней уже прошло
function beat() { const n = Date.now(), dt = Math.max(0, Math.min(2.5, (n - clock) / 1000)); clock = n; if (!cur || document.hidden) return; cur.all += dt; if (voice()) cur.bad = true; else if (!still()) cur.eye += dt; } // телефон уснул: часы стоят
function bank() { if (!cur) return; const { b, textMode } = reader.now(); if (!b) return; const s = Math.max(0, Math.min(cur.all, tempo.limit(b, textMode, Math.max(1, cur.e - cur.a))) - cur.put); cur.put += s; sec += s; long += s; }
const again = (a, e) => was.reduce((n, [x, y]) => n + Math.max(0, Math.min(e, y) - Math.max(a, x)), 0) > (e - a) * .1, passed = (a, e) => { const l = was.at(-1); if (l && Math.abs(l[1] - a) < 2) l[1] = e; else was.push([a, e]); };
function read(a, e, eye, all, bad, lent) { const { b, textMode } = reader.now(); if (!b.away) tempo.walk(b, textMode, a, e, eye, lent); if (again(a, e)) return; passed(a, e); if ((b.kind === "text" || textMode) && e - a < 8000 && all > 3) chars += e - a; if (!bad) tempo.add(b, textMode, a, e, eye); }
export function moved(p) { turned(p); crown(); }
function turned(p) {
  beat(); const a = p.start ?? p.at, e = p.end ?? a; if (!cur || cur.run !== flowing()) { bank(); cur = face(p, true); return; }
  if (cur.run) { // лента: меряем кусками по 600 знаков; прыжок дальше экрана начинает кусок заново
    const screen = Math.max(200, e - a) * 1.2; if (Math.abs(a - cur.to) > screen || a < cur.a - screen) { bank(); cur = face(p); } else { cur.to = a; cur.e = e; if (a - cur.a >= 600) { bank(); read(cur.a, a, cur.eye, cur.all, cur.bad || cur.first, cur.lent); cur = face(p); } }
  } else { if (a === cur.a) { cur.e = e; return; } bank(); const o = spent.get(cur.a), eye = cur.eye + (o?.eye || 0), bad = cur.bad || cur.first || !!o?.bad, lent = cur.lent + (o?.lent || 0); if (a === cur.e) { spent.delete(cur.a); read(cur.a, cur.e, eye, cur.all, bad, lent); } else spent.set(cur.a, { eye, bad, lent }); cur = face(p); } /* ушёл назад и вернулся: время страницы складываем */
  clearTimeout(timer); timer = setTimeout(flush, sec > 60 ? 0 : 4000); const g = get(); if (g.rest && long > g.rest * 60) { long = 0; reader.say(t("Ты читаешь уже {n} минут. Посмотри вдаль, дай глазам отдохнуть.", { n: g.rest }), t("Хорошо"), () => {}); }
}
export async function flush() { clearTimeout(timer); bank(); linger(); if (sec < 1) return; const s = Math.round(sec), c = chars, id = key(), book = reader.now().b?.id; sec = 0; chars = 0; const r = await vault.change("days", id, d => { d ||= { id, s: 0, b: {} }; d.s += s; if (book) { const x = d.b[book] ||= { s: 0, c: 0 }; x.s += s; x.c += c; } d.saved = Date.now(); return d; }).catch(() => null); if (r) days?.set(id, r); }
export async function days_(book, s) { const id = key(), r = await vault.change("days", id, d => { d ||= { id, s: 0, b: {} }; d.s += s; const x = d.b[book] ||= { s: 0, c: 0 }; x.s += s; d.saved = Date.now(); return d; }).catch(() => null); if (r) days?.set(id, r); crown(); } export { days_ as days }; // прослушанное тоже идёт в цель дня
/* ---------- Цель дня взята ---------- */
let crowned = {}; async function crown() { // поздравляем один раз в день и только на перевёрнутой странице: посреди строки не отвлекаем
  const g = get(), k = key(), need = g.min * 60; if (!g.on || !days || (days.get(k)?.s || 0) + sec < need) return; let c = crowned; try { c = JSON.parse(localStorage.getItem("cheered")) || c; } catch { /* помним до закрытия */ } if (c.d === k && c.min >= g.min) return; // цель подняли и взяли снова: это новая радость
  crowned = { d: k, min: g.min }; try { localStorage.setItem("cheered", JSON.stringify(crowned)); } catch { /* до закрытия */ } await flush(); const now = new Date(), shift = (now.getDay() + 6) % 7;
  cheer.goal({ min: Math.max(g.min, Math.floor((days.get(k)?.s || 0) / 60)), streak: streak(), best: record(), fresh: () => key() === k, week: Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - shift + i); return { name: d.toLocaleDateString(document.documentElement.lang, { weekday: "short" }), now: i === shift, next: i > shift, read: i < shift && (counted(day(d)) || kept(d)) }; }) });
}
/* ---------- Скорость ---------- */
export const span = m => m < 60 ? t("{n} мин", { n: m }) : `${t("{n} ч", { n: Math.floor(m / 60) })}${m % 60 ? " " + t("{n} мин", { n: m % 60 }) : ""}`;
export const remains = b => b.done || b.kind === "audio" ? 0 : b.kind === "text" ? tempo.left(b, false, b.far || 0, b.chars) : b.view === "text" && b.text ? tempo.left(b, true, b.tat || 0, b.text.chars) : tempo.left(b, false, b.far || 0, b.chars); // минут до конца книги, 0 если ещё не знаем
export function finishDate(b) { // по последним двум неделям
  if (!days || b.done || b.kind !== "text") return null; let c = 0, first = 0; for (let i = 0; i < 14; i++) { const d = new Date(); d.setDate(d.getDate() - i); const x = days.get(key(d))?.b?.[b.id]; if (x?.c) { c += x.c; first = i + 1; } } if (c < 4000) return null; const per = c / Math.max(2, first), left = b.chars - (b.far || 0), n = Math.ceil(left / per); if (n > 400) return null; const d = new Date(); d.setDate(d.getDate() + n); return d;
}
/* ---------- Дни ---------- */
export const day = d => days?.get(key(d)), any = () => !!days && ([...days.values()].some(counted) || !!past()), counted = x => !!x && (x.s >= 60 || x.p > 0); // день в счёт: минута чтения здесь или отмеченная страница
const num = v => Math.max(0, Math.min(20000, Math.floor(+v) || 0)), past = () => { const p = get().past; return p && num(p.n) + num(p.best) && /^\d{4}-\d\d-\d\d$/.test(p.upto) ? { n: num(p.n), best: num(p.best), upto: p.upto } : null; }; export { past };
export const keepPast = (n, best) => { const g = get(); g.past = { n: num(n), best: Math.max(num(n), num(best)), upto: key() }; put(g); }; // дни из другого приложения: читатель вписал их сам
const no = k => Math.round(Date.parse(k) / 864e5); // номер дня по порядку
function held() { const p = past(), l = new Set([...(days?.values() || [])].filter(counted).map(x => no(x.id))); if (p) for (let i = 0; i < p.n; i++) l.add(no(p.upto) - i); return l; } // дни с книгой, здесь или там
export const kept = d => { const p = past(), k = no(key(d)); return !!p && k <= no(p.upto) && k > no(p.upto) - p.n; };
export function streak() { const l = held(); let d = no(key()), n = 0; if (!l.has(d)) d--; while (l.has(d)) { n++; d--; } return n; }
export function record() { let best = past()?.best || 0, n = 0, was = 0; for (const k of [...held()].sort((a, b) => a - b)) { n = k === was + 1 ? n + 1 : 1; was = k; best = Math.max(best, n); } return best; }
export const total = (f = () => true) => [...(days?.values() || [])].filter(f).reduce((n, d) => n + (d.s || 0), 0), count = () => [...(days?.values() || [])].filter(counted).length;
export function perBook() { const o = {}; for (const d of days?.values() || []) for (const [k, x] of Object.entries(d.b || {})) o[k] = (o[k] || 0) + (x.s || 0); return o; }
const sumOf = id => [...(days?.values() || [])].reduce((o, d) => ({ s: o.s + (+d.b?.[id]?.s || 0), c: o.c + (+d.b?.[id]?.c || 0) }), { s: 0, c: 0 });
export function journey(b) { // за сколько прочитана книга и какой был прогноз; null, если читал не здесь
  if (!b || b.kind === "audio" || !get().on) return null; if (cur && reader.now().b?.id === b.id) { beat(); linger(); } const r = tempo.trip(b, b.kind !== "text" && b.view === "text"); if (r) return r; const o = sumOf(b.id); return b.done && b.kind === "text" && o.s >= 60 && o.c >= b.chars * .95 ? { s: o.s, whole: true, f: [] } : null; // дочитал раньше, чем появился этот счёт
}
export async function paged(n) { if (!(n > 0)) return; const id = key(), r = await vault.change("days", id, d => { d ||= { id, s: 0, b: {} }; d.p = (d.p || 0) + n; d.saved = Date.now(); return d; }).catch(() => null); if (r) days?.set(id, r); } // читает в другой читалке и вписал страницу: день тоже в счёт
/* ---------- Цели ---------- */
export function act(k) { const g = get(), [w, d] = k.split(":"); if (w === "on" || w === "off") g.on = w === "on"; if (w === "min") g.min = Math.max(1, Math.min(300, g.min + (+d > 0 ? (g.min < 5 ? 1 : 5) : g.min <= 5 ? -1 : -5))); if (w === "books") g.books = Math.max(1, Math.min(200, g.books + +d)); if (w === "rest") g.rest = Math.max(0, Math.min(90, g.rest + +d)); put(g); }
export function ics(time) { const [h, m] = (time || "21:00").split(":"), d = new Date(), z = n => String(n).padStart(2, "0"), day = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}`, url = location.origin + location.pathname; return new File([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//polka//RU", "BEGIN:VEVENT", `UID:polka-reading@${location.host}`, `DTSTAMP:${day}T000000Z`, `DTSTART:${day}T${z(h)}${z(m)}00`, "DURATION:PT20M", "RRULE:FREQ=DAILY", `SUMMARY:${t("Время почитать")}`, `URL:${url}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${t("Время почитать")}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n")], "polka.ics", { type: "text/calendar" }); }
