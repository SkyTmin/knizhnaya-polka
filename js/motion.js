// Движение: раскрывается обложка, крутится номер страницы, едут вкладки, карточку можно смахнуть вниз.
// Анимация только украшает: экран под ней уже готов, касания она не держит. Просили меньше движения, значит её нет.
const calm = matchMedia("(prefers-reduced-motion:reduce)");
const make = (cls, html = "") => { const e = document.createElement("div"); e.className = cls; e.innerHTML = html; e.setAttribute("aria-hidden", "true"); return e; };

/* ---------- Обложка ---------- */
let opened = Promise.resolve();
export const settled = () => opened; // когда книга раскрылась: раньше поверх неё ничего не показываем
export function openBook(vol) {
  if (calm.matches || document.querySelector(".opening")) return;
  const r = vol.getBoundingClientRect(), box = make("opening", '<div class="tome"><div class="leaf"></div><div class="lid"><div class="inner"></div></div></div>');
  const tome = box.querySelector(".tome"), lid = tome.lastChild, front = make(vol.className, vol.innerHTML);
  front.style.setProperty("--spine", vol.style.getPropertyValue("--spine")); lid.style.setProperty("--spine", vol.style.getPropertyValue("--spine")); lid.prepend(front);
  tome.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  const shelf = vol.closest("main"), back = shelf.cloneNode(true); back.removeAttribute("id"); back.className = "behind"; back.inert = true; // полка стоит на месте, пока книга не раскрылась
  back.style.cssText = `top:${shelf.getBoundingClientRect().top}px;height:${shelf.offsetHeight}px`; back.querySelectorAll(".vol")[[...shelf.querySelectorAll(".vol")].indexOf(vol)].style.visibility = "hidden";
  box.prepend(back); document.body.append(box);
  const k = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.04, x = innerWidth / 2 - (r.left + r.width / 2), y = innerHeight / 2 - (r.top + r.height / 2);
  lid.animate([{ transform: "rotateY(0)" }, { transform: "rotateY(-170deg)" }], { duration: 560, easing: "cubic-bezier(.45,0,.3,1)", fill: "forwards" });
  tome.animate([{ transform: "none" }, { transform: `translate(${x}px,${y}px) scale(${k})` }], { duration: 480, delay: 110, easing: "cubic-bezier(.6,0,.25,1)", fill: "both" });
  opened = box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: 540, easing: "ease-out", fill: "both" }).finished.catch(() => {}).then(() => box.remove());
}

/* ---------- Номер страницы: вперёд цифры едут вверх, назад вниз, стоят те, что не поменялись ---------- */
export function roll(input, from, to) {
  const reel = input.parentElement; still(input);
  if (calm.matches || from === to || !reel.classList.contains("reel")) return;
  const a = String(from), b = String(to), same = i => a.length === b.length && a[i] === b[i], up = to > from ? 1 : -1;
  const row = (s, cls) => make(cls, [...s].map((c, i) => `<span${same(i) ? ' class="same"' : ""}>${c}</span>`).join(""));
  const old = row(a, "digits was"), now = row(b, "digits"), o = { duration: 260, easing: "cubic-bezier(.3,.9,.4,1)", fill: "both" };
  reel.classList.add("rolling"); reel.append(old, now);
  for (const d of old.querySelectorAll(":not(.same)")) d.animate([{ transform: "none", opacity: 1 }, { transform: `translateY(${-90 * up}%)`, opacity: 0 }], o);
  const run = [...now.querySelectorAll(":not(.same)")].map(d => d.animate([{ transform: `translateY(${90 * up}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], o).finished);
  Promise.all(run).then(() => { if (now.isConnected) still(input); }, () => {});
}
export function still(input) { const reel = input.parentElement; reel.classList.remove("rolling"); for (const d of reel.querySelectorAll(".digits")) d.remove(); }

/* ---------- Вкладки: черта переезжает, содержимое приходит с той же стороны ---------- */
export const spot = tabs => { const b = tabs.querySelector("[aria-pressed=true]"); return b && b.offsetWidth ? { key: b.dataset.tab, x: b.offsetLeft, w: b.offsetWidth } : null; };
export function slide(tabs, view, was, map) {
  const b = tabs.querySelector("[aria-pressed=true]"); if (calm.matches || !was || !b || was.key === b.dataset.tab) return;
  const dx = was.x - b.offsetLeft;
  b.querySelector("i").animate([{ transform: `translateX(${dx}px) scaleX(${was.w / b.offsetWidth})` }, { transform: "none" }], { duration: 280, easing: "cubic-bezier(.3,.9,.3,1)" });
  // двигаем новое содержимое, а не саму рамку: у неё после анимации браузер иногда переставал замечать касания
  for (const e of view.children) e.animate([{ opacity: 0, transform: map ? "none" : `translateX(${dx < 0 ? 26 : -26}px)` }, { opacity: 1, transform: "none" }], { duration: 220, easing: "ease-out" }); // карту не сдвигаем: она меряет себя по экрану
}

/* ---------- Карточка: потянул вниз от самого верха, она идёт за пальцем ---------- */
let shown = 0;
export const fresh = () => performance.now() - shown < 400; // карточка только что вышла: касание, которое её открыло, не должно её же и закрыть
export function pull(card) {
  let p = null; new MutationObserver(() => { if (card.open) shown = performance.now(); }).observe(card, { attributeFilter: ["open"] });
  const put = y => { card.style.transform = y ? `translateY(${y}px)` : ""; card.style.setProperty("--pull", y ? Math.min(1, y / card.offsetHeight).toFixed(3) : 0); };
  const go = (y, to, ms, done) => { put(to); if (calm.matches) return done?.(); card.animate([{ transform: `translateY(${y}px)` }, { transform: `translateY(${to}px)` }], { duration: ms, easing: "cubic-bezier(.3,.8,.3,1)" }).finished.then(done, done); };
  const drop = e => {
    const q = p; p = null; if (!q?.on) return;
    const past = q.way.find(m => e.timeStamp - m[0] < 100), fast = past && (q.y - past[1]) / Math.max(16, e.timeStamp - past[0]) > .4; // скорость за последние мгновения, а не по двум точкам
    if (e.type === "touchend" && !e.touches.length && (q.y > Math.min(140, card.offsetHeight * .3) || (fast && q.y > 24))) {
      card.classList.add("gone"); go(q.y, card.offsetHeight, 190, () => { if (card.open) card.close(); });
    } else go(q.y, 0, 240);
  };
  card.addEventListener("touchstart", e => {
    if (p?.on) return drop(e); // второй палец: отпускаем карточку на место
    p = e.touches.length === 1 && card.scrollTop <= 0 && !card.classList.contains("gone") && innerWidth < 700 && e.target !== card ? { x0: e.touches[0].clientX, y0: e.touches[0].clientY, y: 0, way: [[e.timeStamp, 0]], on: false } : null;
  }, { passive: true });
  card.addEventListener("touchmove", e => {
    if (!p) return; const t = e.touches[0], dx = t.clientX - p.x0, dy = t.clientY - p.y0;
    if (!p.on) {
      if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
      if (dy <= Math.abs(dx) || card.scrollTop > 0 || !e.cancelable) { p = null; return; } // листают вбок или вниз по тексту
      p.on = true; for (const a of card.getAnimations()) a.finish();
    }
    e.preventDefault(); p.y = Math.max(0, dy); p.way.push([e.timeStamp, p.y]); put(p.y);
  }, { passive: false });
  card.addEventListener("touchend", drop); card.addEventListener("touchcancel", drop);
  card.addEventListener("close", () => { p = null; put(0); card.classList.remove("gone"); });
}
