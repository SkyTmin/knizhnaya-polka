// Острова карты-метро: у каждой книги свой берег, поле isle в books/index.json. Рисунок это только оформление: ничего, чего нет на обложке книги.
// Каждый остров: pad [сверху, справа, снизу, слева] это поля вокруг схемы, draw(w, h) рисует весь остров размером w на h.
const P = (d, f, e = "") => `<path d="${d}" fill="${f}" ${e}/>`, S = (d, c, w, e = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`, C = (x, y, r, f, e = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(""), at = (x, y, k, s, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${s}</g>`, n1 = v => +v.toFixed(1), rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const oval = (w, h, n, g = 0) => { // сплюснутый овал: чем больше n, тем ближе к прямоугольнику. g: насколько шире самого острова
  const p = (v, k) => Math.sign(v) * Math.abs(v) ** (2 / n) * k; return "M" + Array.from({ length: 72 }, (_, i) => { const a = i / 72 * Math.PI * 2; return `${n1(w / 2 + p(Math.cos(a), w / 2 + g))} ${n1(h / 2 + p(Math.sin(a), h / 2 + g))}`; }).join("L") + "Z"; };
const rim = (w, h, n, step, g = 0) => { // точки по краю овала через равные промежутки
  const p = (v, k) => Math.sign(v) * Math.abs(v) ** (2 / n) * k, all = Array.from({ length: 721 }, (_, i) => { const a = i / 720 * Math.PI * 2; return [w / 2 + p(Math.cos(a), w / 2 + g), h / 2 + p(Math.sin(a), h / 2 + g)]; }), out = []; let d = 0;
  for (let i = 1; i < all.length; i++) { d += Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]); if (d >= step) { out.push(all[i]); d = 0; } } return out; };
const bay = (w, h, amp, seed) => { // неровный берег
  const l = rim(w, h, 5, 95).map(([x, y], i) => { const a = Math.atan2(y - h / 2, x - w / 2), d = (rnd(i + seed) - .5) * amp; return [n1(x + Math.cos(a) * d), n1(y + Math.sin(a) * d)]; });
  const mid = (a, b) => [n1((a[0] + b[0]) / 2), n1((a[1] + b[1]) / 2)]; return `M${mid(l.at(-1), l[0])}` + l.map((p, i) => `Q${p} ${mid(p, l[(i + 1) % l.length])}`).join("") + "Z"; };
const shoal = d => `<path d="${d}" class="deep1"/><path d="${d}" class="deep2"/>`; // мелководье вокруг берега

const birch = P("M-5 0L-3 -70H4L6 0Z", "#f4f1ea") + S("M-3 -18h5M0 -36h4M-3 -52h4", "#3a3a3a", 3) + P("M0 -150C44 -124 46 -58 0 -40C-46 -58 -44 -124 0 -150Z", "#5aa84a") + P("M-6 -138C-34 -112 -32 -70 -10 -54C-18 -84 -16 -112 -6 -138Z", "#83c963");
const manor = P("M-96 0V-62H96V0Z", "#fff3c9") + P("M-108 -60L-76 -92H76L108 -60Z", "#cf2a63") + P("M-34 -62V-88L0 -116L34 -88V-62Z", "#fff3c9") + P("M-46 -84L0 -124L46 -84L36 -82L0 -110L-36 -82Z", "#a81d4d") + [-80, -54, 40, 66].map(x => P(`M${x} -46h16v26h-16Z`, "#5fa8c9")).join("") + P("M-14 0V-44H14V0Z", "#8a4b2c") + C(0, -78, 9, "#5fa8c9") + [-28, 22].map(x => P(`M${x} 0V-62h6V0Z`, "#fff")).join("");
const palm = S("M0 0C8 -46 2 -84 16 -128", "#7a4a26", 13) + S("M3 -24l9 3M4 -48l10 2M4 -72l10 3M8 -96l10 3", "#a8703c", 4) + [-160, -128, -78, -34, 8, 44].map(a => at(16, -130, 1, P("M0 0C24 -26 62 -24 92 4C62 -6 26 -2 0 8Z", a % 3 ? "#1c8f6a" : "#2fb585"), a)).join("") + C(10, -122, 9, "#c4562f") + C(24, -118, 9, "#a63f1d");
const fly = P("M0 0C-6 -22 -34 -30 -36 -12C-37 2 -16 8 0 2ZM0 0C6 -22 34 -30 36 -12C37 2 16 8 0 2Z", "#ffd23f") + P("M0 2C-8 16 -26 20 -24 8C-22 2 -8 0 0 2ZM0 2C8 16 26 20 24 8C22 2 8 0 0 2Z", "#ffb52e") + S("M0 -10V12", "#3a1420", 3.4);
const flake = S("M0 -15V15M-13 -7.5L13 7.5M-13 7.5L13 -7.5M-4 -12L0 -8L4 -12M-4 12L0 8L4 12", "#fff", 3);
const star4 = (c, r = 30) => P(`M0 ${-r}Q${r * .1} ${-r * .1} ${r} 0Q${r * .1} ${r * .1} 0 ${r}Q${-r * .1} ${r * .1} ${-r} 0Q${-r * .1} ${-r * .1} 0 ${-r}Z`, c);
const lamp = S("M0 0V-104", "#1b2530", 7) + P("M-22 -110H22L15 -150H-15Z", "#e3b528", 'stroke="#1b2530" stroke-width="4" stroke-linejoin="round"') + P("M-20 -150H20L0 -170Z", "#1b2530") + S("M-18 0H18", "#1b2530", 7);

