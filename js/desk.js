// «Слабое сердце»: книга про бумаги и перо, поэтому тут нет ярких портретов. Всё вырезано из синей бумаги, цвет дан только нескольким вещам.
// Внешность в рассказе почти не описана: силуэт честнее лица. О ком сказано одно имя, у того вензель вместо силуэта.
import { kit, addScenes } from "./scenes.js";
import { addFinds, find } from "./macondo.js";
import { heart as mark } from "./tree.js";
import { t as $t, folds } from "./say.js";
const { R, C, P, L, many, at } = kit;
const E = (x, y, a, b, f, e = "") => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`;
const I = ["#0f1830", "#1b2740", "#32436a", "#546a95", "#869cc2", "#bccae0", "#e6ecf5", "#ffffff"], WARM = "#ffd58a", RED = "#b8123f", GOLD = "#e0aa1e";
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/* ---------- Силуэты: профиль вправо, поле 200×240 ---------- */
const INK = I[1], cutline = (d, w = 2.4) => L(d, I[6], w, 'stroke-linejoin="round"');
// n: длина носа, c: подбородок вперёд, f: второй подбородок, w: ширина шеи
const head = ({ n = 0, c = 0, f = 0, w = 0 } = {}) => P(`M98 36C122 35 135 50 136 68Q137 74 135.500 79Q134.500 83 138 87L${149 + n} ${101 + n * .4}Q${151 + n} 107 142 108.500Q140 110 141 112.500Q147.500 115 146.500 119.500Q145 121.500 141.500 121.800Q146 123.500 145.500 127.500Q144 131.500 139 132Q137.500 135 ${141 + c} 140Q${142 + c} 150 ${130 + c} 153Q${118 + f} ${156 + f} ${112 + f * .5} ${160 + f}L${113 + w} 200H${66 - w}Q75 178 70 150Q50 124 53 86Q58 37 98 36Z`, INK);
const bust = (k = 0) => P(`M${72 - k * .3} 186Q${64 - k} 197 ${44 - k} 204Q${26 - k} 212 ${22 - k} 240H${172 + k}Q${172 + k} 212 ${150 + k} 203Q${124 + k * .4} 196 ${114 + k * .2} 184Z`, INK);
const LOOK = {
  vasya: () => `<g transform="rotate(5 90 200)">${head({ n: 1, c: -2, w: -4 }) + P("M136 66Q150 50 132 38Q120 22 92 25Q56 24 46 60Q40 84 50 108Q56 124 68 132Q70 112 80 104Q84 88 100 84Q118 82 126 66Z", INK) + cutline("M58 62Q84 40 122 48M52 84Q74 58 112 60M84 108Q80 92 90 90Q98 92 94 104Q90 112 84 108", 1.8)}</g>` + bust(-8) + P("M74 178L116 176L120 196L76 200Z", I[7]) + P("M100 190Q116 182 128 190Q126 200 112 200Q126 206 122 214Q108 214 100 200Q92 210 82 204Q86 194 100 190Z", INK, `stroke="${I[7]}" stroke-width="1.8"`) + cutline("M76 200L92 240M124 202L116 240"),
  arkady: (s) => head({ n: 4, c: 4, w: 10 }) + P("M137 72Q146 60 140 50Q146 42 134 38Q130 22 114 27Q102 14 88 25Q70 18 62 34Q46 36 48 54Q36 66 46 80Q40 96 50 106Q54 122 66 128L72 112Q78 122 88 120L92 92Q108 84 116 74Q128 78 137 72Z", INK) + cutline("M64 48Q78 36 92 42M94 38Q110 34 124 46M54 74Q66 58 82 62M86 116Q82 98 92 94", 1.8) + bust(16) + (s ? P("M58 168Q92 186 128 162Q136 172 130 186Q96 208 58 192Q50 180 58 168Z", GOLD) + P("M60 184Q44 206 40 238L62 240Q64 214 76 194Z", GOLD) + many(4, i => L(`M${72 + i * 15} ${176 + [2, 6, 3, -4][i]}l5 16`, "#a87708", 2.6)) + L("M46 226L63 229M50 212L68 215", "#a87708", 2.6) : P("M66 182L120 178L128 200L98 214L64 202Z", I[7]) + cutline("M98 214V240") + L("M98 212L92 196M98 212L108 194", INK, 2)),
  mavra: () => head({ n: 3, f: 6, w: 8 }) + P("M136 74Q142 50 126 34Q104 18 74 28Q44 42 44 84Q46 122 60 148Q50 168 40 178Q66 184 84 168Q106 166 124 156Q104 142 102 118Q104 88 136 74Z", I[3]) + cutline("M130 60Q104 74 98 108Q98 138 118 152M62 150Q80 162 104 160", 2.2) + many(5, i => C(70 + i % 2 * 12, 58 + i * 17, 2.6, I[6])) + bust(18) + cutline("M60 200Q90 220 128 202M94 214V240"),
  mashka: () => P("M118 92L112 54L138 74Q148 72 158 76L176 58L178 96Q186 112 172 124Q166 134 156 136Q170 164 170 196Q172 226 180 236H86Q56 236 58 200Q60 160 98 142Q116 134 120 118Q116 104 118 92Z", INK) + L("M70 226Q22 232 26 196Q30 172 48 178", INK, 13) + cutline("M172 108l22 -4M172 114l22 4M140 236Q136 206 144 190", 1.8) + E(163, 98, 4.5, 6, I[6]) + E(144, 99, 3.6, 6, I[6]),
  liza: (s) => head({ n: -3, c: -3, w: -9 }) + P("M137 66Q134 38 100 34Q68 32 56 60Q54 74 58 84Q34 74 26 92Q22 114 44 120Q62 120 68 104Q82 108 88 96L90 78Q116 84 137 66Z", INK) + many(2, i => P("M62 100Q50 112 60 122Q50 134 60 144Q52 156 62 168Q74 158 69 145Q76 134 69 123Q76 112 70 100Z", INK, `transform="translate(${i * 13 - 4} ${i * -6})" stroke="${I[6]}" stroke-width="1.4"`)) + cutline("M98 38Q96 60 90 80M36 92Q46 84 56 96M34 106Q46 100 58 108", 1.8) + P("M76 184Q58 200 38 208Q28 220 28 240H164Q162 218 148 208Q126 200 108 184Z", INK) + P("M38 212Q92 236 152 210L156 220Q92 250 34 224Z", I[7]) + many(6, i => L(`M${50 + i * 19} ${219 + [0, 5, 7, 7, 4, -1][i]}v9`, INK, 1.6)) + (s ? P("M52 88Q34 122 40 156L52 150Q50 120 64 96ZM62 98Q52 132 62 164L74 156Q66 128 76 102Z", RED, `stroke="${I[6]}" stroke-width="1.4"`) + P("M112 28Q78 12 54 34Q34 54 42 88Q50 102 66 104Q74 80 94 68Q112 58 116 44Z", I[7], `stroke="${INK}" stroke-width="2"`) + P("M112 28Q122 34 118 48Q110 60 94 68Q74 80 68 104Q60 104 57 98Q62 74 84 60Q104 48 104 26Z", RED) + many(7, i => C([121, 119, 110, 98, 86, 77, 71][i], [36, 49, 61, 70, 79, 91, 104][i], 5.4, I[7], `stroke="${INK}" stroke-width="1.2"`)) : ""),
  mama: () => head({ n: 2, f: 11, w: 6 }) + P("M136 60Q134 30 98 24Q54 24 46 66Q42 100 58 128Q66 138 74 134Q80 112 92 100Q98 78 136 60Z", INK) + many(8, i => C([134, 124, 113, 103, 95, 89, 83, 76][i], [56, 63, 70, 79, 90, 102, 115, 128][i], 8, I[6], `stroke="${INK}" stroke-width="1.6"`)) + cutline("M58 80Q70 48 112 40", 2) + bust(16) + P("M70 196Q98 214 122 196L132 206Q100 232 60 208Z", I[6]) + cutline("M54 210Q70 226 72 240M140 208Q126 224 122 240"),
  petya: () => at(18, 34, .86, head({ n: -5, c: -6, w: -12 }) + many(13, i => C([132, 122, 106, 90, 74, 60, 52, 48, 52, 60, 72, 86, 112][i], [54, 40, 33, 32, 36, 46, 60, 78, 96, 112, 118, 104, 58][i], 15, INK)) + P("M60 50H120V80L84 100H60Z", INK) + cutline("M122 44q8 -2 6 7M98 40q8 -4 8 5M70 44q8 -3 8 6M56 68q8 -3 8 6M58 92q8 -3 8 6M78 78q8 -3 8 6M106 62q8 -3 8 6", 1.8)) + P("M84 194Q62 200 52 212Q46 224 46 240H150Q150 222 140 210Q126 200 112 194Z", INK) + P("M78 190Q98 200 118 188Q132 196 130 206Q114 212 100 202Q84 214 68 206Q68 196 78 190Z", I[7]),
  yulian: () => head({ n: 5, c: 3, f: 13, w: 14 }) + P("M136 62Q126 34 96 31Q60 30 50 66Q44 96 60 126L70 124Q72 108 80 104L88 134Q100 142 108 134Q98 118 98 92Q112 70 136 62Z", INK) + cutline("M60 66Q86 42 126 52M56 86Q72 62 104 62M92 98Q90 120 102 132", 1.8) + bust(24) + P("M66 172L126 176L122 202L70 202Z", I[7]) + P("M66 186L124 188L122 204L68 204Z", INK) + P("M84 204H112L106 240H92Z", I[7]) + cutline("M66 204L84 240M126 204L116 240") + C(99, 218, 2.4, INK) + C(99, 230, 2.4, INK),
  clerk: () => at(34, 78, .68, LOOK.vasya().replace('rotate(5', 'rotate(-6')),
  leru: () => head({ n: 1, c: 0, w: -7 }) + P("M137 66Q132 34 98 32Q62 32 54 66Q52 84 60 96Q78 104 92 88Q112 82 137 66Z", INK) + P("M70 40Q66 14 88 12Q112 12 108 36Z", INK) + many(3, i => many(5, k => C(66 + i * 14 - k * .5, 92 + k * 13 + i * 2, 8.6, INK))) + cutline("M62 90q8 5 14 0M62 104q8 5 14 0M62 118q8 5 14 0M76 98q8 5 14 0M76 111q8 5 14 0M76 124q8 5 14 0M70 42Q88 34 108 40", 1.7) + P("M76 184Q56 198 40 206Q28 218 26 240H166Q164 216 148 206Q126 198 108 184Z", INK) + many(7, i => C(62 + i * 14, 205 + [0, 5, 8, 9, 8, 4, -1][i], 9, I[7], `stroke="${INK}" stroke-width="1.6"`)) + P("M98 206l-14 -8v18zM98 206l14 -8v18z", RED),
  // прежнего жениха читатель видел только со спины: он уехал
  ex: () => bust(8) + P("M72 120Q100 150 128 120L126 192H76Z", INK) + E(100, 100, 33, 42, INK) + P("M64 78L70 16H130L136 78Z", INK) + E(100, 78, 56, 10, INK) + cutline("M68 66H132M70 150Q100 164 130 150M100 200V240", 2.2),
};
const mono = l => `<circle cx="100" cy="116" r="74" fill="none" stroke="${I[3]}" stroke-width="2"/><circle cx="100" cy="116" r="67" fill="none" stroke="${I[3]}" stroke-width="1"/><text x="98" y="152" style="font:400 104px 'Great Vibes',cursive;fill:${INK};stroke:none;text-anchor:middle">${l}</text>`;
export const face = (p, pos) => { const art = LOOK[p.id], last = (p.stages || []).filter(s => s.at <= pos).at(-1)?.text; return `<g class="cut">${art ? art(last) : mono(p.names[0].name[0])}</g>`; };

/* ---------- Декорации: слои бумаги с тенью ---------- */
const Q = (d, f, s = .16) => P(d, I[0], `opacity="${s}" transform="translate(3 7)"`) + P(d, f);
const box = (x, y, w, h, f, s) => Q(`M${x} ${y}h${w}v${h}h${-w}z`, f, s);
const pool = (y, w, h, k = 1) => many(9, i => E(400, y, w * (1 - i * .095), h * (1 - i * .095), WARM, `opacity="${.045 * k}"`));
const snow = (n, k = 1, o = .9) => many(n, i => C((i * 211 + 37) % 800, (i * 97 + 11) % 420, (1.4 + i % 3) * k, "#fff", `opacity="${o}"`));
const glow = (x, y, r, o = .5) => many(4, i => C(x, y, r * (1 - i * .22), WARM, `opacity="${o * .34}"`));
const pane = (x, y, w, h, sky, inside = "", fr = I[7]) => box(x - 9, y - 9, w + 18, h + 18, fr) + `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${R(0, 0, w, h, sky)}${inside}</svg>` + R(x + w / 2 - 3, y, 6, h, fr) + R(x, y + h * .36, w, 6, fr) + box(x - 18, y + h + 7, w + 36, 11, fr);
const taper = (x, y, k = 1) => at(x, y, k, glow(0, -36, 74) + R(-6, -22, 12, 40, I[7]) + P("M0 -50q11 17 0 27q-11 -10 0 -27z", "#ff9d33") + P("M0 -40q5 9 0 15q-5 -6 0 -15z", "#fff3c4") + P("M-20 18H20L14 26H-14Z", GOLD));
const roofs = (y, f, step = 92, off = 0) => { let d = `M${off - 60} 620`; for (let i = 0, x = off - 60; x < 860; i++, x += step) { const h = y + [0, 34, -22, 18, -40, 10][i % 6]; d += `V${h}h8v-12h${step - 16}v12h8`; } return d + "V620Z"; };
const wins = (x, y, c, r, f, lit = -1) => many(c * r, i => R(x + i % c * 24, y + Math.floor(i / c) * 36, 12, 20, i === lit ? WARM : f));
const smoke = (x, y, c = I[5], h = 120) => P(`M${x} ${y}q-14 -${h * .3} 2 -${h * .55}q12 -${h * .25} -4 -${h * .45}q28 ${h * .1} 20 ${h * .46}q-10 ${h * .3} -8 ${h * .54}z`, c, 'opacity=".55"');
const spire = (x, y, f) => P(`M${x - 34} ${y}V${y - 44}H${x - 15}V${y - 84}H${x - 9}L${x} ${y - 214}L${x + 9} ${y - 84}H${x + 15}V${y - 44}H${x + 34}V${y}Z`, f);
const lampost = (x, y, on) => (on ? glow(x, y - 128, 66, .55) : "") + R(x - 4, y - 112, 8, 124, I[1]) + P(`M${x - 13} ${y - 142}H${x + 13}L${x + 8} ${y - 112}H${x - 8}Z`, on ? WARM : I[6], `stroke="${I[1]}" stroke-width="3"`) + P(`M${x - 17} ${y - 142}L${x} ${y - 158}L${x + 17} ${y - 142}Z`, I[1]);
const sled = (x, y, k) => at(x, y, k, P("M-96 24Q-116 24 -112 8M-96 24H40Q60 24 60 8", "none", `stroke="${I[1]}" stroke-width="6" stroke-linecap="round"`) + P("M-84 16L-92 -34Q-54 -34 -48 -4H20L30 16Z", I[1]) + P("M-58 -8Q-66 -48 -44 -54Q-24 -50 -26 -8Z", I[2]) + C(-44, -62, 12, I[2]) + P("M6 -6Q0 -50 18 -56Q38 -50 34 -6Z", I[1]) + P("M4 -64H32L28 -78H8Z", I[1]) + C(18, -60, 9, I[1]) + P("M70 -4Q66 -44 104 -44L150 -46Q166 -84 186 -76L200 -58L178 -50Q174 -20 156 -14L166 24H156L144 -8H96L88 24H78L84 -10Z", I[1]) + L("M34 -30Q90 -58 182 -62", I[1], 2.4));
const bed = (x, y, k, a = I[3]) => at(x, y, k, Q("M0 0H16V44H214V-10H230V104H214V84H16V104H0Z", I[2]) + Q("M16 26Q60 14 214 28V62H16Z", a) + Q("M18 24Q30 2 62 10Q74 20 66 34H20Z", I[7]));
const table = (x, y, k, stuff = "") => at(x, y, k, Q("M-120 0H120V14H-120Z", I[2]) + Q("M-108 14H-94L-98 110H-106ZM94 14H108L106 110H98Z", I[2]) + Q("M-40 14H86V46H-40Z", I[3]) + C(22, 30, 4, GOLD) + stuff);
const sheets = (x, y, n) => many(n, i => P(`M${x + i % 2 * 5} ${y - i * 5}h64l6 5h-64z`, i % 2 ? I[6] : I[7], `stroke="${I[4]}" stroke-width="1"`));
const quill = (x, y, k = 1) => at(x, y, k, P("M-15 0H15L12 -22H-12Z", I[0]) + P("M4 -20Q26 -62 66 -84Q60 -44 20 -28Z", I[7], `stroke="${I[3]}" stroke-width="1.6"`) + L("M2 -14Q24 -54 60 -80", I[3], 1.6));
const chamber = (wall, stripe, floor, sky, inside, lit) => R(0, 0, 800, 600, wall) + many(20, i => R(i * 42, 0, 14, 330, stripe, 'opacity=".5"')) + Q("M0 322H800V338H0Z", I[6]) + R(0, 338, 800, 262, floor) + many(5, i => R(0, 372 + i * i * 13, 800, 2, I[0], 'opacity=".12"'))
  + pane(334, 62, 132, 172, sky, inside) + bed(74, 232, 1.02) + bed(560, 238, .92, I[4]) + table(400, 262, .96, sheets(-92, -5, 3) + quill(-4, 0) + (lit ? taper(74, -26) : P("M66 0h16v-16h-16z", I[7]) + P("M54 0H94L88 8H60Z", GOLD)));
const town = (sky, far, near, s = "", lit = false) => R(0, 0, 800, 600, sky) + s + Q(roofs(150, far, 104, -20), far, .1) + smoke(150, 130) + smoke(560, 110) + Q("M-10 620V96H150V620ZM650 620V70H810V620Z", near) + wins(20, 124, 5, 6, lit ? I[3] : I[5], lit ? 7 : -1) + wins(672, 100, 5, 6, lit ? I[3] : I[5], lit ? 12 : -1) + Q("M172 620V176H300V620ZM506 620V160H630V620Z", near) + wins(192, 200, 4, 4, lit ? I[3] : I[5], lit ? 5 : -1) + wins(526, 184, 4, 4, lit ? I[3] : I[5], lit ? 2 : -1) + ["M-14 98H154V86H-14Z", "M646 72H814V60H646Z", "M168 178H304V167H168Z", "M502 162H634V151H502Z"].map(d => P(d, "#fff")).join("");
const drift = P("M0 372Q140 336 320 360T640 350T800 362V600H0Z", I[5]) + Q("M0 412Q200 376 420 402T800 392V600H0Z", I[6]);
const fort = (y, f) => P(`M0 ${y}V${y - 26}H180V${y - 46}H226V${y - 26}H330V${y - 58}H470V${y - 30}H590V${y - 48}H640V${y - 26}H800V${y}Z`, f) + spire(400, y - 40, f);
const cap = (x, y, k, a) => at(x, y, k, R(-3, 30, 6, 54, I[2]) + E(0, 86, 24, 6, I[2]) + P("M-30 30Q-40 -20 0 -26Q40 -20 30 30Q0 44 -30 30Z", I[7], `stroke="${I[3]}" stroke-width="1.6"`) + P("M-32 22Q0 -14 32 22L34 34Q0 6 -34 34Z", a) + many(5, i => C(-26 + i * 13, 30 - [0, 11, 14, 11, 0][i], 5, I[7], `stroke="${I[3]}" stroke-width="1"`)));

const S = {
  room: () => chamber(I[4], I[5], I[5], I[2], roofs(90, "", 40, 0) && P("M0 110H40V92H78V120H132V172H0Z", I[1]) + R(12, 128, 8, 12, WARM) + snow(26, .8), true),
  night: () => chamber(I[2], I[3], I[3], I[0], P("M0 120H44V100H84V128H132V172H0Z", "#0a1124") + C(100, 34, 13, I[6]) + snow(18, .7), true) + pool(440, 430, 130),
  day: () => chamber(I[5], I[6], I[6], "#dfe9f7", P("M0 112H40V94H80V122H132V172H0Z", I[4]) + P("M0 110H40V104H0ZM40 94H80V88H40ZM80 122H132V116H80Z", "#fff") + many(7, i => L(`M${8 + i * 20} 172q6 -26 ${i % 2 ? 14 : -4} -40m-3 14l9 -9m-14 0l-7 -8`, "#fff", 2.4)), false) + P("M334 340L466 340L560 600H240Z", "#fff", 'opacity=".34"'),
  street: () => town(I[3], I[4], I[2], snow(30), true) + drift + lampost(332, 372, true) + lampost(486, 366, true) + snow(38, 1.2),
  shop: () => R(0, 0, 800, 600, "#f3dde4") + many(20, i => R(i * 42, 0, 12, 340, "#fff", 'opacity=".5"')) + Q("M0 336H800V352H0Z", I[7]) + R(0, 352, 800, 248, I[5]) + pane(338, 44, 124, 150, I[2], P("M0 96H36V80H74V104H124V150H0Z", I[1]) + snow(20, .8)) + [150, 252].map(y => box(96, y, 210, 9, I[2])).join("") + [150, 252].map(y => box(496, y, 210, 9, I[2])).join("")
    + [[136, 88, .7, I[4]], [202, 86, .7, GOLD], [268, 88, .7, I[3]], [136, 190, .7, "#d88aa2"], [268, 190, .7, I[4]], [530, 88, .7, I[3]], [600, 86, .7, "#d88aa2"], [668, 88, .7, I[4]], [530, 190, .7, GOLD], [668, 190, .7, I[3]]].map(a => cap(...a)).join("") + Q("M270 300H530V356H270Z", I[2]) + Q("M258 290H542V304H258Z", I[3]) + cap(400, 222, .98, RED),
  parlor: () => R(0, 0, 800, 600, "#c9d6ea") + many(12, i => many(5, k => P(`M${i * 70 + k % 2 * 35} ${40 + k * 58}l7 -11l7 11l-7 11z`, I[7], 'opacity=".55"'))) + Q("M0 322H800V338H0Z", I[7]) + R(0, 338, 800, 262, I[5]) + pane(150, 66, 104, 156, I[2], P("M0 104H34V90H70V112H104V156H0Z", I[1]) + snow(18, .7)) + pane(546, 66, 104, 156, I[2], P("M0 96H44V110H74V88H104V156H0Z", I[1]) + snow(18, .7)) + [[136, 268], [532, 664]].map(([a, b]) => Q(`M${a} 48H${b}V78Q${(a + b) / 2} 98 ${a} 78Z`, I[7])).join("")
    + glow(400, 170, 120, .5) + Q("M290 262Q400 246 510 262L526 338H274Z", I[7]) + at(400, 214, .86, P("M-34 -26H34Q42 22 16 50H-16Q-42 22 -34 -26Z", GOLD) + P("M4 -26H34Q42 22 16 50H4Q22 12 4 -26Z", "#b8860f") + R(-38, -34, 76, 9, "#b8860f", 'rx="4"') + P("M-12 -52H14V-34H-12Z", "#b8860f") + P("M-4 -70q14 -12 2 -26q22 10 12 26z", "#fff", 'opacity=".7"') + L("M36 10h16v12", "#b8860f", 6)) + [318, 356, 452, 488].map(x => P(`M${x - 13} 246H${x + 13}Q${x + 11} 266 ${x} 266T${x - 13} 246Z`, I[6], `stroke="${I[3]}" stroke-width="2"`)).join(""),
  hall: () => R(0, 0, 800, 600, I[5]) + [96, 236, 564, 704].map(x => box(x - 24, 40, 48, 290, I[7]) + box(x - 34, 28, 68, 18, I[7]) + box(x - 34, 318, 68, 18, I[7])).join("") + Q("M0 0H800V34H0Z", I[7]) + Q("M280 340V126Q400 34 520 126V340Z", I[4]) + many(6, i => R(292 + i * 7, 320 - i * 24, 216 - i * 14, 16, i % 2 ? I[6] : I[7])) + P("M362 340L386 192H414L438 340Z", RED, 'opacity=".85"') + R(0, 336, 800, 264, I[6]) + many(4, i => R(0, 356 + i * i * 22, 800, 2, I[5])) + many(9, i => L(`M${400 + (i - 4) * 90} 336L${400 + (i - 4) * 230} 600`, I[5], 2)),
  neva: () => R(0, 0, 800, 600, "#d5e0f0") + C(610, 92, 34, "#fff8e2") + C(610, 92, 60, "#fff8e2", 'opacity=".4"') + Q(roofs(214, I[5], 74, -30), I[5], .06) + smoke(190, 200, "#fff") + smoke(676, 196, "#fff") + fort(286, I[3]) + R(0, 284, 800, 316, I[7]) + P("M0 284Q220 308 420 298T800 300V600H0Z", I[6]) + P("M0 344Q260 316 500 338T800 326V600H0Z", "#f6f9fd") + P("M0 420Q240 392 460 412T800 398V600H0Z", "#dde6f3") + many(16, i => L(`M${20 + i * 52} ${330 + i % 4 * 12}h${22 + i % 3 * 12}`, I[5], 2.4)) + sled(238, 308, .56) + many(9, i => P(`M${470 + i * 30} 318l4 -24l5 24z`, I[3])),
  office: () => R(0, 0, 800, 600, "#a9b9d4") + Q("M0 330H800V346H0Z", I[6]) + R(0, 346, 800, 254, I[5]) + [262, 432].map(x => pane(x, 44, 106, 178, "#e6eef9", snow(10, .7) + P("M0 130H50V116H106V178H0Z", I[4]))).join("") + [56, 598].map(x => box(x, 56, 150, 262, I[2]) + many(4, r => many(7, i => R(x + 9 + i * 19, 68 + r * 62, 15, 46, [I[7], I[5], I[6], I[4]][(i + r * 3) % 4])) + R(x, 114 + r * 62, 150, 7, I[1]))).join("") + [286, 514].map(x => table(x, 278, .62, sheets(-80, -4, 4) + quill(48, 0, .9))).join(""),
  dusk: () => R(0, 0, 800, 600, "#7d6a93") + P("M0 130H800V300H0Z", "#c65f78") + P("M0 196H800V300H0Z", "#ee8f7a") + E(420, 288, 260, 46, "#ffd08a", 'opacity=".7"') + Q(roofs(206, "#6c5a86", 80, -20), "#6c5a86", .06) + many(6, i => smoke(70 + i * 134, 200, "#f3dce4", 170)) + fort(292, "#3f3a63") + P("M0 290H800V600H0Z", "#c7b8d4") + P("M0 346Q240 316 480 340T800 330V600H0Z", "#ddd2e6") + many(34, i => R((i * 173) % 800, 306 + (i * 47) % 90, 3, 3, "#fff")) + many(12, i => L(`M${20 + i * 68} ${324 + i % 3 * 14}h${30 + i % 3 * 12}`, "#f3a98f", 2.4)),
  church: () => R(0, 0, 800, 600, I[2]) + Q("M120 340V150Q400 -90 680 150V340Z", I[3]) + Q("M250 340V170Q400 30 550 170V340Z", I[1]) + glow(400, 190, 190, .5) + [[300, 176, 54, 96], [373, 128, 54, 144], [446, 176, 54, 96]].map(([x, y, w, h]) => Q(`M${x} ${y + h}V${y + 26}Q${x + w / 2} ${y - 16} ${x + w} ${y + 26}V${y + h}Z`, GOLD) + P(`M${x + 8} ${y + h - 8}V${y + 32}Q${x + w / 2} ${y} ${x + w - 8} ${y + 32}V${y + h - 8}Z`, I[2]) + C(x + w / 2, y + 46, 11, WARM) + P(`M${x + 14} ${y + h - 8}Q${x + w / 2} ${y + 46} ${x + w - 14} ${y + h - 8}Z`, WARM)).join("") + many(9, i => taper(200 + i * 50, 306 - Math.abs(4 - i) * 5, .5)) + Q("M0 338H800V600H0Z", I[4]) + pool(430, 380, 110, 1.1),
};
// Обложка: первая строка рассказа, «в одном четвертом этаже»
const cover = () => R(0, 0, 800, 600, "#182444") + many(6, i => R(0, 60 + i * 46, 800, 560, "#5a6fa3", 'opacity=".09"')) + snow(46, 1.2, .8) + Q(roofs(372, I[3], 88, -40), I[3], .1) + spire(262, 400, I[3]) + Q(roofs(440, I[2], 112, -70), I[2], .2)
  + `<g transform="translate(0 76)">` + Q("M296 640V286H512V640Z", I[1], .3) + P("M288 288H520V272H288Z", "#fff") + R(330, 236, 26, 38, I[1]) + P("M326 238H360V228H326Z", "#fff") + `<g class="puff">${smoke(343, 228, I[5], 60)}</g>` + many(16, i => R(318 + i % 4 * 47, 308 + Math.floor(i / 4) * 62, 28, 40, i === 2 ? WARM : I[2])) + glow(426, 328, 56, .5) + R(412, 308, 28, 40, WARM) + R(424, 308, 3, 40, I[1]) + R(412, 325, 28, 3, I[1]) + "</g>"
  + Q("M0 566Q180 520 400 552T800 538V640H0Z", "#fff", .2) + snow(40, 1.8);
addScenes({ ...Object.fromEntries(Object.entries(S).map(([k, f]) => ["sl_" + k, f])), slaboe: cover });

/* ---------- Ящик стола: вещи, вырезанные из той же бумаги ---------- */
const ST = `stroke="${I[1]}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const lines = (x, y, n, w = 34, c = I[3]) => many(n, r => L(`M${x} ${y + r * 9}q4 -6 7 0t7 0t7 0t7 0${w > 34 ? "t7 0t7 0" : ""}`, c, 1.8));
const book1 = (x, y, w, h, f, t = "") => `<g ${t}>` + P(`M${x} ${y}h${w}q5 ${h / 2} 0 ${h}h${-w}q-6 ${-h / 2} 0 ${-h}z`, f, ST) + R(x + 6, y + 3, w - 8, h - 6, I[7]) + L(`M${x + 6} ${y + h / 2}h${w - 10}`, I[5], 1.4) + "</g>";
addFinds({
  sl_pipe: P("M12 30Q8 22 16 20L78 66Q84 54 98 52L112 56Q114 88 96 96Q78 100 72 82Z", I[2], ST) + P("M94 53L113 57L114 48L97 44Z", GOLD, ST) + L("M12 30L24 38", I[7], 3) + smoke(106, 42, I[4], 40),
  sl_pen: P("M96 8Q60 10 40 42Q30 62 34 74Q66 70 84 46Q96 28 96 8Z", I[7], ST) + L("M92 14Q52 44 26 96", I[1], 2.4) + L("M70 22l-6 14M56 32l-4 14M80 40l-16 2M66 56l-16 4", I[4], 1.8) + P("M26 96L20 108L30 98Z", I[1], ST) + C(18, 104, 5, I[1]) + C(9, 96, 2.6, I[1]) + C(30, 106, 2, I[1]),
  sl_note: P("M22 14H92V100H22Z", I[3], ST) + P("M30 10H100V94H30Z", I[7], ST) + lines(42, 30, 6, 48) + P("M66 70L108 84L98 106L58 92Z", I[7], ST) + lines(70, 84, 1),
  sl_bonnet: at(60, 46, 1.25, P("M-30 30Q-42 -24 0 -30Q42 -24 30 30Q0 46 -30 30Z", I[7], ST) + P("M-32 20Q0 -16 32 20L34 33Q0 4 -34 33Z", RED, ST) + many(6, i => C(-28 + i * 11.2, 30 - [0, 9, 13, 13, 9, 0][i], 5.6, I[7], ST)) + L("M-26 36Q-22 48 -30 50M26 36Q22 48 30 50", RED, 4)),
  sl_scarf: P("M22 22Q60 44 98 22Q108 34 98 46Q60 68 22 46Q12 34 22 22Z", GOLD, ST) + P("M36 48L28 100L50 102L56 54Z", GOLD, ST) + P("M58 54L66 92L86 88L74 50Z", GOLD, ST) + L("M32 80l20 2M34 70l20 2M64 78l19 -4M62 68l19 -4M36 34l-2 12M52 40l-1 12M68 40l1 12M84 34l2 12", "#a87708", 2.4) + L("M30 100v8M38 101v8M46 102v7M69 92l2 8M77 90l2 8", GOLD, 3),
  sl_wallet: P("M12 28H108V90H12Z", I[3], ST) + R(18, 34, 84, 50, "none", `stroke="${GOLD}" stroke-width="2.4" stroke-dasharray=".1 5" stroke-linecap="round"`) + P("M44 78L46 62Q44 52 54 52H68L74 42L82 40L88 46L80 50L76 62L78 78H73L70 66H54L49 78Z", I[7]) + L("M76 41L68 26M72 34l-9 -1M80 40L88 25M84 33l9 0", GOLD, 2.6),
  sl_samovar: at(60, 52, 1.08, P("M-34 -26H34Q42 22 16 44H-16Q-42 22 -34 -26Z", GOLD, ST) + P("M4 -25H33Q41 20 16 43H4Q22 12 4 -25Z", "#b8860f") + R(-38, -34, 76, 9, "#b8860f", ST) + R(-13, -48, 26, 14, GOLD, ST) + L("M35 8h14v12", INK, 5) + R(-20, 44, 40, 8, INK, 'rx="3"')),
  sl_lock: P("M20 24L100 16L106 92L26 100Z", I[7], ST) + P("M60 28Q88 32 82 52Q74 68 56 62Q42 54 54 46Q68 42 68 54M60 28Q36 34 42 60Q50 82 74 82Q90 78 84 68", "none", `stroke="${I[1]}" stroke-width="6" stroke-linecap="round"`) + P("M58 28l-13 -8l1 15zM58 28l13 -9l1 15z", RED, ST),
  sl_sheet: P("M22 8H98V104H22Z", I[7], ST) + many(4, r => many(2, k => lines(29 + k * 35, 24 + r * 20, 1, 28, [I[3], I[1], I[2]][(r + k) % 3]))) + C(82, 88, 7, I[1]) + C(92, 80, 2.6, I[1]) + C(74, 96, 2, I[1]) + L("M28 90h30M30 98h20", I[1], 2),
  sl_biscuit: [[14, 30, -12], [50, 14, 8], [34, 58, 4]].map(([x, y, a]) => `<g transform="rotate(${a} ${x + 24} ${y + 18})">${R(x, y, 54, 34, "#f1c987", ST + ' rx="6"')}${many(6, i => C(x + 12 + i % 3 * 15, y + 11 + Math.floor(i / 3) * 12, 2.2, "#a8712a"))}</g>`).join("") + [[98, 60], [104, 74], [22, 100]].map(([x, y]) => C(x, y, 2.6, "#d9a65a")).join(""),
  sl_stack: many(6, i => book1(18 + [0, 6, -3, 4, -2, 5][i], 88 - i * 14, 78, 13, [I[2], I[3], I[1], I[4], I[2], I[3]][i])),
  sl_piano: P("M12 26H108V66H12Z", I[2], ST) + P("M8 64H112V80H8Z", I[7], ST) + many(13, i => L(`M${16 + i * 7.6} 66V79`, I[4], 1.4)) + [0, 1, 3, 4, 5, 7, 8, 10, 11].map(i => R(21 + i * 7.6, 65, 4, 8, I[1])).join("") + P("M16 80H26V104H18ZM94 80H104L102 104H94Z", I[2], ST) + P("M44 30H76V56H44Z", I[7], ST) + lines(48, 40, 2, 28),
  sl_cup: P("M18 40L44 46L50 36L60 50L54 90Q26 92 18 40Z", I[7], ST) + P("M70 44L82 36L100 32Q98 78 70 88L76 68L66 60Z", I[7], ST) + L("M26 60Q38 66 50 62M78 54Q88 52 94 46", I[3], 4) + L("M99 42q15 0 9 13t-17 11", I[4], 5) + P("M58 100L68 94L74 104Z", I[7], ST) + P("M10 98L22 102L14 108Z", I[7], ST),
  sl_novel: P("M22 18L84 10L98 90L36 100Z", I[3], ST) + P("M36 100L98 90L102 98L42 108Z", I[7], ST) + P("M36 32L76 27L79 46L39 51Z", I[7]) + lines(43, 42, 1) + L("M22 18L36 100", I[1], 4),
  sl_dry: P("M96 8Q60 10 40 42Q30 62 34 74Q66 70 84 46Q96 28 96 8Z", I[7], ST) + L("M92 14Q52 44 26 96", I[1], 2.4) + P("M26 96L20 108L30 98Z", I[7], ST) + L("M34 104h66M46 96h54", I[5], 2, 'stroke-dasharray="1 7"'),
  sl_knife: P("M14 88L70 50L78 62L26 98Q14 100 14 88Z", RED, ST) + P("M70 50L104 18Q110 34 78 62Z", I[6], ST) + C(30, 86, 2.4, I[7]) + C(62, 64, 2.4, I[7]),
  sl_wrap: P("M18 34L60 18L102 34L96 92H24Z", I[7], ST) + L("M18 34L60 58L102 34M24 92L50 54M96 92L70 54", I[4], 2) + P("M48 48Q66 36 72 52Q74 66 58 66Q46 62 54 54", "none", `stroke="${I[1]}" stroke-width="5" stroke-linecap="round"`),
});
const SEALED = `<svg viewBox="0 0 120 112" aria-hidden="true">${P("M14 28H106V94H14Z", I[7], ST) + L("M14 28L60 66L106 28M14 94L48 58M106 94L72 58", I[4], 2.4) + C(60, 64, 14, RED, ST) + C(60, 64, 8.5, "none", 'stroke="#fff" stroke-width="1.6" opacity=".6"')}</svg>`;

