import "./style.css";

const root = document.documentElement, $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const query = new URLSearchParams(location.search);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (t, a, b) => clamp((t - a) / (b - a)), ease = t => t * t * (3 - 2 * t);

/* The simple version is complete without any of the code below. */
for (const box of $$("[data-compare]")) $("input", box).addEventListener("input", e => box.style.setProperty("--cut", e.target.value + "%"));
const mode = $(".mode");
if (root.classList.contains("simple")) {
  mode.textContent = "3D version"; mode.href = "?full";
} else begin();

function giveUp() {
  // No WebGL on this device: show the version made of pictures.
  root.classList.replace("full", "simple"); root.classList.remove("ready"); mode.closest("p").hidden = true;
}

function begin() {
  // Scroll length of each act, in hundredths of the screen height. Time T runs from 0 to 9, one unit per act.
  const ACTS = [170, 290, 290, 290, 290, 290, 290, 150, 200], sum = ACTS.reduce((a, b) => a + b, 0);
  const story = $(".story"), pin = $(".pin"), sheet = $(".sheet"), bar = $(".bar"), canvas = $("canvas"), wipe = $(".wipe"), range = $("input", wipe), tip = $(".tip");
  story.style.setProperty("--len", sum);
  const chapters = $$(".chapter").map((el, i) => ({ el, i: i + 1, h: $("h2", el), tweaks: $$(".tweak", el), link: $(`.partnav a[href="#${el.id}"]`) }));
  const open = $(".open"), again = $(".again"), toned = $$("[data-tone]");
  const WINDOWS = [[0.16, 0.45], [0.45, 0.7], [0.7, 0.97]];
  let vh = 1, stage = null, cut = null, T = 0;

  const measure = () => { vh = pin.offsetHeight; const tall = innerWidth / innerHeight < 0.9; for (const c of chapters) { const h = c.tweaks.map(el => el.offsetHeight); c.drop = tall ? h.map(v => Math.max(...h) - v) : [0, 0, 0]; } };
  const toTime = y => { let left = (y - story.offsetTop) / vh * 100; for (let i = 0; i < ACTS.length; i++) { if (left < ACTS[i]) return i + Math.max(0, left / ACTS[i]); left -= ACTS[i]; } return ACTS.length; };
  const toScroll = t => { let y = 0; for (let i = 0; i < ACTS.length; i++) y += ACTS[i] * clamp(t - i); return story.offsetTop + y / 100 * vh; };
  const go = (t, smooth = true) => scrollTo({ top: toScroll(t), behavior: smooth && Math.abs(t - T) < 2.5 ? "smooth" : "instant" });

  const show = (el, v) => { el.style.opacity = v.toFixed(3); el.classList.toggle("on", v > 0.02); };
  function paint(t) {
    show(open, 1 - ease(ramp(t, 0.12, 0.36)));
    let current = null;
    for (const c of chapters) {
      const p = t - c.i, a = ease(ramp(p, 0.06, 0.16)) * (1 - ease(ramp(p, 0.95, 1.03)));
      show(c.el, a); if (a > 0.02) {
        const near = k => ease(ramp(p, WINDOWS[k][1] - 0.03, WINDOWS[k][1] + 0.03));
        c.h.style.translate = `0 ${(c.drop[0] + (c.drop[1] - c.drop[0]) * near(0) + (c.drop[2] - c.drop[1]) * near(1)).toFixed(1)}px`;
        c.tweaks.forEach((el, k) => {
          const [x, y] = WINDOWS[k], v = (k ? ease(ramp(p, x, x + 0.024)) : 1) * (k < 2 ? 1 - ease(ramp(p, y - 0.024, y)) : 1);
          el.style.setProperty("--y", ((k && p < x + 0.024 ? 1 - v : 0) * 26 - (p > y - 0.024 ? 1 - v : 0) * 26).toFixed(1) + "px");
          show(el, v);
        });
        c.h.style.setProperty("--w", (62 + 63 * ease(ramp(p, 0.3, 0.52))).toFixed(1) + "%");
      }
      if (p >= -0.02 && p < 1) current = c;
    }
    for (const c of chapters) c === current ? c.link.setAttribute("aria-current", "true") : c.link.removeAttribute("aria-current");
    // the big moment: the line crosses the screen and leaves a clean PC behind it
    const auto = 1 - ease(ramp(t, 8.32, 8.74));
    if (t < 8.74) cut = null;
    const part = cut ?? auto, W = innerWidth, x = 24 + part * (W - 48);
    const px = t < 8.2 ? -1 : part >= 0.999 ? W + 9 : part <= 0.001 ? -1 : x;
    show(again, ease(ramp(t, 8.34, 8.5)));
    wipe.hidden = t < 8.3; wipe.style.setProperty("--x", px + "px"); wipe.style.setProperty("--o", px > 0 && px < W ? 1 : 0);
    again.style.setProperty("--x", px + "px"); wipe.style.setProperty("--od", t > 8.72 && px < 60 ? 1 : 0); wipe.style.setProperty("--ob", ramp(px, 90, 160)); wipe.style.setProperty("--oa", ramp(W - px, 90, 160)); bar.classList.toggle("end", t > 8);
    if (cut === null) range.value = Math.round(part * 1000);
    range.style.visibility = t > 8.7 ? "visible" : "hidden";
    stage?.split(t < 8.2 ? null : px);
    const over = sheet.getBoundingClientRect().top < bar.offsetHeight;
    bar.classList.toggle("over", over); bar.classList.toggle("clear", t < 0.3 || t > 8.25);
    for (const el of toned) { const b = el.getBoundingClientRect(); el.classList.toggle("lit", over || (t > 8.2 && px < b.left + b.width / 2)); }
  }
  function update() {
    T = toTime(scrollY); stage?.seek(T); if (!stage) paint(T);
    const seen = sheet.getBoundingClientRect().top > 0 && !document.hidden;
    if (stage) seen ? stage.start() : (stage.stop(), paint(T));
  }
  measure(); update(); document.fonts?.ready.then(() => { measure(); update(); });
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", () => { measure(); update(); if (!stage) paint(T); });
  document.addEventListener("visibilitychange", update);
  range.addEventListener("input", () => { cut = range.value / 1000; stage?.wake(); paint(T); });

  const AIM = [0.34, 0.58, 0.84];
  document.addEventListener("click", e => {
    const a = e.target.closest?.('a[href^="#"]'); if (!a) return;
    const c = chapters.find(c => "#" + c.el.id === a.hash);
    if (a.hash === "#top" || c) { e.preventDefault(); go(c ? c.i + AIM[0] : 0); history.replaceState(null, "", a.hash === "#top" ? location.pathname + location.search : a.hash); }
  });
  // with the keyboard, the page follows the link you are on
  pin.addEventListener("focusin", e => {
    if (!e.target.matches(":focus-visible")) return;
    const el = e.target.closest(".tweak"), c = chapters.find(c => c.el.contains(e.target));
    if (c && el) go(c.i + AIM[c.tweaks.indexOf(el)], false); else if (open.contains(e.target)) go(0, false);
  });
  for (const c of chapters) c.el.querySelectorAll("a").forEach(a => { a.tabIndex = 0; });
  const start = chapters.find(c => "#" + c.el.id === location.hash);
  if (start) requestAnimationFrame(() => go(start.i + AIM[0], false));

  /* 3D comes last: after the page has loaded and the browser has a quiet moment. */
  const low = matchMedia("(pointer: coarse), (max-width: 700px)").matches || (navigator.hardwareConcurrency || 8) <= 4 && !query.has("high");
  async function load() {
    try {
      const { createStage } = await import("./scene/stage.js");
      await document.fonts.load("700 40px Archivo");
      stage = await createStage(canvas, { low });
      window.__stage = stage; window.__paint = paint; // for the scripts that take pictures
      stage.jump(T); stage.onframe = s => { paint(s.T); sound?.follow(s); };
      root.classList.add("ready"); update(); play();
      canvas.addEventListener("webglcontextlost", () => { stage.stop(); giveUp(); }, { once: true });
    } catch (error) { console.warn("3D is off:", error); stage = null; giveUp(); }
  }
  const quiet = window.requestIdleCallback ?? (f => setTimeout(f, 120));
  document.readyState === "complete" ? quiet(load) : addEventListener("load", () => quiet(load), { once: true });

  /* Mouse and touch on the parts */
  function play() {
    let down = null, grabbed = null, moved = 0;
    const info = p => chapters.find(c => c.el.id === p?.chapter);
    const inScene = e => e.target === canvas;
    addEventListener("pointermove", e => {
      stage.point(e.clientX, e.clientY);
      if (grabbed) {
        const dx = e.clientX - down.x; moved += Math.abs(dx - down.dx); const step = (dx - down.dx) * 0.009; down.dx = dx;
        grabbed.spin += step; grabbed.spinV = grabbed.spinV * 0.6 + step * 60 * 0.4; return;
      }
      if (e.pointerType !== "mouse") return;
      const p = inScene(e) ? stage.pick(e.clientX, e.clientY) : null, c = info(p); stage.hover(c ? p : null);
      canvas.style.cursor = c ? (p.show > 0.5 ? "grab" : "pointer") : "";
      tip.hidden = !c || p.show > 0.5; if (!tip.hidden) { tip.textContent = c.h.textContent; tip.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - 110)}px, ${e.clientY + 18}px)`; }
    }, { passive: true });
    canvas.addEventListener("pointerdown", e => {
      stage.wake();
      const p = stage.pick(e.clientX, e.clientY); down = { x: e.clientX, y: e.clientY, dx: 0, p, at: e.timeStamp }; moved = 0;
      if (p?.show > 0.5) { grabbed = p; p.grab = true; canvas.style.cursor = "grabbing"; }
    });
    const drop = e => {
      if (grabbed) { grabbed.grab = false; grabbed = null; canvas.style.cursor = ""; }
      if (down && e.type === "pointerup" && moved < 6 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 9 && e.timeStamp - down.at < 600) { const c = info(down.p); if (c && !(down.p.show > 0.5)) go(c.i + AIM[0]); }
      down = null; stage.hover(null);
    };
    addEventListener("pointerup", drop); addEventListener("pointercancel", drop);
    document.addEventListener("pointerleave", () => { tip.hidden = true; stage.hover(null); });
  }

  /* Sound: made in the browser, off until asked for */
  let sound = null; const button = $(".sound"); button.hidden = false;
  button.addEventListener("click", async () => {
    sound ??= (await import("./sound.js")).createSound();
    const on = sound.toggle(); button.textContent = on ? "Sound on" : "Sound off"; button.setAttribute("aria-pressed", on);
  });
}
