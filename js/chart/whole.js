// Книга читателя целиком: весь текст и пронумерованные абзацы. Номера абзацев нужны нейросети, места нужны карте.
import * as find from "../read/find.js";
const memo = new Map();
export const inner = b => b.kind === "text" ? b : b.text; // у PDF и сканов карта смотрит в «просто текст»
export const readable = b => !!(b && b.kind !== "audio" && inner(b)?.parts?.length && inner(b).chars > 1500);
export async function whole(b) { // { text, paras: [{ at, text }], size }
  if (memo.has(b.id)) return memo.get(b.id); const src = inner(b), pid = b.kind === "text" ? b.id : b.id + ":text", paras = []; let text = "";
  for (let n = 0; n < src.parts.length; n++) { const s = await find.textOf(src, n, pid), cuts = [0, ...find.cutsOf(src, n, pid), s.length], base = src.parts[n].start; if (text.length !== base) text = text.padEnd(base).slice(0, base); for (let i = 1; i < cuts.length; i++) { const raw = s.slice(cuts[i - 1], cuts[i]), t = raw.trim(); if (t) paras.push({ at: base + cuts[i - 1] + raw.indexOf(t[0]), text: t }); } text += s; if (n % 6 === 5) await new Promise(r => setTimeout(r)); }
  const r = { text, paras, size: text.length }; memo.clear(); memo.set(b.id, r); return r; // держим одну: роман в памяти весит много
}
export const forget = () => memo.clear();