/* ---------- Часы: «шестой час» это время от пяти до шести ---------- */
export function clock(hour) {
  const [h, m] = hour.split(":").map(Number), p = (deg, r) => [50 + Math.sin(deg * Math.PI / 180) * r, 50 - Math.cos(deg * Math.PI / 180) * r].map(v => v.toFixed(1)).join(" "), a = (h % 12) * 30;
  return `<svg class="dial" viewBox="0 0 100 100" aria-hidden="true"><circle class="rim" cx="50" cy="50" r="46"/>${m ? `<path class="slice" d="M50 50L${p(a, 44)}A44 44 0 0 1 ${p(a + 30, 44)}Z"/>` : ""}${many(12, i => `<path class="mark" d="M${p(i * 30, 40)}L${p(i * 30, i % 3 ? 36 : 32)}"/>`)}${m ? "" : `<path class="hand" d="M50 50L${p(0, 34)}"/>`}<path class="hand big" d="M50 50L${p(a + m / 2, 25)}"/><circle class="nail" cx="50" cy="50" r="4"/></svg>`;
}

/* ---------- Дорога: следы на снегу ---------- */
// Карта условная: где дом и Коломна, в книге сказано, остальное поставлено примерно и так и подписано
const AT = { home: [204, 40], neva: [214, 128], leru: [196, 208], kolomna: [76, 236], yulian: [286, 192], office: [286, 238] }, SURE = ["home", "neva", "leru", "kolomna"];
const SIDE = { home: [0, -18], neva: [40, 4], leru: [36, 6], kolomna: [0, 24], yulian: [0, -20], office: [0, 24] };
function prints(a, b, who, turn) { // шаг у каждого свой: один отмеривает шаги, другой семенит
  const [x1, y1] = AT[a], [x2, y2] = AT[b], mx = (x1 + x2) / 2 + (y1 - y2) * .13 * turn, my = (y1 + y2) / 2 + (x2 - x1) * .13 * turn, q = t => [(1 - t) ** 2 * x1 + 2 * t * (1 - t) * mx + t * t * x2, (1 - t) ** 2 * y1 + 2 * t * (1 - t) * my + t * t * y2];
  const len = Math.hypot(x2 - x1, y2 - y1), step = who === "arkady" ? 12 : 7.6, n = Math.floor((len - 26) / step), out = [];
  for (let i = 0; i <= n; i++) { const t = (13 + i * step) / len, [x, y] = q(t), [u, v] = q(Math.min(1, t + .01)), d = Math.atan2(v - y, u - x); out.push({ x, y, d, i }); }
  return out;
}
function track(w, pos, on) {
  const st = w.stops.filter(s => s.at <= pos); let k = 0, html = "";
  for (let i = 1; i < st.length; i++) for (const [j, who] of w.who.entries()) {
    const off = w.who.length > 1 ? (j ? 5 : -5) : 0, start = (i - 1) * .7;
    for (const p of prints(st[i - 1].spot, st[i].spot, who, st[i].spot === st[i - 2]?.spot ? 1 : -1)) { const s = off + (p.i % 2 ? 2.4 : -2.4), x = p.x - Math.sin(p.d) * s, y = p.y + Math.cos(p.d) * s; html += `<ellipse class="${who}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${who === "arkady" ? 3.9 : 2.8}" ry="${who === "arkady" ? 2 : 1.5}" transform="rotate(${(p.d * 57.3).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" style="animation-delay:${(start + p.i * (who === "arkady" ? .05 : .032)).toFixed(2)}s"/>`; k++; }
  }
  return `<g class="steps" data-track="${on}">${html}</g>`;
}
const plan = (walks, pos, spots, pick) => { const seen = new Set(walks.flatMap(w => w.stops.filter(s => s.at <= pos).map(s => s.spot)));
  return `<svg class="plan" viewBox="0 0 360 272" role="img" aria-label="${$t("Карта: {a}", { a: esc(spots.filter(s => seen.has(s.id)).map(s => s.name).join(", ")) })}"><path class="ice" d="M360 92Q292 84 244 108Q196 124 150 78Q104 40 0 34V62Q86 68 128 104Q150 128 136 150Q104 178 0 170V204Q116 212 162 172Q196 142 254 140Q308 126 360 132Z"/><path class="ice thin" d="M124 188Q170 262 150 272M232 142Q250 210 360 226"/><text class="land" x="24" y="122">${$t("Васильевский")}</text><text class="land" x="24" y="136">${$t("остров")}</text><text class="land" x="306" y="34" text-anchor="middle">${$t("Петербургская")}</text><text class="land" x="306" y="48" text-anchor="middle">${$t("сторона")}</text><text class="water" x="322" y="115" text-anchor="middle">${$t("Нева")}</text>
    ${walks.map((w, i) => i === pick ? track(w, pos, i) : "").join("")}
    ${spots.filter(s => seen.has(s.id)).map(s => { const [x, y] = AT[s.id], [dx, dy] = SIDE[s.id]; return `<g class="spot${SURE.includes(s.id) ? "" : " guess"}"><circle cx="${x}" cy="${y}" r="7"/>${SURE.includes(s.id) ? "" : `<text class="q" x="${x}" y="${y + 4}" text-anchor="middle">?</text>`}<text x="${x + dx}" y="${y + dy + 4}" text-anchor="${Math.abs(dx) > 20 ? "start" : "middle"}">${s.id === "neva" ? "" : esc(s.id === "yulian" ? $t("Юлиан Мастакович") : s.name)}</text></g>`; }).join("").replaceAll(`x="${AT.leru[0] + 36}"`, `x="${AT.leru[0] + 13}"`).replaceAll(`x="${AT.neva[0] + 40}"`, `x="${AT.neva[0] + 13}"`)}</svg>`; };

