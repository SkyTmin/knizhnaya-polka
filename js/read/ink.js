// Подсветка в тексте: пометки, выделение, найденное, имена героев. Рисуем цветными плашками под буквами.
// Штатную подсветку (CSS Highlight) не берём: Safari не красит ею текст, который нельзя выделить, а в колонках красит не те слова.
const sets = new Map(); // имя → { ranges, els, key }
const parts = ranges => { const out = new Map(); for (const r of ranges) { const p = (r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement)?.closest(".bkpart"); if (p) out.has(p) ? out.get(p).push(r) : out.set(p, [r]); } return out; };
export function lines(r) { // прямоугольники строк: идём по кускам текста, чтобы не попали рамки целых абзацев
  const out = [], one = r.startContainer === r.endContainer && r.startContainer.nodeType === 3, put = q => { for (const c of q.getClientRects()) { if (c.width < .5 || c.height < 2) continue; const l = out.at(-1); if (l && Math.abs(l.top - c.top) < 3 && Math.abs(l.right - c.left) < 1.5) { l.right = c.right; l.top = Math.min(l.top, c.top); l.bottom = Math.max(l.bottom, c.bottom); } else out.push({ left: c.left, right: c.right, top: c.top, bottom: c.bottom }); } };
  if (one) { put(r); return out; } const root = r.commonAncestorContainer, w = document.createTreeWalker(root, 4), q = document.createRange(); while (w.nextNode()) { const n = w.currentNode; if (!r.intersectsNode(n)) continue; const a = n === r.startContainer ? r.startOffset : 0, b = n === r.endContainer ? r.endOffset : n.data.length; if (b <= a) continue; q.setStart(n, a); q.setEnd(n, b); put(q); } return out;
}
const same = (a, b) => a.length === b.length && a.every((x, i) => x.startContainer === b[i].startContainer && x.startOffset === b[i].startOffset && x.endContainer === b[i].endContainer && x.endOffset === b[i].endOffset);
export const HL = {
  get: n => sets.get(n)?.ranges,
  delete(n) { const s = sets.get(n); if (!s) return; for (const e of s.els) e.remove(); sets.delete(n); },
  set(n, ranges) { // зовут на каждом движении страницы, поэтому то же самое второй раз не рисуем
    const map = parts(ranges), key = [...map.keys()].map(p => `${p.offsetWidth}x${p.offsetHeight}x${p.firstElementChild?.scrollWidth}`).join(), was = sets.get(n); if (was && was.key === key && same(was.ranges, ranges) && was.els.every(e => e.isConnected)) return;
    const plan = [...map].map(([p, rs]) => { const o = p.getBoundingClientRect(); return [p, rs.flatMap(lines).map(q => `<i style="left:${(q.left - o.left).toFixed(1)}px;top:${(q.top - o.top).toFixed(1)}px;width:${(q.right - q.left).toFixed(1)}px;height:${(q.bottom - q.top).toFixed(1)}px"></i>`).join("")]; });
    this.delete(n); const els = plan.map(([p, html]) => { const e = document.createElement("div"); e.className = "inkl inkl-" + n; e.setAttribute("aria-hidden", "true"); e.innerHTML = html; p.append(e); return e; }); sets.set(n, { ranges, els, key });
  },
};
