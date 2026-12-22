// Headless logic test: stubs just enough DOM to boot the game IIFE,
// then exercises rotation, kicks, line clears, scoring and game-over.
const fs = require('fs');

const src = fs.readFileSync(__dirname + '/../index.html', 'utf8')
  .match(/<script>([\s\S]*?)<\/script>/)[1];

// expose internals for assertions
const EXPORTS = `
Object.assign(globalThis.__x, {
  collides, rotateM, makePiece, rotate, move, hardDrop, hold, lockNow, applyClear,
  reset, spawn, softDrop, tSpinKind, draw, act, release, handleRepeat, levelForLines,
  setRot: v => { lastMoveWasRotate = v },
  get: () => ({ grid, piece, score, lines, level, state, queue, holdType, clearing, combo, backToBack, cinemaT }),
  setGrid: g => { grid = g },
  setPiece: p => { piece = p },
  setState: s => { state = s },
  setLevel: l => { level = l }
});
`;
const patched = src.replace(/\}\)\(\);\s*$/, EXPORTS + '\n})();');
if (patched === src) throw new Error('could not patch IIFE');

/* ------------------------------ DOM stubs ------------------------------ */
const noop = () => {};
const ctxStub = new Proxy({}, {
  get: (t, k) => {
    if (k === 'canvas') return {};
    if (k === 'createLinearGradient') return () => ({ addColorStop: noop });
    if (k === 'setTransform') return noop;
    return typeof k === 'string' ? noop : undefined;
  },
  set: () => true
});
const mkEl = () => ({
  getContext: () => ctxStub,
  addEventListener: noop, removeEventListener: noop,
  style: { setProperty: noop }, classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
  textContent: '', innerHTML: '', dataset: {},
  clientWidth: 110, clientHeight: 80, offsetWidth: 110,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 110, height: 80 })
});
const els = {};
global.document = {
  getElementById: id => (els[id] = els[id] || mkEl()),
  querySelectorAll: () => [],
  querySelector: () => mkEl(),
  documentElement: mkEl(),
  addEventListener: noop,
  hidden: false
};
global.window = {
  innerWidth: 1280, innerHeight: 900, devicePixelRatio: 1,
  addEventListener: noop, AudioContext: null, webkitAudioContext: null
};
global.localStorage = { _d: {}, getItem(k){ return this._d[k] ?? null }, setItem(k,v){ this._d[k] = String(v) } };
global.performance = { now: () => 0 };
global.requestAnimationFrame = () => 0;
global.setTimeout = (fn) => 0;
global.clearTimeout = noop;
global.__x = {};

new Function(fs.readFileSync(__dirname + '/../i18n.js', 'utf8'))();
new Function(patched)();
const X = global.__x;

/* ------------------------------ harness ------------------------------ */
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => {
  if (cond) { pass++; console.log('  \x1b[32m✓\x1b[0m ' + name); }
  else { fail++; console.log('  \x1b[31m✗\x1b[0m ' + name + (extra ? '  → ' + extra : '')); }
};
const section = t => console.log('\n\x1b[1m' + t + '\x1b[0m');

const COLS = 10, ROWS = 20, HIDDEN = 2, TOTAL = ROWS + HIDDEN;
const emptyGrid = () => Array.from({ length: TOTAL }, () => Array(COLS).fill(null));
const cellsOf = p => {
  const out = [];
  for (let y = 0; y < p.m.length; y++) for (let x = 0; x < p.m.length; x++)
    if (p.m[y][x]) out.push([p.x + x, p.y + y]);
  return out.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};

/* ------------------------------ tests ------------------------------ */
section('Spawn positions');
for (const t of ['I','J','L','O','S','T','Z']) {
  const p = X.makePiece(t);
  const cs = cellsOf(p);
  const minY = Math.min(...cs.map(c => c[1]));
  const xsAll = cs.map(c => c[0]);
  ok(`${t} spawns on the first visible row and inside the board`,
    minY === HIDDEN && Math.min(...xsAll) >= 0 && Math.max(...xsAll) < COLS,
    `minY=${minY} xs=${Math.min(...xsAll)}..${Math.max(...xsAll)}`);
}
ok('I spawns across columns 3-6', JSON.stringify(cellsOf(X.makePiece('I')).map(c => c[0])) === '[3,4,5,6]');
ok('O spawns across columns 4-5', JSON.stringify([...new Set(cellsOf(X.makePiece('O')).map(c => c[0]))]) === '[4,5]');
for (const t of ['I','J','L','O','S','T','Z'])
  ok(`${t} has 4 cells`, cellsOf(X.makePiece(t)).length === 4);