/* ---------- Сколько осталось писать ---------- */
function pile({ n, s }) {
  const top = 120 - n * 13; let h = many(n, i => book1(48 + [0, 8, -4, 5, -2, 7, 1][i % 7], 107 - i * 13, 104, 12.4, [I[2], I[3], I[1], I[4]][i % 4]));
  h += many(s || (n ? 0 : 1), i => `<g transform="translate(${n ? 34 + i * 40 : 62} ${n ? top - 46 - i * 5 : 50}) rotate(${n ? -7 + i * 15 : -4})">${P("M0 0H56V64H0Z", I[7], ST) + lines(9, 16, 5)}</g>`);
  const lift = n > 5 ? 0 : 26; return `<svg viewBox="0 ${lift} 220 ${128 - lift}" aria-hidden="true"><path d="M8 122H212" stroke="${I[3]}" stroke-width="3" stroke-linecap="round"/>${h}<g transform="translate(182 120)">${P("M-15 0H15L12 -22H-12Z", I[1]) + P("M4 -20Q22 -56 34 -84Q42 -44 14 -24Z", I[7], ST)}</g></svg>`;
}

/* ---------- Древо: кто кому кто, линиями ---------- */
// Родни в рассказе на одну семью, поэтому в древе не поколения, а все люди вокруг двух друзей. Кто кому кем приходится, берётся из связей книги, здесь только места и дороги линий.
const ROW = [0, 212, 420], SPOT = { mama: [-192, 0], leru: [0, 0], yulian: [128, 0], mashka: [256, 0], petya: [-256, 1], liza: [-128, 1], vasya: [0, 1], arkady: [128, 1], mavra: [256, 1], ex: [-256, 2], clerk: [-128, 2], horoh: [0, 2], esper: [128, 2], ploh: [256, 2] };
// Через кого герой попал в рассказ: про эту связь и говорит подпись под его именем
const VIA = { vasya: "arkady", arkady: "vasya", liza: "vasya", yulian: "vasya", leru: "vasya", clerk: "vasya", mama: "liza", petya: "liza", ex: "liza", horoh: "arkady", esper: "arkady", ploh: "arkady", mavra: "arkady", mashka: "mavra" };
const wrap = t => folds(t, 12, 2);
const elbow = (x0, y0, x1, y1, y) => { const s = Math.sign(x1 - x0), q = Math.min(13, Math.abs(x1 - x0) / 2); return s ? `M${x0} ${y0}V${y - q}Q${x0} ${y} ${x0 + s * q} ${y}H${x1 - s * q}Q${x1} ${y} ${x1} ${y + q}V${y1}` : `M${x0} ${y0}V${y1}`; };
const KIND = { blood: $t("родители и дети"), love: $t("любовь"), crush: $t("влюблённость"), friend: $t("дружба"), power: $t("служба"), talk: $t("знакомы") };
export function grove(ids, ties, o) { // o: name(id), face(id), fresh(id). word(a, b): кем a приходится b
  const nodes = ids.filter(id => SPOT[id]).map(id => ({ id, x: SPOT[id][0], y: ROW[SPOT[id][1]] })), by = new Map(nodes.map(n => [n.id, n])); if (nodes.length < 2) return null;
  const key = (a, b) => [a, b].sort().join(), tie = (a, b) => ties.find(t => key(t.a, t.b) === key(a, b)), word = (a, b) => { const t = tie(a, b); return t ? { type: t.type, text: t.a === a ? t.say[0] : t.say.at(-1) } : null; };
  const told = (id, hub) => hub ? (hub === id ? null : word(id, hub)) : word(id, VIA[id]) || word(id, "arkady") || word(id, "vasya");
  const text = (id, w) => { const name = o.name(id); return [wrap(name), w && !name.toLowerCase().includes(w.text) ? wrap(w.text) : []]; };
  const low = id => by.get(id).y + 56 + text(id, told(id)).flat().length * 20; // где кончается подпись: оттуда линия идёт вниз
  const lines = [], add = (a, b, d, badge) => { const t = by.has(a) && by.has(b) && tie(a, b); if (t) { const c = badge === "crush" ? "crush" : t.type === "kin" ? "blood" : t.type; lines.push({ key: key(a, b), c, d: d(by.get(a), by.get(b)), badge: c === "love" ? [(by.get(a).x + by.get(b).x) / 2, by.get(a).y, true] : c === "crush" ? [-64, by.get(a).y - 76, false] : null }); } };
  const side = (a, b) => `M${a.x + 46} ${a.y}H${b.x - 46}`;
  for (const id of ["liza", "petya"]) add("mama", id, (a, b) => elbow(a.x, low("mama"), b.x, b.y - 46, b.y - 72));
  add("liza", "vasya", side); add("vasya", "arkady", side); add("arkady", "mavra", side);
  if (tie("arkady", "liza")?.type === "love") add("arkady", "liza", (a, b) => `M${a.x - 24} ${a.y - 39}C${a.x - 62} ${a.y - 92} ${b.x + 62} ${b.y - 92} ${b.x + 24} ${b.y - 39}`, "crush");
  add("yulian", "arkady", (a, b) => `M${a.x} ${low("yulian")}V${b.y - 46}`); add("yulian", "vasya", (a, b) => `M${a.x - 46} ${a.y}H76Q63 ${a.y} 63 ${a.y + 13}V${b.y - 78}Q63 ${b.y - 52} 34 ${b.y - 31}`);
  by.has("vasya") && tie("leru", "vasya") ? add("leru", "vasya", (a, b) => `M${a.x} ${low("leru")}V${b.y - 46}`) : add("leru", "arkady", (a, b) => elbow(a.x, low("leru"), b.x - 14, b.y - 44, b.y - 72));
  add("mashka", "mavra", (a, b) => `M${a.x} ${low("mashka")}V${b.y - 46}`);
  add("liza", "ex", (a, b) => elbow(a.x, low("liza"), b.x, b.y - 46, b.y - 76)); add("vasya", "clerk", (a, b) => elbow(a.x - 12, low("vasya"), b.x, b.y - 46, b.y - 76));
  for (const id of ["horoh", "esper", "ploh"]) add("arkady", id, (a, b) => elbow(a.x, low("arkady"), b.x, b.y - 46, b.y - 66));
  const drawn = new Set(lines.map(l => l.key)), arc = (a, b, t) => { const A = by.get(a), B = by.get(b), dx = B.x - A.x, dy = B.y - A.y, k = Math.abs(dy) < 20 ? .24 : .14, s = Math.abs(dy) < 20 ? Math.sign(dx) : dx * dy > 0 ? 1 : -1; return `<path class="bond ${t} hot extra" d="M${A.x} ${A.y}Q${(A.x + B.x) / 2 + dy * k * s} ${(A.y + B.y) / 2 - dx * k * s} ${B.x} ${B.y}"/>`; };
  const mates = id => nodes.filter(n => n.id !== id && tie(id, n.id)).map(n => n.id), xs = nodes.map(n => n.x), ys = nodes.map(n => n.y), top = Math.min(...ys) - 50, end = Math.max(...nodes.map(n => low(n.id))) + 4, x0 = Math.min(...xs) - 66;
  const badge = ([x, y, full], k) => `<g class="badge ${full ? "love" : "crush"}" data-edge="${k}" transform="translate(${x} ${y})"><circle r="14"/>${mark(full)}</g>`, used = new Set(lines.map(l => l.c));
  return { by, near: id => new Set([id, ...mates(id)]), edges: id => new Set(lines.filter(l => l.key.split(",").includes(id)).map(l => l.key)), extra: id => mates(id).filter(m => !drawn.has(key(id, m))).map(m => arc(id, m, tie(id, m).type)).join(""),
    tag: (id, hub) => { const w = told(id, hub), [a, b] = text(id, w); return `<text class="sign" y="50">${a.map(t => `<tspan class="nm" x="0" dy="20">${esc(t)}</tspan>`).join("")}${b.map(t => `<tspan x="0" dy="20" style="fill:var(--${w.type})">${esc(t)}</tspan>`).join("")}</text>`; },
    legend: `<details class="legend"><summary>${$t("Линии")}</summary><div>${Object.entries(KIND).filter(([k]) => used.has(k)).map(([k, t]) => `<p><svg viewBox="0 0 46 24" aria-hidden="true"><path class="${k === "blood" ? k : "bond " + k}" d="M2 12H44"/>${["love", "crush"].includes(k) ? `<g transform="translate(23 12)"><circle class="under" r="11"/>${mark(k === "love")}</g>` : ""}</svg>${t}</p>`).join("")}</div></details>`,
    bounds: { x: x0, y: top, w: Math.max(...xs) + 66 - x0, h: end - top },
    html: `<clipPath id="disc"><circle r="37"/></clipPath>${[0, 2].map(i => `<rect class="band" x="-4000" width="8000" y="${ROW[i] - (i ? 62 : 1060)}" height="${i ? 1200 : 1206}"/>`).join("")}<g class="wires">${lines.map(l => `<path class="${l.c === "blood" ? l.c : "bond " + l.c}" data-edge="${l.key}" d="${l.d}"/>`).join("")}</g><g class="threads"></g>${nodes.map(n => `<g class="mn" tabindex="0" role="button" data-id="${n.id}" aria-label="${esc(o.name(n.id))}" transform="translate(${n.x} ${n.y})"><circle class="hit" r="50"/><circle r="37" fill="#dfe5ef"/><g clip-path="url(#disc)" color="#17261e"><g transform="translate(-43.5 -48) scale(.435)">${o.face(n.id)}</g></g><circle class="ring" r="46"/>${o.fresh(n.id) ? '<circle class="fresh" cx="-31" cy="-32" r="8"/>' : ""}<g class="hang"></g></g>`).join("")}${lines.filter(l => l.badge).map(l => badge(l.badge, l.key)).join("")}` };
}

