// The homepage as a two-colour print, after carbonsoft.sh's Blue design.
// The top bar is blue while it sits over the sky and cream once the page has moved on; a band turns blue while it
// crosses the middle of the screen; and the hero's ground carries a painting printed in dots (stipple.js), the
// portrait first and then a few scenes in turn.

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

// The stipple, in the hero of the 404 page. Blue dots on cream; in dark mode the ground is night, so they print in cream.
// The deck is our own illustrations, printed one after another: the caption under the picture says what it is and
// links to it, and the arrow beside it prints the next. Changing the theme draws it again in the new inks.
const canvas = document.querySelector(".stipple");
const ground = document.querySelector(".ground");
if (hero && canvas && ground) {
  const deck = [...hero.querySelectorAll(".deck li")].map((li) => ({ src: li.dataset.src, href: li.dataset.href, name: li.textContent.trim() }));
  const caption = hero.querySelector(".printing");
  const inks = () => (document.documentElement.dataset.theme === "dark" ? { ink: CREAM, light: CREAM } : { ink: BLUE, light: CREAM });
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const HOLD = 8500;
  let stipple = null, at = 0, timer = 0, held = false;

  const label = () => {
    if (!caption || !deck.length) return;
    const pic = deck[at];
    const link = caption.querySelector(".printing-link");
    link.href = pic.href;
    if (/^https?:/.test(pic.href)) { link.target = "_blank"; link.rel = "noopener"; } else { link.removeAttribute("target"); link.removeAttribute("rel"); }
    caption.querySelector(".printing-n").textContent = `${String(at + 1).padStart(2, "0")} / ${String(deck.length).padStart(2, "0")}`;
    caption.querySelector(".printing-name").textContent = pic.name;
    caption.hidden = false;
    caption.dataset.state = "in";
  };
  const wait = () => {
    clearTimeout(timer);
    if (still || deck.length < 2) return;
    timer = setTimeout(() => {
      if (held || document.visibilityState !== "visible" || hero.getBoundingClientRect().bottom < 0) return wait();
      go((at + 1) % deck.length);
    }, HOLD);
  };
  const go = (next) => {
    at = next;
    stipple?.show([deck[at].src]);
    // The caption changes as the new picture starts to rise
    if (caption) caption.dataset.state = "out";
    setTimeout(label, still ? 0 : 900);
    wait();
  };
  // The engine is fetched only on pages that print (the 404); its versioned address is on the canvas
  let createStipple = null;
  const start = async () => {
    try {
      createStipple ??= (await import(canvas.dataset.module)).createStipple;
      stipple?.destroy();
      stipple = createStipple(canvas, ground, hero, inks());
      if (deck.length) stipple.show([deck[at].src]);
    } catch (e) {
      canvas.dataset.nogl = "";
    }
  };
  start();
  label();
  wait();
  new MutationObserver(start).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  caption?.querySelector(".printing-next")?.addEventListener("click", () => go((at + 1) % deck.length));
  caption?.addEventListener("pointerenter", () => (held = true));
  caption?.addEventListener("pointerleave", () => (held = false));
}