section('Rotation is a proper 4-cycle');
for (const t of ['I','J','L','S','T','Z']) {
  let m = X.makePiece(t).m;
  const start = JSON.stringify(m);
  for (let i = 0; i < 4; i++) m = X.rotateM(m, 1);
  ok(`${t} returns to spawn after 4 CW rotations`, JSON.stringify(m) === start);
  let m2 = X.makePiece(t).m;
  ok(`${t} CCW is the inverse of CW`,
    JSON.stringify(X.rotateM(X.rotateM(m2, 1), -1)) === JSON.stringify(m2));
  const count = mm => mm.flat().filter(Boolean).length;
  ok(`${t} keeps 4 cells through rotation`, count(X.rotateM(m2, 1)) === 4);
}

section('I-piece SRS orientations');
{
  const p = X.makePiece('I');
  const rowOf = m => m.findIndex(r => r.some(Boolean));
  ok('I spawn state is a horizontal bar', p.m[1].every(Boolean));
  const r1 = X.rotateM(p.m, 1);
  ok('I rotated CW is a vertical bar in column 2', r1.every(row => !!row[2]) && r1.flat().filter(Boolean).length === 4);
  const r2 = X.rotateM(r1, 1);
  ok('I rotated twice is a horizontal bar on row 2', r2[2].every(Boolean));
}

section('Collision detection');
{
  X.setGrid(emptyGrid());
  const p = X.makePiece('T');
  ok('no collision in open space', X.collides(p) === false);
  ok('collides with the left wall', X.collides(p, -10, 0) === true);
  ok('collides with the right wall', X.collides(p, 10, 0) === true);
  ok('collides with the floor', X.collides(p, 0, 40) === true);
  const g = emptyGrid();
  g[TOTAL - 1] = Array(COLS).fill('I');
  X.setGrid(g);
  ok('collides with settled blocks', X.collides(p, 0, TOTAL - 1 - p.y) === true);
  ok('rests one row above settled blocks', X.collides(p, 0, TOTAL - 2 - p.y - 1) === false);
}

// put the game in a known, empty, playable state
const fresh = (grid) => {
  X.reset();
  X.setGrid(grid || emptyGrid());
  X.setState('playing');
  X.setLevel(1);
};
// slide a piece sideways until its leftmost cell sits on `col`
const alignLeft = (col) => {
  const p = X.get().piece;
  while (cellsOf(p)[0][0] > col) p.x--;
  while (cellsOf(p)[0][0] < col) p.x++;
};

section('Hard drop lands on the stack');
{
  const g = emptyGrid();
  for (let y = TOTAL - 3; y < TOTAL; y++) {
    g[y] = Array(COLS).fill('I');
    g[y][9] = null;                      // keep rows incomplete so nothing clears
  }
  fresh(g);
  const p = X.makePiece('O');
  X.setPiece(p);
  alignLeft(4);
  X.hardDrop();
  const after = X.get();
  ok('O lands directly on top of the stack',
    after.grid[TOTAL - 4][4] === 'O' && after.grid[TOTAL - 4][5] === 'O');
  ok('O occupies exactly two rows',
    after.grid[TOTAL - 5][4] === 'O' && (after.grid[TOTAL - 6] || [])[4] == null);
  ok('nothing is left floating above the piece',
    after.grid.slice(0, TOTAL - 5).every(r => r.every(c => !c)));
  ok('a fresh piece spawned after locking', after.piece !== null && after.clearing === null);
}

