# Tetris

A complete, modern Tetris in a **single HTML file** — no build step, no dependencies,
no framework. Open `index.html` and play.

**▶ Play it: https://adambaialiev.github.io/tetris/**

<p align="center">
  <img src="screenshots/desktop.png" alt="Tetris running in a desktop browser" width="720">
</p>

## Features

Built to the [Tetris Guideline](https://tetris.wiki/Tetris_Guideline), so it behaves
the way a Tetris player expects:

- **SRS rotation with wall kicks** — full Super Rotation System kick tables, so pieces
  twist into gaps that a naive rotation would refuse.
- **7-bag randomiser** — every seven pieces contains each tetromino exactly once, so
  you never get a ten-piece drought.
- **Hold queue** — park a piece for later, once per drop.
- **5-piece next preview**, **ghost piece**, **lock delay** with move-reset (15 resets),
  **DAS/ARR** tuned auto-shift.
- **Guideline scoring** — singles/doubles/triples/tetrises, soft- and hard-drop points,
  combo chains, back-to-back ×1.5, and **T-spin detection** (3-corner rule, full and
  mini) worth up to 1600.
- **20 levels** with guideline gravity, `(0.8 − 0.007·(level−1))^(level−1)` seconds per row.
- Local best score, pause, mutable sound effects synthesised with the Web Audio API.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | <kbd>←</kbd> <kbd>→</kbd> | ← → buttons, or swipe |
| Soft drop | <kbd>↓</kbd> | SOFT button, or swipe down |
| Rotate | <kbd>↑</kbd> / <kbd>X</kbd> | ↻ button, or tap the board |
| Rotate back | <kbd>Z</kbd> | ↺ button |
| Hard drop | <kbd>Space</kbd> | DROP button, or flick down |
| Hold | <kbd>C</kbd> | HOLD button |
| Pause | <kbd>P</kbd> / <kbd>Esc</kbd> | PAUSE button |

<p align="center">
  <img src="screenshots/phone.png" alt="Tetris on a phone, with touch controls" width="300">
</p>

The phone layout isn't a shrunken desktop page: the board measures the space actually
left over after the panels and controls, then picks the largest whole-pixel cell size
that fits — so it fills the screen on anything from a 360×640 phone up.

## Running it

```sh
git clone <this repo>
cd tetris
open index.html          # or: python3 -m http.server 8080 --directory .
```

That's it. No install, no bundler. It's one file with inline CSS and JS.

## Tests

```sh
npm install              # only needed for the browser tests (playwright)
npm test                 # game rules, in node — no browser needed
npm run test:browser     # real Chromium: plays the page, checks layout, writes screenshots
```

Both suites run against **`index.html` itself**, not a copy. `test/logic.test.js` reads
the file, extracts the script, appends an exports object so the closure's internals are
reachable, and runs it in node against stubbed DOM objects. So the tested code is the
shipped code.

- `test/logic.test.js` — 76 assertions: spawn positions, rotation cycles, SRS
  orientations, collision, hard drop, line clears, tetris/back-to-back/T-spin scoring,
  level progression, bag distribution, hold rules, game over.
- `test/browser.test.js` — 38 assertions in headless Chromium: renders, responds to
  keyboard and touch, survives a full game to game-over, pauses, fits desktop and phone
  viewports without scrolling, and drives a real four-line clear through the actual
  animation loop.

The browser tests need Chromium's system libraries. On Debian/Ubuntu:

```sh
npx playwright install --with-deps chromium
```

## Notes on a few bugs worth remembering

Found by the tests while building this:

- **Removing cleared rows top-down corrupts the board.** `for (const y of rows) grid.splice(y,1)`
  shifts the index of every row still to come, so a four-line clear deleted only two rows
  and left the grid the wrong height. Splice bottom-up.
- **A canvas inside a flex item can override its `flex-basis`.** Flex items default to
  `min-width:auto`, so the preview canvas's own width forced its card wider than assigned,
  breaking the phone layout. `min-width:0` fixes it.
- **A stray `}` closes a media query early** and silently disables every rule after it.
  CSS fails quietly; a brace-balance check is worth having.

## Licence

MIT — see [LICENSE](LICENSE).