export const ISLES = {
  // «Слабое сердце»: стопка писчей бумаги, перевязанная вишнёвой лентой, вокруг снег
  paper: { pad: [0, 90, 130, 90], draw(w, h) {
    const sheet = `M14 6L${w - 74} 0L${w} 74L${w - 6} ${h - 4}L4 ${h}Z`;
    return `<g>${shoal(sheet)}</g>${at(16, 20, 1, P(sheet, "var(--line)"), 1.1)}${at(-10, 10, 1, P(sheet, "var(--panel)"), -.9)}${P(sheet, "var(--field)")}${P(`M${w - 74} 0L${w} 74L${w - 66} 66Z`, "var(--line)")}
      ${S(`M58 200V${h - 60}`, "var(--love)", 3, 'opacity=".5"')}${many(Math.floor((h - 330) / 62), i => S(`M26 ${n1(270 + i * 62)}H${w - 26}`, "var(--line)", 2, 'opacity=".45"'))}
      ${at(w - 120, h - 56, 1, P("M0 0C-34 -34 -84 -28 -76 4C-68 34 -26 26 0 0ZM0 0C34 -34 84 -28 76 4C68 34 26 26 0 0Z", "#c4204e") + P("M0 0L-44 66L-22 60L-10 74L6 6ZM0 0L44 66L22 60L10 74L-6 6Z", "#96143a") + C(0, 0, 15, "#f0567f"))}
      ${many(12, i => at(i % 2 ? w + 34 + rnd(i) * 40 : -34 - rnd(i) * 40, 60 + i * (h - 90) / 12, .7 + rnd(i + 5) * .8, flake, rnd(i) * 60))}`; } },
  // «Село Степанчиково»: луг в кольце берёз и кустов, внизу барский дом
  meadow: { pad: [0, 110, 210, 110], draw(w, h) {
    const d = oval(w, h, 6, -26), c = rim(w, h, 6, 64, -16), top = ([x, y]) => y < 40 && Math.abs(x - w / 2) < 240;
    return `<g>${shoal(oval(w, h, 6, 26))}</g>${c.filter(p => !top(p)).map(([x, y], i) => C(n1(x), n1(y), n1(40 + rnd(i) * 16), i % 3 ? "#2f8a4c" : "#45a85e")).join("")}${P(d, "var(--field)")}${c.filter((p, i) => !top(p) && i % 2).map(([x, y], i) => C(n1(x + (w / 2 - x) * .035), n1(y + (h / 2 - y) * .03), n1(15 + rnd(i) * 9), i % 2 ? "#6dbb4f" : "#45a85e")).join("")}
      ${P(`M80 ${h - 66}Q${w / 2} ${h - 128} ${w - 80} ${h - 66}Q${w / 2} ${h - 4} 80 ${h - 66}Z`, "#8bd067")}${at(w / 2, h - 66, 1.25, manor)}${[[-.34, 1], [-.27, .8], [.26, .85], [.33, 1.1]].map(([x, k]) => at(n1(w / 2 + w * x), h - 58, k, birch)).join("")}`; } },
  // «Сон смешного человека»: круглая планета с делениями, вокруг звёзды, одна зелёная
  planet: { pad: [0, 130, 150, 130], draw(w, h) {
    const d = oval(w, h, 3.1), r = rim(w, h, 3.1, 34, -22);
    return `${P(oval(w, h, 3.1, 90), "#0b1e23", 'opacity=".32"')}${P(oval(w, h, 3.1, 48), "#0b1e23", 'opacity=".5"')}${P(d, "var(--field)")}${S(d, "#b98022", 13)}${S(oval(w, h, 3.1, -8), "#f6b63a", 4)}${r.filter(([x, y]) => y > 60).map(([x, y], i) => { const a = Math.atan2(y - h / 2, x - w / 2), l = i % 5 ? 12 : 26; return S(`M${n1(x)} ${n1(y)}L${n1(x - Math.cos(a) * l)} ${n1(y - Math.sin(a) * l)}`, "#b98022", i % 5 ? 3 : 5); }).join("")}
      ${rim(w, h, 3.1, 118, 66).filter(([x, y]) => y > 40).map(([x, y], i) => C(n1(x + rnd(i) * 26 - 13), n1(y + rnd(i + 9) * 26 - 13), n1(4 + rnd(i + 3) * 6), i % 4 ? "#ffe6a8" : "#fff")).join("")}${at(w - 40, 120, 1.7, star4("#0b1e23", 38) + star4("#4be3ac"))}${at(60, h - 110, 1, star4("#ffe6a8", 22))}`; } },
  // «Кроткая»: брошь в золотом ободке с бусинами, снизу подвеска
  brooch: { pad: [0, 120, 160, 120], draw(w, h) {
    const n = 2.9; return `<g>${shoal(oval(w, h, n, 20))}</g>${P(oval(w, h, n, 26), "#8a5d14")}${P(oval(w, h, n, 20), "#e8a93a")}${rim(w, h, n, 33, 7).map(([x, y]) => C(n1(x), n1(y), 10, "#fff0c4", 'stroke="#8a5d14" stroke-width="3"')).join("")}${P(oval(w, h, n, -8), "#5d3f0c")}${P(oval(w, h, n, -14), "var(--field)")}${S(oval(w, h, n, -34), "#e8a93a", 3, 'stroke-dasharray="1 12"')}
      ${S(`M${w / 2 - 46} ${h - 78}Q${w / 2} ${h - 40} ${w / 2 + 46} ${h - 78}`, "#e8a93a", 6)}${C(w / 2, h - 58, 12, "#e8a93a")}${P(`M${w / 2} ${h + 22}C${w / 2 + 34} ${h + 66} ${w / 2 + 30} ${h + 104} ${w / 2} ${h + 106}C${w / 2 - 30} ${h + 104} ${w / 2 - 34} ${h + 66} ${w / 2} ${h + 22}Z`, "#6a5a8c", 'stroke="#e8a93a" stroke-width="8"')}${S(`M${w / 2 - 12} ${h + 84}Q${w / 2 - 14} ${h + 66} ${w / 2 - 4} ${h + 52}`, "#d6c6ac", 5)}`; } },
  // «Униженные и оскорблённые»: оттиск гравюры в двойной рамке, у края фонарь, над морем штрихи дождя
  sheet: { pad: [0, 120, 240, 120], draw(w, h) {
    const d = `M0 0H${w}V${h}H0Z`; return `<g>${shoal(d)}</g>${P(`M16 18H${w + 16}V${h + 18}H16Z`, "#1b2530", 'opacity=".35"')}${P(d, "var(--field)")}${S(`M26 26H${w / 2 - 170}M${w / 2 + 170} 26H${w - 26}V${h - 26}H26V26`, "var(--ink)", 8)}${S(`M42 42H${w / 2 - 170}M${w / 2 + 170} 42H${w - 42}V${h - 42}H42V42`, "var(--ink)", 2.4)}
      ${many(15, i => { const x = i % 2 ? w + 30 + rnd(i) * 50 : -70 + rnd(i) * 40, y = 40 + i * (h - 60) / 15; return S(`M${n1(x)} ${n1(y)}l-14 46M${n1(x + 24)} ${n1(y + 26)}l-11 36`, "#1b2530", 3, 'opacity=".55"'); })}${at(110, h - 60, 1, lamp)}${at(w - 110, h - 60, 1, lamp)}${many(Math.floor((w - 420) / 44), i => S(`M${210 + i * 44} ${h - 66}l22 -26`, "var(--ink)", 2.4, 'opacity=".5"'))}`; } },
  // «Сто лет одиночества»: тёплый берег с песком, пальмы и жёлтые бабочки
  tropic: { pad: [0, 140, 240, 140], draw(w, h) {
    const sand = bay(w, h, 60, 3); return `<g>${shoal(sand)}</g>${P(sand, "#f0cd7c")}${at(26, 26, 1, P(bay(w - 52, h - 52, 60, 3), "#0d7a77"))}${at(40, 40, 1, P(bay(w - 80, h - 80, 60, 3), "var(--field)"))}
      ${[[90, h - 40, 1.15], [w - 110, h - 34, 1.25], [w - 210, h - 26, .8], [30, h * .52, .95], [w - 30, h * .4, .95]].map(([x, y, k]) => at(n1(x), n1(y), k, palm)).join("")}${[[-40, .2, 1], [30, .8, .8], [w + 40, .68, 1.1], [w - 10, .17, .8], [w * .4, .985, 1]].map(([x, y, k], i) => at(n1(x), n1(h * y), k, fly, i * 23 - 40)).join("")}`; } },
  // остров для книги, которой свой берег ещё не нарисовали
  plain: { pad: [0, 100, 130, 100], draw: (w, h) => { const d = bay(w, h, 46, 8); return `<g>${shoal(d)}</g>${P(d, "var(--line)")}${at(14, 14, 1, P(bay(w - 28, h - 28, 46, 8), "var(--field)"))}`; } },
};
export const fog = (w, h) => { const d = bay(w, h, 70, 5); return `<path d="${d}" class="mist"/><path d="${d}" class="shore"/>${[[.2, .78, 1], [.62, .86, 1.2], [.86, .6, .8]].map(([x, y, k]) => at(n1(w * x), n1(h * y), k, '<path class="puff1" d="M-70 20A28 28 0 0 1 -58 -32A44 44 0 0 1 24 -44A34 34 0 0 1 74 -8A24 24 0 0 1 64 30H-60Z"/>')).join("")}`; };
