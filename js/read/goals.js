// Время чтения, цели, дни подряд, «дочитаешь примерно к…», напоминание в календарь и перерыв для глаз. Всё остаётся в телефоне.
import * as vault from "./vault.js";
import * as reader from "./reader.js";
import { t } from "../say.js";
export const key = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const get = () => { try { return { min: 20, books: 12, on: true, rest: 0, ...JSON.parse(localStorage.getItem("goals") || "{}") }; } catch { return { min: 20, books: 12, on: true, rest: 0 }; } }, put = g => { try { localStorage.setItem("goals", JSON.stringify(g)); } catch { /* до закрытия */ } }; export { get as goals };
let seen = 0, last = 0, sec = 0, chars = 0, timer = 0, long = 0, days = null;
export async function load() { days = new Map((await vault.all("days").catch(() => [])).filter(d => /^\d{4}-\d\d-\d\d$/.test(d.id)).map(d => [d.id, { ...d, s: +d.s || 0, p: +d.p || 0 }])); return days; }
export function start() { seen = Date.now(); last = reader.now().pos.start ?? 0; sec = chars = 0; long = 0; }
export function moved(p) { // страница перевернулась: прошлую читали с прошлого раза, но паузу больше трёх минут не считаем
  const n = Date.now(), dt = (n - seen) / 1000, step = (p.start ?? p.at) - last; seen = n; last = p.start ?? p.at; if (document.hidden || dt <= 0) return; const s = Math.min(dt, 180); sec += s; long += s; const b = reader.now().b; if (step > 0 && step < 8000 && dt > 3 && dt < 180 && (b.kind === "text" || reader.now().textMode)) { chars += step; pace(step / dt * 60); } clearTimeout(timer); timer = setTimeout(flush, sec > 60 ? 0 : 4000); const g = get(); if (g.rest && long > g.rest * 60) { long = 0; reader.say(t("Ты читаешь уже {n} минут. Посмотри вдаль, дай глазам отдохнуть.", { n: g.rest }), t("Хорошо"), () => {}); }
}
export async function flush() { clearTimeout(timer); if (sec < 1) return; const s = Math.round(sec), c = chars, id = key(), book = reader.now().b?.id; sec = 0; chars = 0; const r = await vault.change("days", id, d => { d ||= { id, s: 0, b: {} }; d.s += s; if (book) { const x = d.b[book] ||= { s: 0, c: 0 }; x.s += s; x.c += c; } d.saved = Date.now(); return d; }).catch(() => null); if (r) days?.set(id, r); }
export async function days_(book, s) { const id = key(), r = await vault.change("days", id, d => { d ||= { id, s: 0, b: {} }; d.s += s; const x = d.b[book] ||= { s: 0, c: 0 }; x.s += s; d.saved = Date.now(); return d; }).catch(() => null); if (r) days?.set(id, r); } export { days_ as days }; // прослушанное тоже идёт в цель дня
/* ---------- Скорость ---------- */
const PACE = 900; let speed = null; function pace(v) { if (v < 150 || v > 4000) return; speed = speedNow() * .92 + v * .08; try { localStorage.setItem("pace", Math.round(speed)); } catch { /* посчитаем заново */ } } // знаков в минуту; первое время считаем по средней
export const speedNow = () => speed ||= +localStorage.getItem("pace") || PACE; export const minutes = n => Math.max(1, Math.round(n / speedNow()));
export const span = m => m < 60 ? t("{n} мин", { n: m }) : `${t("{n} ч", { n: Math.floor(m / 60) })}${m % 60 ? " " + t("{n} мин", { n: m % 60 }) : ""}`;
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
export async function paged(n) { if (!(n > 0)) return; const id = key(), r = await vault.change("days", id, d => { d ||= { id, s: 0, b: {} }; d.p = (d.p || 0) + n; d.saved = Date.now(); return d; }).catch(() => null); if (r) days?.set(id, r); } // читает в другой читалке и вписал страницу: день тоже в счёт
/* ---------- Цели ---------- */
export function act(k) { const g = get(), [w, d] = k.split(":"); if (w === "on" || w === "off") g.on = w === "on"; if (w === "min") g.min = Math.max(1, Math.min(300, g.min + (+d > 0 ? (g.min < 5 ? 1 : 5) : g.min <= 5 ? -1 : -5))); if (w === "books") g.books = Math.max(1, Math.min(200, g.books + +d)); if (w === "rest") g.rest = Math.max(0, Math.min(90, g.rest + +d)); put(g); }
export function ics(time) { const [h, m] = (time || "21:00").split(":"), d = new Date(), z = n => String(n).padStart(2, "0"), day = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}`, url = location.origin + location.pathname; return new File([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//polka//RU", "BEGIN:VEVENT", `UID:polka-reading@${location.host}`, `DTSTAMP:${day}T000000Z`, `DTSTART:${day}T${z(h)}${z(m)}00`, "DURATION:PT20M", "RRULE:FREQ=DAILY", `SUMMARY:${t("Время почитать")}`, `URL:${url}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${t("Время почитать")}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n")], "polka.ics", { type: "text/calendar" }); }