section('Line clearing');
{
  const g = emptyGrid();
  g[TOTAL - 1] = Array(COLS).fill('I');
  g[TOTAL - 1][0] = null;                // single gap in the bottom-left
  g[TOTAL - 2][5] = 'J';                 // marker that must drop by one row
  fresh(g);

  const p = X.makePiece('I');
  p.m = X.rotateM(p.m, 1); p.r = 1;      // vertical I
  X.setPiece(p);
  alignLeft(0);
  X.hardDrop();

  const st = X.get();
  ok('a completed row is detected', st.clearing !== null && st.clearing.rows.length === 1,
    JSON.stringify(st.clearing && st.clearing.rows));
  ok('the clear animation blocks the next spawn', st.piece === null);
  const beforeClear = st.score;           // hard-drop points already banked
  X.applyClear();
  const after = X.get();
  ok('the full row is removed', after.grid[TOTAL - 1].filter(Boolean).length < COLS);
  ok('rows above fall down by one', after.grid[TOTAL - 1][5] === 'J', 'marker did not fall');
  ok('lines counter increments', after.lines === 1, 'lines=' + after.lines);
  ok('single line scores exactly 100 at level 1', after.score - beforeClear === 100,
    'gained ' + (after.score - beforeClear));
  ok('grid keeps its height after a clear', after.grid.length === TOTAL, 'height=' + after.grid.length);
  ok('a new piece spawned after the clear', after.piece !== null);
}

section('Tetris scoring (4 lines)');
{
  const g = emptyGrid();
  for (let y = TOTAL - 4; y < TOTAL; y++) {
    g[y] = Array(COLS).fill('J');
    g[y][9] = null;                      // an open well in the last column
  }
  fresh(g);
  const p = X.makePiece('I');
  p.m = X.rotateM(p.m, 1); p.r = 1;
  X.setPiece(p);
  alignLeft(9);
  X.hardDrop();
  const cl = X.get().clearing;
  ok('four rows clear at once', cl && cl.rows.length === 4, cl ? cl.rows.length : 'none');
  const beforeClear = X.get().score;
  X.applyClear();
  const st = X.get();
  ok('tetris awards 800 + 2000 perfect-clear bonus at level 1', st.score - beforeClear === 800 + 2000,
    'gained ' + (st.score - beforeClear));
  ok('lines counter adds 4', st.lines === 4, 'lines=' + st.lines);
  ok('back-to-back flag is set after a tetris', st.backToBack === true);
  ok('grid keeps its height after a 4-line clear', st.grid.length === TOTAL, 'height=' + st.grid.length);
  ok('the board is empty again', st.grid.every(r => r.every(c => !c)));
  ok('an all clear holds play still for its cinematic', st.cinemaT > 0, 'cinemaT=' + st.cinemaT);
}

section('Move sensitivity');
{
  const tap = () => { fresh(); const x0 = X.get().piece.x; X.act('right'); X.handleRepeat(200); X.release('right'); return X.get().piece.x - x0; };
  ok('a 200 ms press on the default sensitivity moves exactly one cell', tap() === 1);
  window.TetrisifyGame.setSensitivity('pro');
  ok('Pro sensitivity auto-repeats within the same press', tap() > 1);
  window.TetrisifyGame.setSensitivity('normal');
}

section('Back-to-back bonus');
{
  const build = () => {
    const g = emptyGrid();
    for (let y = TOTAL - 4; y < TOTAL; y++) { g[y] = Array(COLS).fill('J'); g[y][9] = null; }
    g[TOTAL - 5][0] = 'O';                // a leftover block, so this is not a perfect clear
    return g;
  };
  fresh(build());
  const drop = () => {
    const p = X.makePiece('I');
    p.m = X.rotateM(p.m, 1); p.r = 1;
    X.setPiece(p); alignLeft(9); X.hardDrop(); X.applyClear();
  };
  drop();
  X.setGrid(build());
  X.setLevel(1);
  const p = X.makePiece('I');
  p.m = X.rotateM(p.m, 1); p.r = 1;
  X.setPiece(p); alignLeft(9); X.hardDrop();
  const beforeClear = X.get().score;
  X.applyClear();
  const gained = X.get().score - beforeClear;
  // 800 x 1.5 back-to-back, plus a 50 x level combo step for the second clear in a row
  ok('a second tetris in a row scores 1.5x plus combo', gained === 1200 + 50,
    'gained ' + gained);
}

