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
