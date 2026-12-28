// Имена героев в тексте книги: узнать имя в любом падеже и понять, чьё оно. Лучше пропустить имя, чем показать не того героя.
const WORD = /\p{Lu}[\p{L}\p{M}\u00ad]*/gu, VOW = "аеёиоуыэюяйь", clean = w => w.replaceAll("\u00ad", "").toLowerCase().replaceAll("ё", "е"), CYR = /[а-я]/, bare = w => w.replace(/[аеиоуыэюяйь]+$/, "");
const base = w => { if (!CYR.test(w)) return w.replace(/['’]s$/, "").replace(/['’]$/, ""); const b = bare(w); return b.length > 1 ? b : w; }; // у имени из карты: основа именительного падежа
const forms = w => { // у слова из книги: какими основами оно могло бы быть
  if (!CYR.test(w)) return [base(w), w.replace(/s$/, "")]; const o = [base(w)], m = /^(.{2,}?)(ыми|ими|ами|ями|ого|его|ому|ему|ой|ей|ом|ем|ам|ям|ах|ях|ым|им|ых|их|ов|ев)$/.exec(w); if (m) o.push(base(m[1])); return o.concat(o.flatMap(b => /[^аеиоуыэюяйь][лкцнрв]$/.test(b) ? [b.slice(0, -1) + "е" + b.slice(-1), b.slice(0, -1) + "о" + b.slice(-1)] : [])); // Павел, Павла
};
export function index(people) { // основа → [{ id, at, v }]; v: имя кончается на гласную
  const m = new Map(); for (const p of people) { const seen = new Set(), put = (s, at) => { for (const x of (s || "").match(WORD) || []) { const w = clean(x), k = base(w); if (w.length < 3 || k.length < 2 || seen.has(k)) continue; seen.add(k); (m.get(k) || m.set(k, []).get(k)).push({ id: p.id, at, v: VOW.includes(w.at(-1)), n: w.length, w }); } }; for (const n of p.names) put(n.name + " " + n.short, n.at); put(p.alias, p.names[0].at); }
  for (const l of m.values()) for (const x of l) x.by = /[иы]$/.test(x.w) && l.some(y => y.id !== x.id && /[ая]$/.test(y.w) && y.w.slice(0, -1) === x.w.slice(0, -1)); return m; // «Маменька Лизаньки»: имя тут не её, а той, чья она
}
export function common(text, ix) { // слова вроде «дядя» и «доктор» в книге чаще пишут с маленькой: по ним героя не узнать
  const big = new Map(), low = new Map(); for (const m of text.matchAll(/\p{L}[\p{L}\p{M}\u00ad]*/gu)) { const w = clean(m[0]), up = m[0][0] !== m[0][0].toLowerCase(); if (w.length < 3) continue; for (const k of new Set(forms(w))) if (ix.has(k)) { const t = up ? big : low; t.set(k, (t.get(k) || 0) + 1); } } return [...ix.keys()].filter(k => (low.get(k) || 0) > Math.max(1, (big.get(k) || 0) * .12));
}
export function* scan(text, ix, skip) { // → { a, b, hits: [{ id, at, score }] } по порядку: рядом стоящие имена одного героя считаются вместе
  const l = []; for (const m of text.matchAll(WORD)) { const w = clean(m[0]); let hit = null; for (const k of new Set(forms(w))) { const h = ix.get(k); if (!h) continue; const vow = VOW.includes(w.at(-1)) || /[оеая][мх]$|ами$|ями$/.test(w), good = h.filter(x => !x.v || vow || !CYR.test(w)); if (good.length) { hit = { k, h: good, weak: skip.has(k) }; break; } } l.push({ a: m.index, b: m.index + m[0].length, hit }); }
  for (let i = 0; i < l.length; i++) { if (!l[i].hit) continue; let j = i; while (j + 1 < l.length && l[j + 1].hit && /^[\s\u00a0-]{1,2}$/.test(text.slice(l[j].b, l[j + 1].a))) j++; const n = new Map(); for (let k = i; k <= j; k++) for (const x of l[k].hit.h) { const o = n.get(x.id) || { id: x.id, at: 0, score: 0, strong: false, by: true }; o.score++; o.at = Math.max(o.at, x.at); o.by &&= !!x.by; o.strong ||= !l[k].hit.weak; n.set(x.id, o); }
    const top = Math.max(...[...n.values()].map(o => o.score)), hits = [...n.values()].filter(o => o.score === top && o.strong); if (hits.length) yield { a: l[i].a, b: l[j].b, hits }; i = j; }
}
