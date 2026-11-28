# Design

mattjs.me shares its design with [carbonsoft.sh](https://carbonsoft.sh): Geist on warm watercolour paper (`#f7f5f0`),
paintings laid beside the words like cut sheets on a desk, buttons lifted gently off the page, and slow, soft motion.
Coral (`#e2533f`) stays as the personal accent, used sparingly: link and arrow hovers, and the figures inside posts.

The paintings live in `public/image/paint/`: the homepage's desk, a banner for each post named after its
slug (a post without one simply has no banner), and the Zinc bar. The portrait is `public/image/matt.png`. They were
made for the site with fal.ai, in the same loose watercolour style as carbonsoft.sh; there is no text in any of them.

## Principles

- One column, comfortable reading width; articles are prose first.
- Light only, painted before first render so a refresh never flashes.
- Motion: things rise a little out of a soft blur on a long ease-out, lists stagger, the hero's paintings arrive one
  after another and lean with the pointer, and each post's painting bleeds in like wet paint. Only transform, opacity and filter animate, and
  `prefers-reduced-motion` turns all of it off.
- Same-origin navigations morph the portrait and post titles between pages (cross-document view transitions).
- Code blocks sit on the paper, with syntax colours taken from the paintings: indigo keywords, ochre strings, slate types.
- Unknown pages get a real 404 (Zinc's `NotFound` and error handler locally, `dist/404.html` on Cloudflare).

## Run

```sh
make run
```

Or generate the production static export with `npm run build:static` after `make generate`.
