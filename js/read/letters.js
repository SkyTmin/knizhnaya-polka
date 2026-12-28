// Угадывает, какими байтами записаны буквы: у старых русских файлов это не написано нигде.
const COMMON = { о: 11, е: 8.5, а: 8, и: 7.4, н: 6.7, т: 6.3, с: 5.5, р: 4.7, в: 4.5, л: 4.4, к: 3.5, м: 3.2, д: 3, п: 2.8, у: 2.6, я: 2, ы: 1.9, ь: 1.7, г: 1.7, з: 1.6, б: 1.6, ч: 1.4, й: 1.2, х: 1, ж: .9, ш: .7, ю: .6, ц: .5, щ: .4, э: .3, ф: .3, і: 1, ї: .5, є: .4 };
const HAN = new Set("的一是不了在人有我他这个们中来上大为和国地到以说时要就出会可也你对生能而子那得于着下自之年过发后作里用道行所然家种事成方多经么去法学如都同现当没动面起看定天分还进好小部其些主样理心她本前开但因只从想实"), KANA = /[ぁ-んァ-ン]/, HANGUL = /[가-힣]/;
function score(s) { // чем больше похоже на живой текст, тем выше
  let n = 0, bad = 0, high = 0, prev = "";
  for (const c of s) {
    const l = c.toLowerCase();
    if (c > "\x7f") high++;
    if (COMMON[l]) { n += c === l ? COMMON[l] : prev && /[а-яё]/.test(prev) ? -9 : 1; }
    else if (HAN.has(c)) n += 9; else if (KANA.test(c) || HANGUL.test(c)) n += 8;
    else if (/[«»„“”’…—–№\u00a0]/.test(c)) n += 1;
    else if (/[à-öø-ÿ¿¡œßğışčřžńłąęőűœ]/i.test(c)) n += /[a-z]/i.test(prev) || prev === " " || prev === "" ? 3 : -4;
    else if (c === "\ufffd" || (c < " " && !/[\t\r\n\f]/.test(c)) || /[\u0080-\u009f]/.test(c)) bad++;
    else if (c > "\x7f") n -= 3;
    prev = c;
  }
  return high ? (n - bad * 40) / high : 0;
}
const ONES = ["windows-1251", "koi8-r", "ibm866", "x-mac-cyrillic", "iso-8859-5", "windows-1252", "windows-1254", "windows-1250"], TWOS = ["gb18030", "big5", "shift_jis", "euc-kr"];
export function guess(bytes, told) { // told: что написано в самом файле, если написано
  const b = bytes.subarray(0, 200000);
  if (b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) return "utf-8";
  if (b[0] === 0xff && b[1] === 0xfe) return "utf-16le"; if (b[0] === 0xfe && b[1] === 0xff) return "utf-16be";
  let even = 0, odd = 0; const n = Math.min(b.length, 4000); for (let i = 0; i < n; i++) if (!b[i] || (b[i] === 4 && i % 2)) i % 2 ? odd++ : even++;
  if (odd > n * .2) return "utf-16le"; if (even > n * .2) return "utf-16be";
  try { new TextDecoder("utf-8", { fatal: true }).decode(b, { stream: true }); return "utf-8"; } catch { /* значит, старая запись */ }
  const list = [...ONES, ...TWOS]; if (told) try { const w = new TextDecoder(told).encoding; if (w !== "utf-8" && !list.includes(w)) list.push(w); } catch { /* такой записи не бывает */ }
  let best = "windows-1251", top = -1e9;
  for (const e of list) { let s; try { s = new TextDecoder(e, { fatal: TWOS.includes(e) }).decode(b.subarray(0, 60000), { stream: true }); } catch { continue; } const v = score(s) + (told && new TextDecoder(told).encoding === e ? .8 : 0); if (v > top) { top = v; best = e; } }
  return best;
}
export const toText = (bytes, told) => { let e; try { told && new TextDecoder(told); } catch { told = null; } e = guess(bytes, told); return new TextDecoder(e).decode(bytes); };
