// Drives the real page in Chromium: checks it renders, plays a scripted game,
// verifies the HUD reacts, and captures desktop + phone screenshots.
const { chromium } = require('playwright');
const path = require('path');

const URL = 'file://' + path.join(__dirname, '..', 'index.html');

let pass = 0, fail = 0;
const ok = (n, c, extra = '') => {
  if (c) { pass++; console.log('  \x1b[32m✓\x1b[0m ' + n); }
  else { fail++; console.log('  \x1b[31m✗\x1b[0m ' + n + (extra ? '  → ' + extra : '')); }
};
const section = t => console.log('\n\x1b[1m' + t + '\x1b[0m');

// how much of the canvas is not the empty-board background
const inkOf = (page, sel) => page.evaluate(sel => {
  const c = document.querySelector(sel);
  const g = c.getContext('2d');
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let lit = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] > 60 || d[i + 1] > 60 || d[i + 2] > 60) lit++;
  }
  return lit / (d.length / 4);
}, sel);

(async () => {
  const browser = await chromium.launch();

  /* ---------------------------- desktop ---------------------------- */
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto(URL);
  await page.waitForTimeout(500);

  section('Page loads');
  ok('no javascript errors on load', errors.length === 0, errors.join(' | '));
  ok('title overlay is shown', await page.locator('#overlay.show').isVisible());
  ok('board canvas has real pixels', await page.evaluate(() =>
    document.getElementById('board').width > 200));
  ok('next preview is drawn', (await inkOf(page, '#next')) > 0.02,
    'ink=' + (await inkOf(page, '#next')));

  section('Starting a game');
  await page.click('#ovBtn');
  await page.waitForTimeout(300);
  ok('overlay hides on play', !(await page.evaluate(() =>
    document.getElementById('overlay').classList.contains('show'))));
  const inkStart = await inkOf(page, '#board');
  ok('a piece is visible on the board', inkStart > 0.005, 'ink=' + inkStart);

  section('Controls respond');
  const isOver = () => page.evaluate(() =>
    document.getElementById('overlay').classList.contains('show'));

  // spread pieces left-to-right so the stack grows evenly instead of towering
  const playPiece = async (col) => {
    for (let k = 0; k < 6; k++) await page.keyboard.press('ArrowLeft');   // hug the wall
    for (let k = 0; k < col; k++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');
    await page.waitForTimeout(45);
  };
  for (let i = 0; i < 10; i++) await playPiece(i % 9);

  const inkAfter = await inkOf(page, '#board');
  ok('hard drops build up a stack', inkAfter > inkStart * 2,
    `${inkStart.toFixed(4)} → ${inkAfter.toFixed(4)}`);

  const score1 = await page.textContent('#score');
  ok('score increases while playing', parseInt(score1.replace(/,/g, '')) > 0, 'score=' + score1);
  ok('the game is still running after 10 pieces', !(await isOver()));

  await page.keyboard.press('c');
  await page.waitForTimeout(120);
  ok('hold slot fills after pressing C', (await inkOf(page, '#hold')) > 0.02);

  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(100);
  ok('rotate and move cause no errors', errors.length === 0, errors.join(' | '));

  section('Long game stays stable');
  for (let i = 0; i < 45 && !(await isOver()); i++) await playPiece(i % 9);
  ok('still no runtime errors after a long game', errors.length === 0, errors.join(' | '));

  section('Game over');
  // tower up in one column until it tops out
  for (let i = 0; i < 40 && !(await isOver()); i++) {
    for (let k = 0; k < 6; k++) await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Space');
    await page.waitForTimeout(40);
  }
  ok('the game ends when the stack reaches the top', await isOver());
  ok('the game-over screen shows the final score', await page.evaluate(() =>
    document.getElementById('ovTitle').textContent === 'GAME OVER' &&
    document.getElementById('ovScore').textContent.includes('Score')));

  const finalScore = await page.textContent('#score');
  await page.keyboard.press('Space');          // mashing space must NOT skip the screen
  await page.waitForTimeout(120);
  ok('a key pressed straight after game over does not restart',
    (await page.textContent('#score')) === finalScore && (await isOver()),
    'score went ' + finalScore + ' → ' + (await page.textContent('#score')));

  await page.waitForTimeout(900);
  await page.keyboard.press('Space');
  await page.waitForTimeout(200);
  ok('a key pressed after a moment does restart', !(await isOver()));
  ok('the score resets on restart', (await page.textContent('#score')) === '0');

  section('Best score is remembered');
  ok('best score was recorded', parseInt((await page.textContent('#best')).replace(/,/g, '')) > 0,
    'best=' + await page.textContent('#best'));

  section('Pause');
  await page.keyboard.press('p');
  await page.waitForTimeout(200);
  ok('P pauses the game', await page.evaluate(() =>
    document.getElementById('ovTitle').textContent === 'PAUSED'));
  await page.keyboard.press('p');
  await page.waitForTimeout(200);
  ok('P resumes the game', await page.evaluate(() =>
    !document.getElementById('overlay').classList.contains('show')));

  section('Layout');
  const box = await page.locator('.game').boundingBox();
  ok('everything fits the window height', box.height <= 900, 'height=' + Math.round(box.height));
  ok('nothing overflows horizontally', await page.evaluate(() =>
    document.documentElement.scrollWidth <= window.innerWidth + 1));

  // screenshot mid-game
  await page.waitForTimeout(150);
  for (let i = 0; i < 9; i++) {
    await page.keyboard.press(['ArrowLeft','ArrowRight','ArrowUp'][i % 3]);
    await page.keyboard.press('Space');
    await page.waitForTimeout(50);
  }
  await page.waitForTimeout(200);
  await page.screenshot({ path: __dirname + '/../screenshots/desktop.png' });
  console.log('\n  saved shot-desktop.png');

  /* ---------------------------- phone ---------------------------- */
  const phone = await browser.newPage({
    viewport: { width: 390, height: 780 },
    deviceScaleFactor: 2, isMobile: true, hasTouch: true
  });
  const perr = [];
  phone.on('pageerror', e => perr.push(String(e)));
  await phone.goto(URL);
  await phone.waitForTimeout(500);

  section('Phone layout');
  ok('no errors on a phone viewport', perr.length === 0, perr.join(' | '));
  ok('touch pad is visible', await phone.locator('.touch').isVisible());
  ok('keyboard hints are hidden', !(await phone.locator('.keys-card').isVisible()));

  const noScroll = await phone.evaluate(() =>
    document.documentElement.scrollHeight <= window.innerHeight + 2 &&
    document.documentElement.scrollWidth  <= window.innerWidth + 2);
  ok('the whole game fits on screen without scrolling', noScroll,
    await phone.evaluate(() => `${document.documentElement.scrollWidth}x${document.documentElement.scrollHeight} vs ${innerWidth}x${innerHeight}`));

  await phone.click('#ovBtn');
  await phone.waitForTimeout(300);
  for (const act of ['left', 'rotcw', 'right', 'hard', 'hard', 'hold', 'hard']) {
    await phone.tap(`.touch button[data-act="${act}"]`);
    await phone.waitForTimeout(120);
  }
  ok('touch buttons drive the game', parseInt((await phone.textContent('#score')).replace(/,/g, '')) > 0);
  ok('no errors from touch input', perr.length === 0, perr.join(' | '));

  const btn = await phone.locator('.touch button').first().boundingBox();
  ok('touch targets are big enough', btn.height >= 44 && btn.width >= 44,
    `${Math.round(btn.width)}x${Math.round(btn.height)}`);

  for (let i = 0; i < 10; i++) {
    await phone.tap('.touch button[data-act="hard"]');
    await phone.waitForTimeout(60);
  }
  await phone.waitForTimeout(200);
  await phone.screenshot({ path: __dirname + '/../screenshots/phone.png' });
  console.log('  saved shot-phone.png');

  /* ------------- line clears through the real animation loop -------------
     The page is a closed IIFE, so load an instrumented copy that exposes its
     internals. This exercises the real rAF loop, clear animation and repaint. */
  const fs = require('fs');
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  const hooked = html.replace(/\}\)\(\);\s*<\/script>/,
    `window.__x = { setGrid: g => { grid = g }, setPiece: p => { piece = p },
                    setState: s => { state = s }, hardDrop, makePiece, rotateM,
                    get: () => ({ lines, score, level, clearing, grid, state }) };
     })();</script>`);
  if (hooked === html) throw new Error('failed to instrument the page');
  fs.writeFileSync('/tmp/tetris-hooked.html', hooked);

  const lab = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const lerr = [];
  lab.on('pageerror', e => lerr.push(String(e)));
  await lab.goto('file:///tmp/tetris-hooked.html');
  await lab.waitForTimeout(300);
  await lab.click('#ovBtn');
  await lab.waitForTimeout(200);

  section('Line clear animation (live rAF loop)');
  const setup = await lab.evaluate(() => {
    const COLS = 10, TOTAL = 22;
    const g = Array.from({ length: TOTAL }, () => Array(COLS).fill(null));
    for (let y = TOTAL - 4; y < TOTAL; y++) {
      g[y] = Array(COLS).fill('J');
      g[y][9] = null;                       // open well for a vertical I
    }
    __x.setGrid(g);
    const p = __x.makePiece('I');
    p.m = __x.rotateM(p.m, 1); p.r = 1;
    p.x = 7;                                // vertical bar lands in column 9
    __x.setPiece(p);
    __x.hardDrop();
    return { clearing: !!__x.get().clearing, rows: __x.get().clearing?.rows.length };
  });
  ok('a tetris is queued for animation', setup.clearing && setup.rows === 4, JSON.stringify(setup));

  const midInk = await inkOf(lab, '#board');
  ok('the clearing rows are still painted mid-animation', midInk > 0.1, 'ink=' + midInk);

  await lab.waitForTimeout(500);            // let the real loop finish the clear
  const done = await lab.evaluate(() => __x.get());
  ok('the animation completes on its own', done.clearing === null);
  ok('the HUD shows 4 lines', await lab.textContent('#lines') === '4',
    'lines=' + await lab.textContent('#lines'));
  ok('the score reflects a tetris', done.score >= 800, 'score=' + done.score);
  ok('the board repaints as empty after the clear',
    done.grid.every(r => r.every(c => !c)));
  ok('the grid is still 22 rows tall', done.grid.length === 22, 'height=' + done.grid.length);
  ok('play continues after the clear', done.state === 'playing');
  ok('no errors during the clear animation', lerr.length === 0, lerr.join(' | '));

  await browser.close();
  console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m\n`);
  process.exit(fail ? 1 : 0);
})();
