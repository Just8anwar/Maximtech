# Maximtech

A 3D website for my online PC tuning service. A dusty gaming PC opens up, comes apart as you scroll, gets cleaned and tuned part by part, and boots up like new.

**Live: https://just8anwar.github.io/Maximtech/**

![A dusty gaming PC opens, its parts float out and are cleaned, and it boots up like new](docs/maximtech.gif)

## What is on it

- One scroll through a whole PC: fans, GPU, RAM, CPU, SSD and Windows. Scroll back and it all rewinds.
- 18 tweaks, each marked **Worth it**, **Depends** or **Myth**, with who it helps, the risk, how to undo it and a source.
- A before and after you can drag across the screen.
- Two services: a $10 report review and a $25 live tune-up. [Join my Discord](https://discord.gg/nE65PBj6PZ) or [check your PC for free](https://github.com/Just8anwar/gaming-pc-check).

## How it is made

- [three.js](https://threejs.org) and plain JavaScript, built with Vite. No framework.
- Every part is modelled in code, in `src/scene/parts.js`. There are no model files to download.
- The dust is part of each material. It is worked out from the scroll position, which is why it can run backwards.
- The text and buttons load first, and the 3D comes after. Phones get lighter shapes and shadows, and slow devices drop to a lower resolution by themselves.
- With reduced motion, or without WebGL, the page becomes a simple version with before and after pictures. Add `?simple` to the address to see it.

## Run it

```sh
npm install
npm run dev
```

| To change | Open |
| --- | --- |
| Tweaks, sources, links | `src/content.js` |
| Prices, FAQ, refund rule, about | `index.html` |
| What happens at which scroll position | `src/scene/stage.js` |
| The part models | `src/scene/parts.js` |

After changing the 3D, run `npm run dev -- --port 5199` and then `npm run stills` to redraw the pictures.

Every push to `main` publishes the site through GitHub Actions. This needs **Settings → Pages → Source** set to **GitHub Actions** once.

© 2026 Anouar (Just8anwar). All rights reserved, see [LICENSE](LICENSE). Outside software and fonts keep their own licences, listed in [CREDITS.md](CREDITS.md).
