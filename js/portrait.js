// Рисует портрет по короткому описанию. Общий для всех книг: внешность героев лежит в books/<книга>/looks.json.
// Свет падает слева, поэтому правая половина лица и одежды темнее.
const INK = "#2b1a1a";
let uid = 0;
const shade = (hex, k) => { // k<0 темнее, k>0 светлее
  if (hex.length === 4) hex = "#" + [...hex.slice(1)].map(c => c + c).join("");
  const n = parseInt(hex.slice(1), 16), to = k < 0 ? 0 : 255, a = Math.abs(k);
  return "#" + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (to - v) * a).toString(16).padStart(2, "0")).join("");
};
const P = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
const L = (d, w = 2.4, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const C = (x, y, r, f, e = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;

// w: полуширина лица, h: полувысота
const hairBack = {
  long: (w, h, c) => P(`M${100 - w - 8} 92C${100 - w - 16} ${60 - h / 4} ${100 + w + 16} ${60 - h / 4} ${100 + w + 8} 92L${100 + w + 10} 150Q100 166 ${100 - w - 10} 150Z`, c),
  bun: (w, h, c) => C(100, 98 - h - 13, 17, c) + P(`M${100 - w - 5} 104C${100 - w - 10} ${88 - h} ${100 + w + 10} ${88 - h} ${100 + w + 5} 104L${100 + w - 4} 122H${100 - w + 4}Z`, c),
  curls: (w, h, c) => [[-1, 100], [-1, 118], [-1, 134], [1, 100], [1, 118], [1, 134]].map(([s, y]) => C(100 + s * (w + 5), y, 11, c)).join("") + C(100, 100 - h, 24, c),
};
const hairFront = {
  none: () => "",
  part: (w, h, c) => P(`M${100 - w - 3} 98C${100 - w - 6} ${92 - h} ${100 - 14} ${88 - h} ${100 - 6} ${90 - h}C${100 + w} ${84 - h} ${100 + w + 8} ${100 - h / 2} ${100 + w + 3} 98C${100 + w - 4} ${100 - h / 2} ${100 + 14} ${108 - h} ${100 - 8} ${106 - h}C${100 - w + 10} ${110 - h} ${100 - w + 2} 84 ${100 - w - 3} 98Z`, c),
  smooth: (w, h, c) => P(`M100 ${92 - h}C${100 - w - 10} ${90 - h} ${100 - w - 8} 100 ${100 - w - 2} 112C${100 - w} 90 ${100 - 22} ${114 - h} 100 ${104 - h}C${100 + 22} ${114 - h} ${100 + w} 90 ${100 + w + 2} 112C${100 + w + 8} 100 ${100 + w + 10} ${90 - h} 100 ${92 - h}Z`, c),
  curly: (w, h, c) => [-1, -.62, -.2, .22, .64, 1].map((k, i) => C(100 + k * w, 103 - h + Math.abs(k) ** 2 * 17 - (i % 2) * 3, 13, c)).join(""),
  bald: (w, h, c) => [-1, 1].map(s => P(`M${100 + s * (w + 1)} 116C${100 + s * (w + 13)} 108 ${100 + s * (w + 10)} 82 ${100 + s * (w - 3)} 80C${100 + s * (w - 1)} 92 ${100 + s * w} 102 ${100 + s * (w + 1)} 116Z`, c)).join(""),
  comb: (w, h, c) => hairFront.bald(w, h, c) + L(`M${100 - w + 4} 84C${100 - 20} ${98 - h} ${100 + 16} ${96 - h} ${100 + w - 6} ${106 - h}`, 5, c) + L(`M${100 - w + 6} 78C${100 - 16} ${93 - h} ${100 + 10} ${91 - h} ${100 + w - 12} ${100 - h}`, 4, c),
  crop: (w, h, c) => P(`M${100 - w - 2} 96C${100 - w - 6} ${90 - h} ${100 + w + 6} ${90 - h} ${100 + w + 2} 96L${100 + w - 5} 84Q${100} ${108 - h} ${100 - w + 5} 84Z`, c),
  messy: (w, h, c) => P(`M${100 - w - 5} 104L${100 - w - 12} 84L${100 - w - 3} 82L${100 - w - 4} ${98 - h}L${100 - 22} ${98 - h}L${100 - 14} ${84 - h}L${100 + 2} ${94 - h}L${100 + 20} ${83 - h}L${100 + 22} ${97 - h}L${100 + w + 6} ${100 - h}L${100 + w + 2} 82L${100 + w + 11} 88L${100 + w + 4} 104L${100 + w - 6} 80L${100 + 18} ${116 - h}L${100 + 4} ${108 - h}L${100 - 12} ${118 - h}L${100 - w + 8} 82Z`, c),
  curl2: (w, h, c) => hairFront.part(w, h, c) + [92, 106, 119].map(y => C(100 - w - 4, y, 8, c) + C(100 + w + 4, y, 8, c)).join(""),
  afro: (w, h, c) => P(`M${100 - w - 8} 106C${100 - w - 30} ${60 - h / 2} ${100 - 24} ${66 - h} 100 ${68 - h}C${100 + 24} ${66 - h} ${100 + w + 30} ${60 - h / 2} ${100 + w + 8} 106C${100 + w} 84 ${100 + 24} ${112 - h} 100 ${110 - h}C${100 - 24} ${112 - h} ${100 - w} 84 ${100 - w - 8} 106Z`, c),
  tuft: (w, h, c) => hairFront.part(w, h, c) + P(`M${100 - 26} ${96 - h}Q${100 - 22} ${66 - h} ${100 + 4} ${70 - h}Q${100 - 6} ${76 - h} ${100 + 2} ${80 - h}Q${100 + 20} ${72 - h} ${100 + 26} ${84 - h}Q${100 + 12} ${84 - h} ${100 + 14} ${98 - h}Z`, c),
  bob: (w, h, c) => P(`M${100 - w - 6} 122C${100 - w - 14} ${84 - h} ${100 + w + 14} ${84 - h} ${100 + w + 6} 122L${100 + w - 5} 116L${100 + w - 6} 82H${100 - w + 6}L${100 - w + 5} 116Z`, c),
};
const eyes = {
  open: (x, y, c, s) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="5.6" fill="#fff"/>` + C(x + .6, y, 3.9, c) + C(x + .6, y, 1.9, INK) + C(x - .8, y - 1.6, 1.1, "#fff") + L(`M${x - 8} ${y - 1}Q${x} ${y - 9} ${x + 8} ${y - 1}`, 2.6),
  lash: (x, y, c, s) => eyes.open(x, y, c) + L(`M${x + s * 7} ${y - 2}l${s * 5} -4M${x + s * 4} ${y - 5}l${s * 3.5} -5`, 1.8),
  bulge: (x, y, c) => C(x, y, 9, "#fff", `stroke="${INK}" stroke-width="2"`) + C(x, y + .5, 4, c) + C(x, y + .5, 1.9, INK),
  narrow: (x, y, c, s) => `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="2.9" fill="#fff"/>` + C(x, y, 2.8, c) + L(`M${x - 8} ${y - 2 - s * 1.4}L${x + 8} ${y - 2 + s * 1.4}`, 2.8) + L(`M${x - 6} ${y + 3.6}Q${x} ${y + 6} ${x + 6} ${y + 3.6}`, 1.3),
  tired: (x, y, c) => eyes.open(x, y, c) + P(`M${x - 8} ${y - 1}Q${x} ${y - 10} ${x + 8} ${y - 1}Q${x} ${y - 4} ${x - 8} ${y - 1}Z`, INK, 'opacity=".35"') + L(`M${x - 6} ${y + 8}Q${x} ${y + 11} ${x + 6} ${y + 8}`, 1.5),
  happy: (x, y) => L(`M${x - 7} ${y + 2}Q${x} ${y - 7} ${x + 7} ${y + 2}`, 3.2),
  closed: (x, y) => L(`M${x - 7} ${y}Q${x} ${y + 5} ${x + 7} ${y}`, 2.8),
};
const brows = {
  flat: (x, s) => `M${x - 8} 84Q${x} 80 ${x + 8} 84`, angry: (x, s) => `M${x - s * 9} 87L${x + s * 8} 80`, sad: (x, s) => `M${x - s * 9} 79Q${x} 78 ${x + s * 9} 85`,
  high: (x) => `M${x - 8} 79Q${x} 71 ${x + 8} 79`, none: () => "",
};
const noses = {
  small: n => L("M102 100Q108 112 99 113", 2.2, n), long: n => P("M99 90Q113 112 107 118Q101 121 95 117Q101 108 99 90Z", n, 'opacity=".55"') + L("M103 92Q112 111 107 117Q101 121 95 117", 2.3),
  hook: n => P("M99 88Q118 98 110 119Q104 116 97 118Q103 106 99 88Z", n, 'opacity=".6"') + L("M102 88Q118 99 110 119Q104 115 97 118", 2.3),
  round: n => C(101, 109, 8, n, 'opacity=".55"') + L("M94 112Q101 121 108 112", 2.3), red: () => C(101, 109, 9, "#d8453a", 'opacity=".75"') + L("M94 113Q101 121 109 112", 2.3),
  thin: n => P("M100 88L108 116L96 116Z", "#fff", 'opacity=".55"') + L("M103 90L109 114Q102 119 96 116", 2),
};
const mouths = {
  smile: y => L(`M89 ${y}Q100 ${y + 9} 111 ${y}`, 2.7), grin: y => P(`M86 ${y - 1}Q100 ${y + 17} 114 ${y - 1}Z`, "#7c1f2b") + P(`M89 ${y}H111L109 ${y + 3.6}H91Z`, "#fff"), flat: y => L(`M91 ${y + 2}H109`, 2.7),
  frown: y => L(`M89 ${y + 5}Q100 ${y - 3} 111 ${y + 5}`, 2.7), smirk: y => L(`M89 ${y + 3}Q102 ${y + 6} 112 ${y - 3}`, 2.7), thin: y => L(`M86 ${y + 3}Q100 ${y} 114 ${y + 3}`, 2),
  lips: y => P(`M90 ${y + 1}Q95 ${y - 4} 100 ${y - 1}Q105 ${y - 4} 110 ${y + 1}Q100 ${y + 9} 90 ${y + 1}Z`, "#c23b52"), small: y => P(`M93 ${y + 1}Q100 ${y - 4} 107 ${y + 1}Q100 ${y + 6} 93 ${y + 1}Z`, "#c9596a"),
  o: y => `<ellipse cx="100" cy="${y + 3}" rx="6" ry="7" fill="#7c1f2b"/>`, gap: y => P(`M84 ${y - 1}Q100 ${y + 17} 116 ${y - 1}Z`, "#7c1f2b") + P(`M90 ${y}h5v5h-5zM103 ${y}h4v4h-4z`, "#e9dfa9"),
};
const beards = {
  mustache: (w, h, c) => P("M100 117C90 112 76 118 70 131C82 130 92 128 100 122C108 128 118 130 130 131C124 118 110 112 100 117Z", c),
  thinstache: (w, h, c) => L("M98 119Q86 118 76 125M102 119Q114 118 124 125", 2.6, c),
  waxed: (w, h, c) => P("M100 118C90 114 80 119 72 124Q64 127 60 117Q59 131 72 132C84 132 94 129 100 124C106 129 116 132 128 132Q141 131 140 117Q136 127 128 124C120 119 110 114 100 118Z", c),
  goatee: (w, h, c) => beards.thinstache(w, h, c) + P(`M91 139L96 ${106 + h}L100 141L104 ${108 + h}L110 139Q100 135 91 139Z`, c),
  whiskers: (w, h, c) => [-1, 1].map(s => P(`M${100 + s * (w + 2)} 90L${100 + s * (w - 7)} 100L${100 + s * (w - 12)} 126L${100 + s * (w - 2)} 142Q${100 + s * (w + 15)} 122 ${100 + s * (w + 2)} 90Z`, c)).join(""),
  full: (w, h, c) => P(`M${100 - w - 1} 100C${100 - w + 6} 116 86 114 100 117C114 114 ${100 + w - 6} 116 ${100 + w + 1} 100C${100 + w + 6} 150 122 178 100 184C78 178 ${100 - w - 6} 150 ${100 - w - 1} 100Z`, c),
  stubble: (w, h, c) => P(`M${100 - w + 1} 112C${100 - w + 14} 122 ${100 + w - 14} 122 ${100 + w - 1} 112Q${100 + w - 8} ${102 + h} 100 ${101 + h}Q${100 - w + 8} ${102 + h} ${100 - w + 1} 112Z`, c, 'opacity=".3"'),
};
const torso = b => { const f = b || 0; return `M${20 - f} 244C${20 - f} ${196 - f / 3} ${52 - f} 178 82 170Q100 184 118 170C${148 + f} 178 ${180 + f} ${196 - f / 3} ${180 + f} 244Z`; };
const lapels = (c, v) => P("M82 168L100 206L118 168L126 173L114 244H86L74 173Z", v) + P("M82 168L70 176L64 200L88 244H94Z", shade(c, .14)) + P("M118 168L130 176L136 200L112 244H106Z", shade(c, -.16));
const cloth = {
  coat: (c, a, v) => lapels(c, v || "#f2ead8") + P("M88 172L100 184L88 192ZM112 172L100 184L112 192Z", a) + C(100, 184, 4, shade(a, -.2)),
  uniform: (c, a) => P("M80 164Q100 180 120 164L122 178Q100 194 78 178Z", a) + [0, 1, 2].map(i => L(`M74 ${200 + i * 15}Q100 ${208 + i * 15} 126 ${200 + i * 15}`, 4, a)).join("") + C(100, 205, 3, "#fff") + C(100, 220, 3, "#fff"),
  dress: (c, a) => P("M70 174Q100 214 130 174L136 182Q100 230 64 182Z", a) + P("M78 172Q100 200 122 172L118 166H82Z", "#f3c9ae"),
  highdress: (c, a) => P("M82 160Q100 172 118 160L121 176Q100 188 79 176Z", a) + L("M100 184V244", 2, shade(c, -.3)) + [196, 212, 228].map(y => C(100, y, 2.6, a)).join(""),
  ruffle: (c, a) => [0, 1].map(i => P(`M${62 - i * 14} ${180 + i * 15}` + Array.from({ length: 7 + i }, (_, k) => `q6 13 12 0`).join("") + `L122 168H78Z`, i ? shade(a, -.12) : a)).reverse().join("") + P("M81 170Q100 190 119 170L117 164H83Z", "#f3c9ae"),
  shirt: (c, a) => P("M80 164Q100 176 120 164L121 176Q100 188 79 176Z", a) + P("M102 180H114V226H102Z", a),
  smock: (c, a) => P("M80 164Q100 176 120 164L121 174Q100 186 79 174Z", shade(c, -.2)) + L("M108 180V214", 3, a),
  robe: (c, a) => P("M82 168L100 214L118 168Z", "#fff") + P("M76 170C70 196 80 224 92 244H108C120 224 130 196 124 170L117 166L100 212L83 166Z", a) + P("M84 163L98 178L82 186L74 172ZM116 163L102 178L118 186L126 172Z", "#fff"),
  rags: (c, a) => lapels(c, "#cfc4ac") + P("M44 200h20v18h-20z", a, 'transform="rotate(-8 54 209)"') + L("M46 202l16 14M136 206l10 5l-3 8", 1.8) + P("M84 168Q100 182 116 168L112 182H88Z", a),
  vest: (c, a) => lapels(c, a) + [200, 214, 228].map(y => C(100, y, 2.6, "#fff")).join("") + P("M84 166Q100 178 116 166L113 178H87Z", INK),
};
const extra = {
  glasses: () => [84, 117].map(x => C(x, 97, 11, "#fff", `fill-opacity=".25" stroke="${INK}" stroke-width="2.4"`)).join("") + L("M95 96Q100 92 106 96", 2.4),
  lorgnette: (c) => L("M150 234L136 112", 4, "#d8a628") + C(128, 100, 12, "#dff1f5", 'fill-opacity=".45" stroke="#d8a628" stroke-width="4"'),
  wart: () => C(111, 143, 4.4, "#a4594c") + C(110, 142, 1.4, "#e3a79a"),
  pock: () => [[72, 112], [78, 122], [68, 121], [124, 113], [130, 121], [121, 125], [90, 74], [112, 72]].map(([x, y]) => C(x, y, 1.7, "#a55f4b", 'opacity=".6"')).join(""),
  blush: (c) => C(74, 113, 9, c || "#ee7d7d", 'opacity=".5"') + C(126, 113, 9, c || "#ee7d7d", 'opacity=".5"'),
  wrinkles: () => L("M80 70Q100 66 120 70M84 77Q100 74 116 77M72 124Q77 131 80 140M128 124Q123 131 120 140", 1.5, "#8d5b4b"),
  cap: (c, w, h) => P(`M${100 - w - 5} ${112 - h}C${100 - w} ${74 - h} ${100 + w} ${74 - h} ${100 + w + 5} ${112 - h}Z`, c) + P(`M${100 - w - 10} ${112 - h}H${100 + w + 14}Q${100 + w + 6} ${122 - h} 100 ${120 - h}H${100 - w - 10}Z`, shade(c, -.35)),
  bonnet: (c, w, h) => P(`M${100 - w - 7} 128C${100 - w - 20} ${72 - h} ${100 + w + 20} ${72 - h} ${100 + w + 7} 128C${100 + w + 4} ${104 - h / 2} ${100 + 26} ${112 - h} 100 ${112 - h}C${100 - 26} ${112 - h} ${100 - w - 4} ${104 - h / 2} ${100 - w - 7} 128Z`, c) + Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 + i / 8); return C(100 + Math.cos(a) * (w + 2), 112 + Math.sin(a) * (h + 1), 7, "#fff"); }).join(""),
  scarf: (c, w, h) => P(`M${100 - w - 7} 130C${100 - w - 16} ${76 - h} ${100 + w + 16} ${76 - h} ${100 + w + 7} 130L122 160H78Z`, c, 'fill-rule="evenodd"'),
  roses: () => [[70, 60, "#e2476d"], [84, 50, "#fff"], [100, 46, "#e2476d"], [117, 50, "#fff"], [131, 60, "#e2476d"]].map(([x, y, c]) => C(x, y, 9, c, `stroke="${INK}" stroke-width="1.2"`) + C(x, y, 3.6, shade(c, -.22))).join(""),
  bow: (c) => P("M100 178L78 166V192ZM100 178L122 166V192Z", c) + C(100, 178, 5, shade(c, -.25)),
  medal: () => P("M60 196h10v12h-10z", "#cf2a63") + C(65, 214, 7, "#f2c230", `stroke="${INK}" stroke-width="1.4"`),
  star: () => P("M140 194l4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z", "#f2c230", `stroke="${INK}" stroke-width="1.2"`),
  sweat: () => P("M136 72q8 12 0 15q-8-3 0-15z", "#8fd0ea"),
  ringlets: (c, w) => [-1, 1].map(s => [94, 108, 121, 133].map((y, i) => C(100 + s * (w + 5), y, 8 - i * .8, c, `stroke="${shade(c, -.3)}" stroke-width="1.4"`)).join("")).join(""),
  hat: (c, w, h) => `<ellipse cx="100" cy="${110 - h}" rx="${w + 40}" ry="13" fill="${c}"/>` + P(`M${100 - w + 2} ${110 - h}C${100 - w + 2} ${72 - h} ${100 + w - 2} ${72 - h} ${100 + w - 2} ${110 - h}Z`, shade(c, .12)) + P(`M${100 - w + 2} ${110 - h}Q100 ${118 - h} ${100 + w - 2} ${110 - h}V${101 - h}Q100 ${109 - h} ${100 - w + 2} ${101 - h}Z`, "#b3263d"),
  boater: (c, w, h) => `<ellipse cx="100" cy="${106 - h}" rx="${w + 17}" ry="8" fill="#e8c86a"/>` + P(`M${100 - w + 5} ${105 - h}V${82 - h}H${100 + w - 5}V${105 - h}Q100 ${111 - h} ${100 - w + 5} ${105 - h}Z`, "#f7dc8a") + P(`M${100 - w + 5} ${105 - h}V${96 - h}H${100 + w - 5}V${105 - h}Q100 ${111 - h} ${100 - w + 5} ${105 - h}Z`, "#1f6f73"),
  helmet: (c, w, h) => P(`M${100 - w - 3} ${110 - h}C${100 - w} ${70 - h} ${100 + w} ${70 - h} ${100 + w + 3} ${110 - h}Z`, "#f3ead0") + P(`M${100 - w - 15} ${114 - h}Q100 ${96 - h} ${100 + w + 15} ${114 - h}Q100 ${108 - h} ${100 - w - 15} ${114 - h}Z`, "#d9c993"),
  crown: (c, w, h) => P(`M${100 - 25} ${98 - h}L${100 - 29} ${76 - h}L${100 - 13} ${87 - h}L100 ${70 - h}L${100 + 13} ${87 - h}L${100 + 29} ${76 - h}L${100 + 25} ${98 - h}Q100 ${92 - h} ${100 - 25} ${98 - h}Z`, "#f2c230", `stroke="${INK}" stroke-width="1.6"`) + C(100, 86 - h, 3.4, "#cf2a63"),
  hoops: (c, w) => [-1, 1].map(s => C(100 + s * (w + 3), 118, 8, "none", 'stroke="#f2c230" stroke-width="3.4"')).join(""),
  ash: (c, w, h) => L(`M100 ${106 - h}V${124 - h}M92 ${113 - h}H108`, 4.4, "#4a4547"),
  halo: () => [[34, 60], [166, 52], [28, 118], [172, 112]].map(([x, y]) => P(`M${x} ${y - 9}l2.6 6.4 6.4 2.6-6.4 2.6-2.6 6.4-2.6-6.4-6.4-2.6 6.4-2.6z`, "#fff", `stroke="${INK}" stroke-width=".9"`)).join(""),
  butterflies: () => [[38, 62, 1, -14], [164, 48, .8, 18], [170, 122, 1.05, 10], [30, 142, .75, -24]].map(([x, y, k, r]) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${P("M0 0C-5 -16 -21 -15 -17 -3C-14 3 -5 2 0 0C-9 4 -13 13 -6 14C-1 14 0 5 0 0C0 5 1 14 6 14C13 13 9 4 0 0C5 2 14 3 17 -3C21 -15 5 -16 0 0Z", "#ffd23f", `stroke="${INK}" stroke-width="1.6"`)}${L("M0 -5V8", 2.4)}</g>`).join(""),
  tattoo: () => L("M52 214q10 -16 20 0t20 0M66 232q8 -10 16 0M150 206l-10 12l10 12M132 196v18M124 205h16", 3, "#2f5f8a") + P("M46 200l5 9 10 1-7 7 2 10-10-5-9 5 2-10-7-7 10-1z", "#b3263d"),
  medallion: () => L("M80 172Q98 214 100 214Q102 214 120 172", 2, "#d8a628") + C(100, 217, 8, "#f2c230", `stroke="${INK}" stroke-width="1.4"`),
  epaulets: () => [-1, 1].map(s => P(`M${100 + s * 44} 182h${s * 32}v12h${s * -32}z`, "#ffd23f") + L(`M${100 + s * 50} 194v9M${100 + s * 57} 194v9M${100 + s * 64} 194v9M${100 + s * 71} 194v9`, 3, "#d9a51f")).join(""),
  bandage: () => P("M76 158Q100 174 124 158V176Q100 190 76 176Z", "#e9e4d2") + C(112, 172, 6, "#b3263d", 'opacity=".8"'),
  blanket: () => P("M20 244C20 200 44 184 66 178L78 244ZM180 244C180 200 156 184 134 178L122 244Z", "#8a6d4a") + L("M34 206L70 222M166 206L130 222", 4, "#c9a05a"),
  accordion: () => `<g transform="rotate(-6 100 222)">${P("M56 204h16v40H56zM128 204h16v40h-16z", "#b3263d")}${P("M72 206h56v36H72z", "#fff2d0")}${L("M80 206v36M90 206v36M100 206v36M110 206v36M120 206v36", 2.4, "#7a4a28")}${[212, 222, 232].map(y => C(64, y, 2.6, "#fff") + C(136, y, 2.6, "#fff")).join("")}</g>`,
  leash: () => L("M84 172Q100 184 116 172M112 176Q140 200 184 188", 5, "#cf2a63"),
  cross: () => L("M100 184V216M90 195H110", 4.6, "#d8a628"),
  tuft: (c, w, h) => L(`M100 ${98 - h}q-10 -14 2 -20q10 4 4 12`, 4, "#2a1c16"),
  crowd: () => "", four: () => "",
  beads: () => Array.from({ length: 9 }, (_, i) => C(76 + i * 6, 180 + Math.sin(i / 8 * Math.PI) * 14, 3.6, "#e8b62e", `stroke="${INK}" stroke-width=".8"`)).join(""),
};
const mini = (x, y, k, skin, hair, coat, ash) => `<g transform="translate(${x} ${y}) scale(${k})">${P("M-62 110C-62 62 -34 52 0 50C34 52 62 62 62 110V240H-62Z", coat)}${P("M-14 30h28v28h-28z", shade(skin, -.16))}<ellipse rx="34" ry="44" fill="${skin}"/>${P("M-36 -4C-40 -58 40 -58 36 -4C30 -26 14 -32 0 -32S-30 -26 -36 -4Z", hair)}${C(-13, -2, 4.4, INK)}${C(13, -2, 4.4, INK)}${L("M-11 20Q0 28 11 20", 4)}${ash ? L("M0 -29v16M-7 -22h14", 4.4, "#4a4547") : ""}</g>`;
export function portrait(o) {
  const id = "p" + (++uid), w = o.w || 37, h = o.h || 48, s = o.skin || "#f3c9ae", hc = o.hair?.[1] || "#4a2f22", d = shade(s, -.16), my = 124 + (o.my || 0), gap = o.gap || 16;
  const face = `M${100 - w} 94C${100 - w} ${98 - h * 1.12} ${100 + w} ${98 - h * 1.12} ${100 + w} 94C${100 + w} ${100 + h * .62} ${100 + w * (o.jaw || .5)} ${102 + h} 100 ${102 + h}C${100 - w * (o.jaw || .5)} ${102 + h} ${100 - w} ${100 + h * .62} ${100 - w} 94Z`;
  const [ct, cc, ca, cv] = o.cloth, body = torso(o.fat), x = o.extra || [], nm = e => e.split(":");
  const put = names => x.map(nm).filter(e => names.includes(e[0])).map(([k, c]) => extra[k](c, w, h)).join("");
  return `<g><clipPath id="${id}f"><path d="${face}"/></clipPath><clipPath id="${id}b"><path d="${body}"/></clipPath>`
    + (x.includes("crowd") ? [[30, 128, .5], [170, 126, .5], [56, 100, .42], [146, 98, .42]].map(([a, b, k], i) => mini(a, b, k, ["#7a4a2c", "#d6a27a", "#c08358", "#8f5a38"][i], "#1b1210", ["#3d9c8f", "#cf2a63", "#4a7ab0", "#d9632b"][i], true)).join("") : "")
    + (x.includes("four") ? [[26, 136, .56], [174, 134, .56], [150, 92, .44]].map(([a, b, k], i) => mini(a, b, k, ["#e3b48c", "#b57a50", "#efcba6"][i], ["#5a3421", "#1b1210", "#8a4a22"][i], ["#ffb03a", "#3d9c8f", "#4a7ab0"][i])).join("") : "")
    + (x.some(e => e.startsWith("scarf")) ? put(["scarf"]) : "") + (o.back ? hairBack[o.back](w, h, shade(hc, -.18)) : "")
    + P(`M84 ${o.neck || 132}V172Q100 188 116 172V${o.neck || 132}Z`, d) + P(body, cc) + `<g clip-path="url(#${id}b)">${P("M116 160H240V250H128Q136 200 116 160Z", INK, 'opacity=".13"')}${cloth[ct](cc, ca, cv)}</g>`
    + [-1, 1].map(k => `<ellipse cx="${100 + k * w}" cy="101" rx="6" ry="9" fill="${k > 0 ? d : s}"/>`).join("")
    + P(face, s) + `<g clip-path="url(#${id}f)">${P(`M112 30C126 80 124 130 104 160H170V30Z`, d, 'opacity=".55"')}${put(["blush", "pock", "wrinkles", "ash"])}${o.beard && o.beard[0] === "stubble" ? beards.stubble(w, h, o.beard[1]) : ""}</g>`
    + [-1, 1].map(k => (eyes[o.eyes?.[0] || "open"])(100 + k * gap, 97, o.eyes?.[1] || "#5b3b22", k) + L(brows[o.brow || "flat"](100 + k * gap, k), o.browW || 3.2, o.browC || shade(hc, -.2))).join("")
    + noses[o.nose || "small"](d) + mouths[o.mouth || "flat"](my) + put(["wart"])
    + (o.beard && o.beard[0] !== "stubble" ? beards[o.beard[0]](w, h, o.beard[1]) + (o.beard[0] === "full" ? mouths[o.mouth || "flat"](my + 2) : "") : "")
    + hairFront[o.hair?.[0] || "none"](w, h, hc) + put(["blanket", "bandage", "tattoo", "medallion", "epaulets", "cross", "accordion", "leash", "hoops", "tuft", "ringlets", "cap", "bonnet", "hat", "boater", "helmet", "crown", "roses", "halo", "butterflies", "glasses", "lorgnette", "bow", "medal", "star", "sweat", "beads"]) + "</g>";
}
// Пока внешность не описана, показываем тень со знаком вопроса или с первой буквой имени
export const shadow = (female, sign = "?") => `<g fill="currentColor" opacity=".42">${female ? '<circle cx="100" cy="44" r="17"/>' : ""}<ellipse cx="100" cy="98" rx="38" ry="48"/><path d="M84 132V168C52 176 20 194 20 244H180C180 194 148 176 116 168V132Z"/></g><text x="100" y="118" text-anchor="middle" style="font:700 56px 'Golos Text',sans-serif;fill:#fff;stroke:none">${sign}</text>`;
export const svg = (inner, label) => `<svg viewBox="0 0 200 240" role="img" aria-label="${label}">${inner}</svg>`;