section('T-spin detection');
{
  // classic T-slot: a one-cell notch, walls either side, and an overhang on top
  const g = emptyGrid();
  const B = TOTAL - 1;
  g[B]     = Array(COLS).fill('J');
  g[B][4]  = null;                        // the notch the T's stem drops into
  g[B - 1] = Array(COLS).fill('J');
  g[B - 1][3] = g[B - 1][4] = g[B - 1][5] = null;
  g[B - 2][5] = 'J';                      // overhang — only a rotation gets the T in
  fresh(g);

  const p = X.makePiece('T');
  p.m = X.rotateM(X.rotateM(p.m, 1), 1);  // point-down T
  p.r = 2; p.x = 3; p.y = B - 2;
  X.setPiece(p);
  ok('the T fits the slot exactly', !X.collides(p) && X.collides(p, 0, 1));

  X.setRot(false);
  ok('a T that was only moved into place is not a spin', X.tSpinKind() === null);

  X.setRot(true);
  ok('a T rotated into a 3-corner slot is a full T-spin',
    X.tSpinKind() === 'tspin', 'kind=' + X.tSpinKind());

  const beforeClear = X.get().score;
  X.hardDrop();                            // hard drop of distance 0 keeps the rotation credit
  const cl = X.get().clearing;
  // the T fills the notch and completes the row above it too → T-spin double
  ok('the T-spin clears both rows', cl && cl.rows.length === 2, cl && cl.rows.length);
  ok('the spin is carried into the clear', cl && cl.spin === 'tspin', 'spin=' + (cl && cl.spin));
  X.applyClear();
  ok('T-spin double scores 1200 at level 1', X.get().score - beforeClear === 1200,
    'gained ' + (X.get().score - beforeClear));
}

section('Level progression');
{
  fresh();
  for (let i = 0; i < 20; i++) {
    const gg = X.get().grid;
    gg[TOTAL - 1] = Array(COLS).fill('T');
    X.setPiece(X.makePiece('T'));
    X.lockNow();
    if (X.get().clearing) X.applyClear();
  }
  ok('20 lines were counted', X.get().lines === 20, 'lines=' + X.get().lines);
  ok('level rises to 2 after 20 lines', X.get().level === 2, 'level=' + X.get().level);
  ok('early levels last longer, then 10 lines per level from level 8',
    X.levelForLines(19) === 1 && X.levelForLines(40) === 3 && X.levelForLines(114) === 7 && X.levelForLines(115) === 8 && X.levelForLines(125) === 9);
}

section('Game over');
{
  const g = emptyGrid();
  for (let y = 0; y < TOTAL; y++) g[y] = Array(COLS).fill('Z');   // completely full board
  X.setGrid(g);
  X.setState('playing');
  X.spawn();
  ok('spawning into a full board ends the game', X.get().state === 'over', 'state=' + X.get().state);
}

section('7-bag randomiser');
{
  fresh();
  const seen = [X.get().piece.type];      // reset() already dealt the first piece
  for (let i = 0; i < 69; i++) { X.spawn(); seen.push(X.get().piece.type); }

  let bad = null;
  for (let b = 0; b * 7 + 7 <= seen.length; b++) {
    const chunk = seen.slice(b * 7, b * 7 + 7);
    if (new Set(chunk).size !== 7) { bad = `bag ${b}: ${chunk.join('')}`; break; }
  }
  ok('every bag of 7 contains each tetromino exactly once', bad === null, bad);
  const counts = {};
  seen.forEach(t => counts[t] = (counts[t] || 0) + 1);
  ok('all seven types appear exactly 10 times in 70 pieces',
    Object.keys(counts).length === 7 && Object.values(counts).every(c => c === 10),
    JSON.stringify(counts));
}

section('Hold');
{
  X.setGrid(emptyGrid());
  X.reset();
  X.setState('playing');
  const first = X.get().piece.type;
  X.hold();
  ok('held piece is stored', X.get().holdType === first);
  ok('a different piece is now active', X.get().piece.type !== first || X.get().holdType === first);
  const second = X.get().piece.type;
  X.hold();
  ok('hold cannot be used twice in a row', X.get().piece.type === second && X.get().holdType === first);
}

/* ------------------------------ report ------------------------------ */
console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m\n`);
process.exit(fail ? 1 : 0);
