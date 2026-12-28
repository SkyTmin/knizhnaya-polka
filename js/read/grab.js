// Своё выделение пальцем. Родное выделение айфона на странице из колонок прыгает и уводит страницу вбок, поэтому на телефоне слова выделяем сами:
// долгое нажатие берёт слово, два бегунка двигают края, у края страницы она сама перелистывается. Мышь и клавиатура работают как обычно.
import * as reader from "./reader.js";
import * as marks from "./marks.js";
import { HL } from "./ink.js";
export const can = () => matchMedia("(pointer:coarse)").matches;
let sel = null, knobs = null, drag = null, stage = null, tell = () => {}, edge = 0; const W = /[\p{L}\p{M}\p{N}]/u, IN = /[-‐‑'’]/;
const mine = () => { const { eng } = reader.now(); return eng?.range && eng.pick ? eng : null; };
export const now = () => sel, busy = () => !!drag;
export function selection() { const eng = mine(); if (!sel || !eng) return null; return { a: sel.a, b: sel.b, text: words(eng, sel.a, sel.b) }; }
export function words(eng, a, b) { // слова выделенного, абзацы с новой строки
  let out = ""; for (const r of marks.pieces(eng, a, b)) { const w = document.createTreeWalker(r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentNode, 4); let was = null; while (w.nextNode()) { const n = w.currentNode; if (!r.intersectsNode(n)) continue; const s = n.data.slice(n === r.startContainer ? r.startOffset : 0, n === r.endContainer ? r.endOffset : undefined); if (!s) continue; const p = n.parentElement.closest("p,h1,h2,h3,h4,h5,h6,li,td,th,dt,dd,pre,blockquote,figcaption,div"); if (out && p !== was && !out.endsWith("\n")) out += "\n"; was = p; out += s; } }
  return out.replaceAll("\u00ad", "");
}
/* ---------- Какой знак под пальцем ---------- */
function charAt(x, y) { // ближайший знак на экране: между строк и на полях тоже
  const eng = mine(), r = stage.getBoundingClientRect(), m = eng.box.m + 2; y = Math.max(r.top + 3, Math.min(y, r.bottom - 3)); x = Math.max(r.left + m, Math.min(x, r.right - m));
  for (const d of [0, 8, -8, 16, -16, 26, -26, 40, -40, 64, -64]) { const p = document.caretPositionFromPoint?.(x, y + d), q = p ? null : document.caretRangeFromPoint?.(x, y + d), n = p?.offsetNode || q?.startContainer; if (!n || n.nodeType !== 3 || !stage.contains(n)) continue; const at = eng.offsetAt(n, p ? p.offset : q.startOffset); if (at != null && seen(at)) return at; } return null;
}
const seen = at => { const eng = mine(); if (eng.box.scroll) return true; const { pos } = reader.now(); return at >= (pos.start ?? 0) && at <= (pos.end ?? Infinity); };
function around(at) { // слово вокруг знака
  const eng = mine(), n = eng.live().find(s => at >= eng.d.parts[s.n].start && at < eng.d.parts[s.n].start + eng.d.parts[s.n].len) || eng.live().find(s => at === eng.d.parts[s.n].start + eng.d.parts[s.n].len); if (!n) return null; const p = eng.d.parts[n.n], from = Math.max(p.start, at - 60), to = Math.min(p.start + p.len, at + 60), t = eng.range(from, to).toString().replaceAll("\u00ad", ""); let i = at - from; if (!W.test(t[i] || "") && W.test(t[i - 1] || "")) i--; if (!W.test(t[i] || "")) { const k = t.slice(i).search(W), j = [...t.slice(0, i)].findLastIndex(c => W.test(c)); if (k < 0 && j < 0) return null; i = k >= 0 && (j < 0 || k <= i - j) ? i + k : j; }
  if (/[\u3040-\u30ff\u3400-\u9fff]/.test(t[i]) && Intl.Segmenter) { const g = new Intl.Segmenter("zh", { granularity: "word" }).segment(t).containing(i); return [from + g.index, from + g.index + g.segment.length]; }
  const ok = k => W.test(t[k] || "") || (IN.test(t[k] || "") && W.test(t[k - 1] || "") && W.test(t[k + 1] || "")); let a = i, b = i + 1; while (ok(a - 1)) a--; while (ok(b)) b++; return [from + a, from + b];
}
/* ---------- Рисунок ---------- */
export function draw() {
  const eng = mine(); if (!sel || !eng) { HL.delete("grab"); if (knobs) knobs.hidden = true; return; }
  const rs = marks.pieces(eng, sel.a, sel.b); rs.length ? HL.set("grab", rs) : HL.delete("grab");
  const { root } = reader.now(); if (!knobs?.isConnected) { knobs = document.createElement("div"); knobs.id = "knobs"; knobs.innerHTML = '<i data-k="a"></i><i data-k="b"></i>'; root.append(knobs); for (const k of knobs.children) { k.addEventListener("touchstart", grabKnob, { passive: false }); k.addEventListener("touchmove", move, { passive: false }); k.addEventListener("touchend", drop); k.addEventListener("touchcancel", drop); } } knobs.hidden = false;
  const box = stage.getBoundingClientRect(); for (const k of knobs.children) { const e = k.dataset.k, r = marks.pieces(eng, e === "a" ? sel.a : sel.b - 1, e === "a" ? sel.a + 1 : sel.b).flatMap(r => [...r.getClientRects()]).find(q => q.height && q.right > box.left && q.left < box.right && q.bottom > box.top - 2 && q.top < box.bottom + 2); k.hidden = !r || !seen(e === "a" ? sel.a : sel.b - 1); if (r) { k.style.transform = `translate(${e === "a" ? r.left : r.right}px,${r.top}px)`; k.style.setProperty("--kh", r.height + "px"); } }
}
export function take(a, b) { if (!mine()) return; sel = { a, b }; draw(); tell(); } // выделить готовый кусок
export function clear() { stopEdge(); drag = null; if (!sel) return; sel = null; draw(); tell(); }
/* ---------- Пальцы ---------- */
function set(at) { // край ведём по словам: в букву пальцем не попасть. root: слово, от которого тянем
  const w = at == null ? null : around(at); if (!w) return; const a = Math.min(drag.root[0], w[0]), b = Math.max(drag.root[1], w[1]); if (a === sel?.a && b === sel?.b) return; sel = { a, b }; draw();
}
function grabKnob(e) {
  if (e.touches.length > 1 || !sel) return; e.preventDefault(); e.stopPropagation(); const t = e.touches[0], k = e.currentTarget.dataset.k, one = k === "a" ? [sel.a, sel.a + 1] : [sel.b - 1, sel.b], q = marks.pieces(mine(), ...one)[0]?.getClientRects()[0];
  drag = { root: k === "b" ? [sel.a, Math.min(sel.b, around(sel.a)?.[1] ?? sel.b)] : [Math.max(sel.a, around(sel.b - 1)?.[0] ?? sel.a), sel.b], dx: q ? (k === "a" ? q.left + 2 : q.right - 2) - t.clientX : 0, dy: q ? q.top + q.height / 2 - t.clientY : -30 }; tell();
}
function move(e) { if (!drag) return; if (e.cancelable) e.preventDefault(); e.stopPropagation(); const t = e.touches[0]; drag.x = t.clientX + (drag.dx || 0); drag.y = t.clientY + (drag.dy || 0); set(charAt(drag.x, drag.y)); near(t.clientX, t.clientY); }
function drop(e) { if (!drag) return; e?.stopPropagation?.(); stopEdge(); drag = null; draw(); tell(); }
function near(x, y) { // держим палец у края: страница листается, лента едет
  const eng = mine(), r = stage.getBoundingClientRect(), d = eng.box.scroll ? (y > r.bottom - 44 ? 1 : y < r.top + 30 ? -1 : 0) : (y > r.bottom - 26 && x > r.left + r.width * .5) || x > r.right - 14 ? 1 : (y < r.top + 4 && x < r.left + r.width * .5) || x < r.left + 14 ? -1 : 0;
  if (d === (edge?.d || 0)) return; stopEdge(); if (!d) return; const go = async () => { if (!drag) return; if (eng.box.scroll) { stage.scrollTop += d * 6; set(charAt(drag.x, drag.y)); draw(); edge.t = setTimeout(go, 16); return; } if (await eng.turn(d) && drag) { const { pos } = reader.now(), at = d > 0 ? pos.start : Math.max(pos.start, pos.end - 1); set(at); draw(); } edge = { d, t: setTimeout(go, 1100) }; }; edge = { d, t: setTimeout(go, eng.box.scroll ? 60 : 650) };
}
function stopEdge() { clearTimeout(edge?.t); edge = 0; }
export function wire(el, cb) { // зовём, когда открылась книга: el это поле с текстом
  stage = el; tell = cb; sel = drag = null; const { root } = reader.now(); root.classList.toggle("fingers", can() && !!mine()); if (!can()) return; let t0 = 0, x = 0, y = 0, own = false;
  el.addEventListener("touchstart", e => { clearTimeout(t0); own = false; const eng = mine(); if (!eng || e.touches.length > 1) return; if (sel) { eng.hadPick = performance.now(); } const t = e.touches[0]; x = t.clientX; y = t.clientY; t0 = setTimeout(() => { if (eng.moving?.()) return; const p = marks.point(x, y), w = p == null ? null : around(p); if (!w) return; own = true; eng.held = true; sel = { a: w[0], b: w[1] }; drag = { root: w }; navigator.vibrate?.(12); draw(); tell(); }, 380); }, { passive: true, capture: true });
  el.addEventListener("touchmove", e => { if (own) return move(e); const t = e.touches[0]; if (Math.hypot(t.clientX - x, t.clientY - y) > 9) clearTimeout(t0); }, { passive: false, capture: true });
  const end = e => { clearTimeout(t0); if (own) { own = false; if (e.cancelable) e.preventDefault(); drop(e); setTimeout(() => { const g = mine(); if (g) g.held = false; }, 60); } }; el.addEventListener("touchend", end, { capture: true, passive: false }); el.addEventListener("touchcancel", end, { capture: true });
  el.addEventListener("contextmenu", e => { if (root.classList.contains("fingers")) e.preventDefault(); }); el.addEventListener("scroll", () => { if (sel) requestAnimationFrame(draw); }, { passive: true });
}
