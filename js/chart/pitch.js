// Зачем книге карта: рисунок-пример и приглашение её создать. Люди на рисунке придуманы, к книгам отношения не имеют.
import { portrait, shadow } from "../portrait.js";
import { t } from "../say.js";
const FOLK = [
  { x: 48, y: 52, r: 33, bg: "#f6d58a", o: { hair: ["part", "#3b2a22"], cloth: ["coat", "#2f6f63", "#d9a441"], brow: "flat", mouth: "smile" } },
  { x: 156, y: 112, r: 37, bg: "#f3b7c6", o: { hair: ["smooth", "#a2502c"], back: "bun", cloth: ["dress", "#7b3f8f", "#f0cf7a"], mouth: "smile" } },
  { x: 262, y: 54, r: 33, bg: "#a9d3ea", o: { hair: ["bald", "#c9c1b4"], beard: ["full", "#c9c1b4"], cloth: ["coat", "#4a3b34", "#a33a3a"], mouth: "flat" } },
  { x: 306, y: 142, r: 25, bg: "#cfd8d2", o: null } ];
const TIES = [["kin", "M78 68Q104 78 124 95", 88, 100], ["love", "M190 98Q214 88 233 70", 246, 110], ["friend", "M80 40Q156 4 230 42", 155, 27], ["foe", "M274 86Q286 100 293 120", 0, 0]];
export function sketch() { // портреты в кругах и цветные линии, как на настоящей карте
  const words = [t("брат"), t("влюблён"), t("старые друзья"), ""];
  return `<svg class="sketch" viewBox="0 0 340 172" role="img" aria-label="${t("Пример карты: портреты героев, соединённые линиями")}">${TIES.map(([k, d], i) => `<path class="ln" pathLength="1" style="--k:var(--${k});--i:${i}" d="${d}"/>`).join("")}${FOLK.map(({ x, y, r, bg, o }, i) => `<clipPath id="sk${i}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><circle cx="${x}" cy="${y}" r="${r}" fill="${bg}"/><g clip-path="url(#sk${i})" color="#17261e"><g transform="translate(${x - r * 1.12} ${y - r * 1.12}) scale(${r * 2.24 / 200})">${o ? portrait(o) : shadow(false)}</g></g><circle class="rim" cx="${x}" cy="${y}" r="${r}"/>`).join("")}${TIES.map(([k, , x, y], i) => words[i] && `<text x="${x}" y="${y}" style="--k:var(--${k})">${words[i]}</text>`).join("")}</svg>`;
}
export const pitch = () => `<div class="pitch">${sketch()}<h2>${t("Кто все эти люди?")}</h2><p>${t("Карта книги напомнит. Имена в тексте начнут нажиматься, появится схема, кто кому кто, и короткое «что уже было». Дальше твоей страницы она не покажет ничего.")}</p>
  <button class="go fullw" data-way="file"><span>${t("Создать карту книги")}</span></button>
  <p class="dim">${t("Её составит нейросеть, то есть умная программа вроде DeepSeek или ChatGPT. Ты отнесёшь ей один файл и вернёшь один ответ, приложение подскажет каждый шаг. Платить не нужно, если сам чат бесплатный.")}</p>
  <button class="plainbtn" data-way="key">${t("У меня есть платный ключ к нейросети")}</button></div>`;
export const offer = (attr = "data-mapof") => `<button class="mapoffer" ${attr}><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 14L35 17M13 15L22 36M35 18L24 36"/><circle cx="12" cy="13" r="7"/><circle cx="36" cy="17" r="6"/><circle cx="23" cy="37" r="7"/></svg><span><b>${t("Создать карту книги")}</b><small>${t("Кто есть кто, без спойлеров")}</small></span></button>`;