/* ---------- Чернильная строка: сколько прочитано ---------- */
const loops = (() => { let d = "M4 30"; for (let i = 0; i < 15; i++) { const x = 4 + i * 22; d += `C${x + 14} 30 ${x + 24} 4 ${x + 15} 4S${x + 8} 30 ${x + 22} 30`; } return d; })();

/* ---------- Что этой книге нужно своего ---------- */
let day = null, pick = null, was = "";
export const TABS = [["now", $t("Сейчас")], ["people", $t("Люди")], ["tree", $t("Древо")], ["past", $t("Дни")], ["chest", $t("Ящик")]];
export const fresh = () => { day = pick = null; };
export function extra({ book, pos }) { // под сценой: стопка бумаг
  const s = book.stack.filter(x => x.at <= pos).at(-1); if (!s?.text) return "";
  return `<section><h2>${$t("Сколько осталось писать")}</h2><div class="pile">${pile(s)}<p>${esc(s.text)}</p></div></section>`;
}
export const views = {
  past({ book, pos, isNew }) {
    if (was !== book.id + pos) { was = book.id + pos; fresh(); }
    const ch = book.chapters.filter(c => c.at <= pos); if (!ch.length) return `<section><p class="empty">${$t("Рассказ ещё не начался. Загляни через страницу.")}</p></section>`;
    const d = day ?? ch.length - 1, c = ch[d], end = book.chapters[d + 1]?.at ?? 2, ev = book.events.filter(e => e.at <= pos && e.at > c.at && e.at <= end), walks = book.walks.filter(w => w.day === d && w.stops.filter(s => s.at <= pos).length > 1), on = Math.min(pick ?? walks.length - 1, walks.length - 1), w = walks[on], done = w?.stops.every(s => s.at <= pos), pct = Math.floor(pos * 100), old = ev.some(e => !isNew(e));
    return `<section class="ink"><svg viewBox="0 0 338 36" role="img" aria-label="${$t("Прочитано {a}% рассказа", { a: pct })}"><path class="dry" d="${loops}" pathLength="100"/><path class="wet" d="${loops}" pathLength="100" stroke-dasharray="${pos * 100} 200"/></svg><p>${$t("Прочитано {a}%", { a: pct })}</p></section>
      <nav class="leaves" aria-label="${$t("Дни рассказа")}">${ch.map((x, i) => { const l = x.part.split(" "), k = Math.max(0, l.findIndex(w => /\d/.test(w))), a = l[k], b = l.filter((_, j) => j !== k); return `<button data-day="${i}" aria-pressed="${i === d}"><b>${esc(a)}</b><span>${esc(b.join(" "))}</span></button>`; }).join("")}</nav>
      <section><h2>${esc(c.name)}</h2>${ev.length ? `<ol class="hours">${ev.map(e => `<li${isNew(e) ? ' class="new"' : ""}>${e.hour ? `<span class="at">${clock(e.hour)}<small>${esc(e.said)}</small></span>` : '<span class="at"></span>'}<p>${isNew(e) && old ? `<b>${$t("Новое.")}</b> ` : ""}${esc(e.text)}</p></li>`).join("")}</ol>` : `<p class="dim" style="margin-top:8px">${$t("Здесь пока ничего важного не случилось.")}</p>`}</section>
      ${w ? `<section><h2>${$t("Кто куда ходил")}</h2><p class="dim" style="margin-top:6px">${$t("Крупные следы Аркадия, мелкие Васины.")}</p><div class="roads">${plan(walks, pos, book.spots, on)}<div class="ways">${walks.map((x, i) => `<button data-walk="${i}" aria-pressed="${i === on}"><b>${esc(x.name)}</b>${i === on ? `<span>${esc(x.stops.filter((s, k, l) => s.at <= pos).map(s => book.spots.find(p => p.id === s.spot).name).join(" → "))}${done ? "<br>" + esc(x.text) : " → …"}</span>` : ""}</button>`).join("")}</div></div>${walks.some(x => x.stops.some(s => s.at <= pos && !SURE.includes(s.spot))) ? `<p class="dim">${$t("Знак вопроса: где именно это место, в книге не сказано.")}</p>` : ""}</section>` : ""}`;
  },
  chest({ book, pos, got, isNew }) {
    const l = book.finds.filter(f => f.at <= pos).toReversed(), shut = l.filter(f => !got.has(f.pic)).length, g = book.glossary.filter(x => x.at <= pos).toReversed(), old = g.some(x => !isNew(x));
    return `<section><h2>${$t("Ящик стола")}</h2><p class="dim" style="margin-top:6px">${$t("Сюда ложатся вещи из рассказа. Новая приходит под сургучом, сломай печать.")}</p>${shut > 1 ? `<button class="go" id="openall" style="margin-top:12px">${$t("Распечатать все")}</button>` : ""}
      ${l.length ? `<div class="finds">${l.map(f => got.has(f.pic) ? `<div class="find">${find(f.pic, esc(f.name))}<b>${esc(f.name)}</b><span>${esc(f.text)}</span></div>` : `<button class="find shut" data-find="${f.pic}">${SEALED}<b>${$t("Под печатью")}</b><span>${$t("Нажми, чтобы открыть")}</span></button>`).join("")}</div>` : `<p class="empty">${$t("Ящик пока пуст.")}</p>`}</section>
      <section><h2>${$t("Словарик")}</h2>${g.length ? `<dl>${g.map(x => `<div><dt>${esc(x.term)}</dt><dd>${isNew(x) && old ? `<span class="tag">${$t("Новое.")}</span> ` : ""}${esc(x.text)}</dd></div>`).join("")}</dl>` : `<p class="empty">${$t("Пока ни одного непонятного слова.")}</p>`}</section>`;
  },
};
export const news = n => `<button class="news" data-go="chest">${SEALED}<span><b>${n}</b>${$t("Распечатать")}</span></button>`;
export function click(e) { // true: касание наше, экран надо перерисовать
  const d = e.target.closest("[data-day]"), w = e.target.closest("[data-walk]"); if (d) { day = +d.dataset.day; pick = null; return true; } if (w) { pick = +w.dataset.walk; return true; }
  return false;
}
/* ---------- Снег на улице, клякса под пальцем ---------- */
export function air(box) { if (/street|neva|dusk/.test(box.dataset.air)) box.innerHTML = many(30, () => { const r = Math.random; return `<i class="flake" style="left:${r() * 100}%;--z:${(2 + r() * 5).toFixed(1)}px;--x:${(r() * 60 - 30).toFixed(0)}px;animation-duration:${(6 + r() * 7).toFixed(1)}s;animation-delay:${(-r() * 13).toFixed(1)}s"></i>`; }); }
export function blot(stage, e) {
  const r = stage.getBoundingClientRect(), s = document.createElement("i"), n = 9 + Math.floor(Math.random() * 4), pts = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, k = 15 + Math.random() * 9; return [30 + Math.cos(a) * k, 30 + Math.sin(a) * k]; }), mid = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  s.className = "blot"; s.style.cssText = `left:${e.clientX - r.left}px;top:${e.clientY - r.top}px`;
  s.innerHTML = `<svg viewBox="0 0 60 60">${P("M" + mid(pts[n - 1], pts[0]) + pts.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, pts[(i + 1) % n])}`).join(""), I[1]) + many(4, () => C(6 + Math.random() * 48, 4 + Math.random() * 52, 1 + Math.random() * 2, I[1]))}</svg>`;
  (stage.querySelector(".air") || stage).append(s); setTimeout(() => s.remove(), 2600);
}
