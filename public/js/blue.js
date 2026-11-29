// The homepage as a two-colour print, after carbonsoft.sh's Blue design.
// The top bar is blue while it sits over the sky and cream once the page has moved on; a band turns blue while it
// crosses the middle of the screen; and the hero's ground carries a painting printed in dots (stipple.js), the
// portrait first and then a few scenes in turn.
import { createStipple } from "./stipple.js";

const BLUE = "#1b46c6";
const CREAM = "#f3e9d2";

// The bar: sky-coloured over the hero
const bar = document.querySelector(".bar");
const hero = document.getElementById("top");
if (bar) {
  const check = () => {
    const over = hero && hero.getBoundingClientRect().bottom > 56;
    bar.toggleAttribute("data-sky", !!over);
  };
  check();
  addEventListener("scroll", check, { passive: true });
  addEventListener("resize", check);
}

// The mixed portraits: the nearer the pointer, the larger the lens the photo shows through. It is full size over
// the portrait itself and closes to nothing about 14 portrait-widths away.
const mixes = [...document.querySelectorAll(".mix")];
if (mixes.length && matchMedia("(hover: hover)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  let frame = 0, px = -1e4, py = -1e4;
  const draw = () => {
    frame = 0;
    for (const el of mixes) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const d = Math.hypot(px - cx, py - cy) / r.width;
      const near = Math.max(0, Math.min(1, 1 - (d - 0.5) / 14));
      el.style.setProperty("--lens", `${(near * near * 150).toFixed(1)}%`);
      // The lens leans towards the pointer, but never leaves the face
      const lx = Math.max(-0.3, Math.min(0.3, (px - cx) / (r.width * 6)));
      const ly = Math.max(-0.3, Math.min(0.3, (py - cy) / (r.height * 6)));
      el.style.setProperty("--mx", `${(50 + lx * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(42 + ly * 100).toFixed(1)}%`);
    }
  };
  addEventListener("pointermove", (e) => {
    px = e.clientX;
    py = e.clientY;
    if (!frame) frame = requestAnimationFrame(draw);
  }, { passive: true });
  document.addEventListener("pointerleave", () => {
    px = py = -1e4;
    if (!frame) frame = requestAnimationFrame(draw);
  });
  addEventListener("scroll", () => { if (!frame) frame = requestAnimationFrame(draw); }, { passive: true });
}

// Slogans: every few seconds the next one flows up into place; hovering holds it; the marks below jump to one.
const slogans = [...document.querySelectorAll(".slogan")];
const marks = [...document.querySelectorAll(".slogan-marks button")];
if (slogans.length > 1) {
  const HOLD = 4200;
  let at = 0, timer = 0, paused = false;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const show = (next) => {
    if (next === at) return;
    slogans.forEach((s, i) => s.dataset.state = i === next ? "in" : i === at ? "out" : "idle");
    marks.forEach((m, i) => m.setAttribute("aria-current", i === next ? "true" : "false"));
    slogans[0].parentElement.setAttribute("aria-label", slogans[next].textContent.replace(/\s+/g, " ").trim());
    at = next;
    // Restart the fill on the current mark
    const fill = marks[at]?.firstElementChild;
    if (fill) { fill.style.animation = "none"; void fill.offsetWidth; fill.style.animation = ""; }
    schedule();
  };
  const schedule = () => {
    clearTimeout(timer);
    if (still) return;
    // A little longer for longer lines, so each can be read
    const words = slogans[at].querySelectorAll(".word").length;
    const hold = HOLD + words * 120;
    marks[at]?.style.setProperty("--hold", `${hold}ms`);
    timer = setTimeout(() => {
      if (paused || document.visibilityState !== "visible") return schedule();
      show((at + 1) % slogans.length);
    }, hold);
  };
  marks.forEach((m, i) => m.addEventListener("click", () => show(i)));
  const h1 = slogans[0].parentElement;
  for (const el of [h1, marks[0]?.parentElement]) {
    el?.addEventListener("pointerenter", () => (paused = true));
    el?.addEventListener("pointerleave", () => (paused = false));
  }
  schedule();
}

// Bands: whichever one a line across the middle of the screen crosses is lit
const bands = document.querySelectorAll(".band");
if (bands.length && "IntersectionObserver" in window) {
  const watch = new IntersectionObserver(
    (entries) => {
      for (const e of entries) e.target.toggleAttribute("data-on", e.isIntersecting);
    },
    { rootMargin: "-50% 0px -50% 0px" },
  );
  bands.forEach((b) => watch.observe(b));
}

// The stipple, in the hero's ground. Blue dots on cream; in dark mode the ground is night, so they print in cream.
// Changing the theme draws it again in the new inks, on the picture it was showing.
const canvas = document.querySelector(".stipple");
const ground = document.querySelector(".ground");
if (hero && canvas && ground) {
  const pictures = (hero.dataset.pictures || "").split(" ").filter(Boolean);
  const inks = () => (document.documentElement.dataset.theme === "dark" ? { ink: CREAM, light: CREAM } : { ink: BLUE, light: CREAM });
  let stipple = null;
  let at = 0;
  const start = () => {
    try {
      stipple?.destroy();
      stipple = createStipple(canvas, ground, hero, inks());
      if (pictures.length) stipple.show(pictures[at]);
    } catch (e) {
      canvas.dataset.nogl = "";
    }
  };
  start();
  new MutationObserver(start).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (pictures.length > 1 && !still) {
    setInterval(() => {
      if (!stipple || document.visibilityState !== "visible" || hero.getBoundingClientRect().bottom < 0) return;
      at = (at + 1) % pictures.length;
      stipple.show(pictures[at]);
    }, 9000);
  }
}
