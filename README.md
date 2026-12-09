# Ranjan's Portfolio

The portfolio of Ranjan Yadav, an LLM inference engineer in the making. I build serving engines from scratch, teach how they work, and ship AI systems end to end.

**Live**: [yranjan06.github.io](https://yranjan06.github.io/)

---

## What's on the site

- **now**: what I'm building this month
- **inference work**: Tiny vLLM, the Tiny GPU Inference Engine, Before GPU Engineering
- **projects**: AI engineering work that shipped
- **hackathons**, **teaching**, **experience**, **writing**, **skills**, **contact**
- Project pages, a blog, and project discussions (Giscus)
- English, German and Bhojpuri versions of the page text

The look is a dark blueprint: Fira Code, thin gray line drawings, isometric GPU diagrams in the side gutters, and red for the things that matter.

---

## Tok, the site guide

Tok is a small robot bug that lives on the page. It perches in the empty space beside the content, flies to sections when you ask, and comments the first time you reach one. It's drawn in the same line-art style as the diagrams: an LED face, curved antennae ending in glowing red needles, a gyro core, ornithopter wings, a ribbed abdomen and six mechanical legs with thrusters in their needle tips.

Things to try:

- **Click it** for a tour menu
- **Keep poking it**: it goes through stunts and moods (a bounce, a backflip, a sulk with its back turned, a tumble with a wet-dog shake, zoomies). Poke it too fast and it runs to the other side of the screen, then dodges your cursor for a while.
- **Rub the cursor over it** (no clicking) and it purrs
- **Grab it and throw it**: it bounces off the screen edges, lands, shakes it off, and flies back
- **Type `tok`** anywhere on the page to call it up
- **Turn on its beeps** from its menu (they're off by default)
- **Leave it alone** for a while and see what it does
- There's also a Konami code

How it works:

- The body is real 3D, drawn with [three.js](https://threejs.org) into a small transparent canvas that moves around the screen. The whole pose runs on springs, so turns, leans, landings and limbs follow the physics instead of fixed keyframes.
- Browsers without WebGL (graphics acceleration off, a blocked GPU) get a flat 2D version with the same moods and stunts, and never download three.js.
- It loads only after the page has finished and the browser is idle, so it never slows down the first view. Its static parts are merged into a couple of hundred draw calls, and it redraws only as often as something moves (30 frames a second while it hovers calmly, 10 while it naps).
- On phones it stays docked in a corner. With reduced motion turned on it stays calm, with no stunts or throwing.
- What it says out loud to visitors (the lines that answer a click) is also sent to screen readers.

The code lives in `src/app/helpers/tok.js` (behaviour), `tok3d.js` (the 3D body) and `tok2d.js` (the flat fallback).

---

## Tech stack

- Vanilla JavaScript single-page app, no framework
- Sass for styles
- Webpack 5 for bundling
- three.js for Tok
- GitHub Actions and GitHub Pages for deployment

---

## Getting started

```bash
git clone https://github.com/yranjan06/yranjan06.github.io.git
cd yranjan06.github.io
npm install

npm run serve   # dev server with live reload
npm run build   # production build into dist/
```

---

## Project structure

```
src/
├── app/
│   ├── blocks/         # page sections (home, about)
│   ├── components/     # header, footer, cards and other UI pieces
│   ├── consts/         # configuration
│   ├── helpers/        # hero, gutters, locales, Tok
│   └── views/          # pages
├── assets/
│   ├── locales/        # en, de, bh text
│   └── styles/         # Sass
└── templates/          # HTML template
```

---

## Deployment

Every push to `main` runs the GitHub Action in `.github/workflows`. It builds the site and publishes `dist/` to the `gh-pages` branch, which GitHub Pages serves.

---

## Enabling discussions

Project discussions use [Giscus](https://giscus.app). To set it up on a fork:

1. Turn on Discussions in the repo settings
2. Generate a config at giscus.app
3. Put the values in `src/app/consts/giscusConfig.js`

---

## Open source

Use it, change it, share it. No restrictions.
