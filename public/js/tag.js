// The name tag in the homepage's hero: a card on a lanyard that behaves like one.
//
// Everything is a small set of points with weight (Verlet integration). Each strap is a chain of points pinned
// above the hero and free to go slack; both meet at the clip. The card is a rod from the clip to its centre of
// mass, much heavier than the straps, so it hangs, swings and settles the way a real tag does. On top of that the
// card turns about the strap (the twist), a damped spring nudged by sideways jolts at the clip, and it can rest
// showing either side.
//
// It can be picked up and thrown (the grabbed spot follows the pointer with the card's weight, and the card pivots
// about it) and tapped to turn it over. A pointer sweeping past stirs it slightly and a scroll makes it nod. The
// straps do not stretch: pulled past their reach the clip stops, and the card swings from it. Once it has settled
// the loop stops until something touches it again.

const hero = document.querySelector(".hero-tagged");
const tag = hero?.querySelector(".tag");
const canvas = hero?.querySelector(".tag-straps");
if (hero && tag && canvas) start();

function start() {
  const card = tag.querySelector(".tag-card");
  // The straps' canvas is small, so it is drawn on the CPU (willReadFrequently asks for that): a GPU-backed one
  // makes the page wait on the GPU on every change, which on a machine without one is slow
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const GRAVITY = 5200; // px/s², which gives a tag this long the period of a real one
  const TOP_SPEED = 20; // px a step: nothing travels faster than a hand could send it
  const STEP = 1 / 120; // one step of the simulation, in seconds
  const ROUNDS = 12; // times the constraints are settled per step
  const LINKS = 11; // links in each strap
  const CLIP = 22; // from where the straps meet down to the card's top edge, px at the card's own scale
  const WIDE = 19; // a strap's width, px
  const PRINT = "mattjs.me"; // what is printed along the straps
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  let W = 0, H = 0, dpr = 1;
  let anchorX = 0, anchorY = -28, spread = 0, arm = 0, reach = 0;
  let points = [], rods = [], straps = [[], []];
  let A = null, B = null; // the clip, and the card's centre of mass
  let twist = 0, twistV = 0, lean = 0, lastVx = 0, jolt = 0, nod = 0;
  let grab = null; // { t, u, x, y }: where on the card it is held, and where the pointer is
  let frame = 0, last = 0, owed = 0, quiet = 0, seen = true, first = true;
  let restX = 0, restY = 0, paper = { x: 0, w: 0, h: 0 }, wordWide = 0;

  const point = (x, y, w) => {
    const p = { x, y, px: x, py: y, w };
    points.push(p);
    return p;
  };
  // A strap link only pulls when it is taut; the card's rod holds its length both ways
  const rod = (a, b, taut = false) => rods.push({ a, b, taut, rest: Math.hypot(b.x - a.x, b.y - a.y) });

  function build() {
    const box = hero.getBoundingClientRect();
    W = box.width;
    H = box.height;
    const small = W < 1024;
    // The card can be drawn larger than it is laid out (--tag-scale); its weight hangs where it is drawn
    const scale = parseFloat(getComputedStyle(tag).getPropertyValue("--tag-scale")) || 1;
    const cardH = card.offsetHeight * scale;
    spread = small ? 44 : 62;
    arm = CLIP * scale + cardH * 0.58;
    // Where it hangs at rest is the stylesheet's to say (so the page paints with the tag already in place, before
    // this script has run): the clip is wherever the CSS put the tag, and the straps are cut to reach it. The
    // script then only moves it from there, by transform.
    const ax = (restX = tag.offsetLeft), ay = (restY = tag.offsetTop);
    anchorX = ax;
    const length = (reach = Math.hypot(spread, ay - anchorY));

    points = [];
    rods = [];
    const bx = ax, by = ay + arm;

    A = point(ax, ay, 0.55);
    B = point(bx, by, 0.1);
    rod(A, B);
    rods[0].rest = arm;
    straps = [-1, 1].map((side) => {
      const chain = [point(anchorX + side * spread, anchorY, 0)];
      for (let i = 1; i < LINKS; i++) {
        const t = i / LINKS;
        chain.push(point(chain[0].x + (ax - chain[0].x) * t, anchorY + (ay - anchorY) * t, 1));
      }
      chain.push(A);
      for (let i = 0; i < LINKS; i++) rods.push({ a: chain[i], b: chain[i + 1], taut: true, rest: length / LINKS });
      return chain;
    });
    // Let it take its weight before anything is drawn (webbing gives a little), then lift the whole rig by that
    // much, so it rests exactly where the stylesheet hung it
    for (let i = 0; i < 240; i++) step();
    const sagX = A.x - ax, sagY = A.y - ay;
    for (const p of points) {
      p.x = p.px = p.x - sagX;
      p.y = p.py = p.y - sagY;
    }
    twist = twistV = lean = nod = jolt = lastVx = 0;

    // The straps can never reach further than their length from where they hang, so the canvas need only cover
    // that, not the whole hero
    const far = spread + length + WIDE;
    paper = { x: Math.round(anchorX - far), w: Math.round(far * 2), h: Math.round(anchorY + length + WIDE) };
    dpr = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(paper.w * dpr) || canvas.height !== Math.round(paper.h * dpr)) {
      canvas.width = Math.round(paper.w * dpr);
      canvas.height = Math.round(paper.h * dpr);
    }
    Object.assign(canvas.style, { left: `${paper.x}px`, width: `${paper.w}px`, height: `${paper.h}px` });
    pen.setTransform(dpr, 0, 0, dpr, -paper.x * dpr, 0);
    draw();
  }

  // The card's own directions: along it (from the clip to its centre of mass) and across it
  const frameOf = () => {
    const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1;
    return { ex: dx / d, ey: dy / d, nx: -dy / d, ny: dx / d };
  };

  function step() {
    for (const p of points) {
      if (!p.w) continue;
      // The card loses a little to the air and the clip; the straps are webbing and lose much more
      const damp = p === B || p === A ? 0.9905 : 0.955;
      let vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp;
      const speed = Math.hypot(vx, vy);
      if (speed > TOP_SPEED) {
        vx *= TOP_SPEED / speed;
        vy *= TOP_SPEED / speed;
      }
      p.px = p.x;
      p.py = p.y;
      p.x += vx;
      p.y += vy + GRAVITY * STEP * STEP;
    }
    // The hand has the card's weight in it: it follows the pointer over a few hundredths of a second
    if (grab) {
      grab.hx += (grab.x - grab.hx) * 0.22;
      grab.hy += (grab.y - grab.hy) * 0.22;
    }
    for (let round = 0; round < ROUNDS; round++) {
      for (const r of rods) {
        const dx = r.b.x - r.a.x, dy = r.b.y - r.a.y, d = Math.hypot(dx, dy) || 1e-6;
        if (r.taut && d <= r.rest) continue;
        const share = r.a.w + r.b.w;
        if (!share) continue;
        const pull = (d - r.rest) / d / share;
        r.a.x += dx * pull * r.a.w;
        r.a.y += dy * pull * r.a.w;
        r.b.x -= dx * pull * r.b.w;
        r.b.y -= dy * pull * r.b.w;
      }
      if (grab) {
        // The held spot goes to the hand (which trails the pointer, see below); the clip and the centre of mass share the move by how near they are
        const { ex, ey, nx, ny } = frameOf();
        const gx = A.x + ex * arm * grab.t + nx * grab.u, gy = A.y + ey * arm * grab.t + ny * grab.u;
        const dx = grab.hx - gx, dy = grab.hy - gy;
        // (held below its centre of mass the clip takes no share: a lever's push the other way would, with the hand
        // out of the straps' reach, walk the clip off up the page)
        const wa = Math.max(0, 1 - grab.t), wb = grab.t, sum = wa * wa + wb * wb;
        A.x += (dx * wa) / sum;
        A.y += (dy * wa) / sum;
        B.x += (dx * wb) / sum;
        B.y += (dy * wb) / sum;
      }
      // Webbing does not stretch. However hard it is pulled, the clip stays within a strap's length of each place
      // the straps hang from, and the card stays its own length from the clip
      for (const chain of straps) {
        const hung = chain[0];
        const dx = A.x - hung.x, dy = A.y - hung.y, d = Math.hypot(dx, dy);
        if (d > reach) {
          A.x = hung.x + (dx / d) * reach;
          A.y = hung.y + (dy / d) * reach;
        }
      }
      const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1e-6;
      B.x = A.x + (dx / d) * arm;
      B.y = A.y + (dy / d) * arm;
    }

    // The twist about the strap: a spring to whichever side is nearer flat, front or back. Sideways jolts at the
    // clip turn it a little (smoothed, so one rough step cannot); only a tap turns it right over.
    const vx = (A.x - A.px) / STEP;
    jolt += (clamp((vx - lastVx) / STEP, -60000, 60000) - jolt) * 0.12;
    lastVx = vx;
    const home = Math.round(twist / Math.PI) * Math.PI;
    twistV += (-26 * (twist - home) - 4.4 * twistV + jolt * 0.0022) * STEP;
    twistV = clamp(twistV, -22, 22);
    twist += twistV * STEP;
    // It tips a touch as it rises and falls, and nods when the page is scrolled under it
    const vy = (B.y - B.py) / STEP;
    lean += (clamp(-vy * 0.00007, -0.1, 0.1) + nod - lean) * 0.05;
    nod *= 0.955;
  }

  // A strap is woven webbing with the site's address printed along it: a soft shadow under it, hems a shade darker
  // than the face, fine ribs across the weave (a dash pattern, so they follow the strap round its curves), a dull
  // sheen where it rounds over, and a row of stitches down each hem.
  function strap(chain, face, edge, ink, turned) {
    const last = chain.length - 1;
    // The strap's line, moved `aside` px across itself and `down` px
    const trace = (aside, down = 0) => {
      const at = (i) => {
        const a = chain[Math.max(0, i - 1)], b = chain[Math.min(last, i + 1)];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
        return [chain[i].x - (dy / d) * aside, chain[i].y + (dx / d) * aside + down];
      };
      pen.beginPath();
      let [x, y] = at(0);
      pen.moveTo(x, y);
      for (let i = 1; i < last; i++) {
        [x, y] = at(i);
        const [nx, ny] = at(i + 1);
        pen.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
      }
      [x, y] = at(last);
      pen.lineTo(x, y);
    };
    const layer = (width, style, dash = []) => {
      pen.lineWidth = width;
      pen.strokeStyle = style;
      pen.setLineDash(dash);
      pen.stroke();
    };
    pen.lineCap = "butt";
    pen.lineJoin = "round";
    // The shadow it casts: two soft strokes a little below (cheaper to draw than a blur)
    trace(0, 3.5);
    layer(WIDE + 7, "rgba(6, 14, 60, 0.06)");
    layer(WIDE + 3, "rgba(6, 14, 60, 0.1)");
    trace(0);
    layer(WIDE, edge);
    layer(WIDE - 2.6, face);
    layer(WIDE - 2.6, "rgba(16, 44, 138, 0.05)", [0.6, 1]);
    layer(WIDE * 0.42, "rgba(255, 255, 255, 0.13)");
    for (const side of [-1, 1]) {
      trace(side * (WIDE / 2 - 2.7));
      layer(0.8, "rgba(16, 44, 138, 0.24)", [2.4, 2.2]);
    }
    // The print: the address, repeated down the strap and turned to lie along it. It is one length of webbing
    // looped round the neck, so what reads down one side reads up the other.
    pen.fillStyle = ink;
    let run = 0, next = 34;
    for (let i = 0; i < last; i++) {
      const a = chain[i], b = chain[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6;
      while (next <= run + d) {
        // None so near the clip that the crimp would cut it short
        if (reach - next > wordWide / 2 + 16) {
          const t = (next - run) / d;
          pen.save();
          pen.translate(a.x + dx * t, a.y + dy * t);
          pen.rotate(Math.atan2(dy, dx) + (turned ? Math.PI : 0));
          pen.fillText(PRINT, 0, 0.4);
          pen.restore();
        }
        next += wordWide + 18;
      }
      run += d;
    }
  }

  function draw() {
    pen.clearRect(paper.x, 0, paper.w, paper.h);
    pen.font = '600 8.5px "Geist Mono", ui-monospace, monospace';
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    wordWide = pen.measureText(PRINT).width;
    // The strap behind is a shade darker than the one in front
    strap(straps[0], "#ddd2b8", "#c9bda2", "rgba(27, 70, 198, 0.62)", false);
    strap(straps[1], "#f3e9d2", "#dbcfb4", "rgba(27, 70, 198, 0.86)", true);
    const turn = Math.atan2(B.y - A.y, B.x - A.x) - Math.PI / 2;
    tag.style.transform = `translate3d(${(A.x - restX).toFixed(2)}px, ${(A.y - restY).toFixed(2)}px, 0) rotate(${turn.toFixed(4)}rad)`;
    card.style.transform = `rotateX(${lean.toFixed(4)}rad) rotateY(${twist.toFixed(4)}rad)`;
    // The light catches the face as it turns
    // At rest the streak sits towards the top corner; a swing or a turn slides it across the face
    card.style.setProperty("--glint", Math.min(0.95, Math.max(0.05, 0.64 - turn * 0.9 - Math.sin(twist) * 0.5 + lean)).toFixed(3));
  }

  function tick(now) {
    frame = 0;
    owed += Math.min(0.05, (now - last) / 1000);
    last = now;
    let moved = 0;
    while (owed >= STEP) {
      step();
      owed -= STEP;
    }
    for (const p of points) moved = Math.max(moved, Math.abs(p.x - p.px) + Math.abs(p.y - p.py));
    moved = Math.max(moved, Math.abs(twistV) * 0.02, Math.abs(Math.sin(twist)) * 0.5, Math.abs(lean) * 8);
    draw();
    quiet = moved < 0.03 && !grab ? quiet + 1 : 0;
    if (quiet < 90 && seen && document.visibilityState === "visible") frame = requestAnimationFrame(tick);
  }
  function wake() {
    quiet = 0;
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  // Picking it up
  const within = (e) => {
    const box = hero.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  let brushed = null;
  card.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    const at = within(e);
    const { ex, ey, nx, ny } = frameOf();
    const rx = at.x - A.x, ry = at.y - A.y;
    grab = { t: clamp((rx * ex + ry * ey) / arm, 0.05, 1.3), u: rx * nx + ry * ny, x: at.x, y: at.y, hx: at.x, hy: at.y, x0: at.x, y0: at.y, at: e.timeStamp };
    card.setPointerCapture(e.pointerId);
    tag.dataset.held = "";
    e.preventDefault();
    wake();
  });
  card.addEventListener("pointermove", (e) => {
    const at = within(e);
    if (grab) {
      grab.x = at.x;
      grab.y = at.y;
    } else if (brushed && e.pointerType === "mouse") {
      // A pointer sweeping across it stirs it slightly, as a sleeve would; a slow one does next to nothing
      const dt = Math.max(4, e.timeStamp - brushed.t);
      B.px -= clamp(((at.x - brushed.x) / dt) * 0.025, -0.18, 0.18);
    }
    brushed = { x: at.x, y: at.y, t: e.timeStamp };
    wake();
  });
  const letGo = (e) => {
    // A tap, not a drag, turns it over
    if (grab && e.type === "pointerup" && e.timeStamp - grab.at < 350 && Math.hypot(grab.x - grab.x0, grab.y - grab.y0) < 6) twistV += 16;
    grab = null;
    delete tag.dataset.held;
    wake();
  };
  card.addEventListener("pointerup", letGo);
  card.addEventListener("pointercancel", letGo);
  card.addEventListener("pointerleave", () => (brushed = null));

  // The page moving under it: the card nods, no more. It hangs from the page, so a scroll does not swing it.
  let scrolled = scrollY;
  addEventListener(
    "scroll",
    () => {
      const dy = scrollY - scrolled;
      scrolled = scrollY;
      if (still || !seen) return;
      nod = clamp(nod + dy * 0.0005, -0.07, 0.07);
      wake();
    },
    { passive: true },
  );

  // A real change of size hangs it afresh at rest (not the observer's first report, which is only the size it
  // already has, nor the pixel or two a late font can move things by)
  new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (first || (Math.abs(width - W) < 1 && Math.abs(height - H) < 24)) return;
    build();
  }).observe(hero);
  new IntersectionObserver(([entry]) => {
    seen = !!entry?.isIntersecting;
    if (seen) wake();
  }).observe(hero);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && wake());

  // The card's size is set in rem, not by its text, so it can be hung straight away. It hangs still until the
  // page is first touched, moused or scrolled; then the air moves and it swings a little.
  build();
  first = false;
  // The straps' print is set in Geist Mono; if that arrives after the first drawing, draw again in it
  document.fonts?.ready.then(() => !frame && draw());
  if (!still) {
    const stir = () => {
      for (const type of ["pointermove", "pointerdown", "scroll", "keydown"]) removeEventListener(type, stir);
      if (grab) return;
      B.px = B.x - (W < 1024 ? 1.8 : 2.6);
      twistV += 1.6;
      wake();
    };
    for (const type of ["pointermove", "pointerdown", "scroll", "keydown"]) addEventListener(type, stir, { passive: true });
  }
}
