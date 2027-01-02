// Радость: цель дня взята или книга прочитана. Маленькая полка выезжает снизу, не закрывает начало страницы и уходит сама.
import { t, tn } from "../say.js";
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const TALL = [34, 29, 37, 31, 35, 28, 33]; // корешки разной высоты, как на настоящей полке
let box = null, gone = 0, later = 0;
const busy = () => document.hidden || !!document.querySelector("dialog[open],.opening") || !!document.documentElement.dataset.turn; // экран погас или открыт лист: подождём
export function hide() { clearTimeout(gone); clearTimeout(later); if (!box || box.hidden) return; const b = box; b.classList.add("bye"); setTimeout(() => { if (b.classList.contains("bye")) { b.hidden = true; b.innerHTML = ""; } }, 420); }
function show(cls, html, ms, fresh, wire) {
  clearTimeout(later); if (!fresh()) return; if (busy()) { later = setTimeout(() => show(cls, html, ms, fresh, wire), 700); return; }
  if (!box) { box = document.createElement("div"); box.id = "cheer"; box.setAttribute("role", "status"); document.body.append(box); box.addEventListener("click", e => { if (!e.target.closest("button")) hide(); }); let y = 0; box.addEventListener("touchstart", e => { y = e.touches[0].clientY; }, { passive: true }); box.addEventListener("touchmove", e => { if (Math.abs(e.touches[0].clientY - y) > 18) hide(); }, { passive: true }); }
  const dim = parseFloat(getComputedStyle(document.getElementById("read") || document.body).getPropertyValue("--dim")) || 0; box.style.filter = document.documentElement.classList.contains("reading") && dim ? `brightness(${1 - dim})` : ""; // ночью приглушаем вместе со страницей
  box.className = cls; box.hidden = false; box.innerHTML = html; void box.offsetWidth; wire?.(); clearTimeout(gone); gone = setTimeout(hide, ms); try { navigator.vibrate?.([12, 60, 18]); } catch { /* нечем */ }
}
const sparks = n => `<span class="spk" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i style="--a:${Math.round(360 / n * i + (i % 2 ? 9 : -5))}deg;--r:${[58, 74, 50, 66][i % 4]}px;--d:${(i % 3) * 40}ms"></i>`).join("")}</span>`;
const glow = `<i class="shine" aria-hidden="true"></i>`;
export function goal({ min, streak, best, week, fresh = () => true }) { // week: семь дней { name, read, now, next }
  const C = (2 * Math.PI * 34).toFixed(1);
  show("goal", `<div class="chtop"><span class="medal" aria-hidden="true">${sparks(14)}<svg viewBox="0 0 80 80"><circle class="rim" cx="40" cy="40" r="34"/><circle class="full" cx="40" cy="40" r="34"/><circle class="run" cx="40" cy="40" r="34" stroke-dasharray="${C}" stroke-dashoffset="${C}" style="--c:${C}" transform="rotate(-90 40 40)"/><g class="opened"><path d="M40 29c-5-4-11-4-17-2v24c6-2 12-2 17 2 5-4 11-4 17-2V27c-6-2-12-2-17 2zM40 29v24"/></g><path class="tick" pathLength="1" d="M26 41l10 10 19-21"/></svg></span><p><b>${t("Цель дня взята")}</b><span>${t("{n} мин с книгой сегодня", { n: min })}</span>${streak > 1 ? `<em>${tn(streak, "день подряд", "дня подряд", "дней подряд")}${streak >= best ? `, ${t("это рекорд")}` : ""}</em>` : ""}</p></div>
  <div class="chshelf" aria-hidden="true">${week.map((d, i) => `<span class="${d.now ? "now" : d.read ? "read" : d.next ? "next" : "miss"}"><i style="--h:${TALL[i]}px;--i:${i}"></i><small>${esc(d.name)}</small></span>`).join("")}</div>${glow}`, 7500, fresh);
}
export function book({ title, thumb, lines, undo }) {
  show("done", `<div class="chtop"><span class="cov" aria-hidden="true">${sparks(14)}${thumb}<svg class="seal" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18"/><path pathLength="1" d="M12 20.500l6 6L29 14"/></svg></span><p><small>${t("Книга прочитана")}</small><b>${esc(title)}</b>${lines.map(x => `<span>${esc(x)}</span>`).join("")}</p></div><div class="chplank"></div><button>${t("Вернуть")}</button>${glow}`, 11000, () => true, () => { box.querySelector("button").onclick = () => { hide(); undo(); }; });
}
