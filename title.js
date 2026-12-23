/* Tetris-ify title screen: SONG Labs intro, block wordmark, remix cards, settings. */
(() => {
'use strict';
const root = document.getElementById('title');
if (!root) return;
const $ = id => document.getElementById(id);
const A = () => window.TetrisifyAudio;
const G = () => window.TetrisifyGame;
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

const COLORS = {
  I:['#22d3ee','#0891b2'], J:['#60a5fa','#2563eb'], L:['#fb923c','#ea580c'],
  O:['#fde047','#eab308'], S:['#4ade80','#16a34a'], T:['#c084fc','#9333ea'], Z:['#fb7185','#e11d48']
};
const SHAPES = {
  I:[[0,0],[1,0],[2,0],[3,0]], J:[[0,0],[0,1],[1,1],[2,1]], L:[[2,0],[0,1],[1,1],[2,1]],
  O:[[0,0],[1,0],[0,1],[1,1]], S:[[1,0],[2,0],[0,1],[1,1]], T:[[1,0],[0,1],[1,1],[2,1]], Z:[[0,0],[1,0],[1,1],[2,1]]
};
const TYPES = Object.keys(SHAPES);

/* ---------- phases: intro → docked → ready ---------- */
let phase = 'intro', t0 = performance.now(), visible = true, timers = [];
function setPhase(p){
  phase = p;
  root.classList.remove('intro', 'docked', 'ready');
  root.classList.add(p);
  if (p === 'ready') typeSub();
}
function startIntro(){
  timers.forEach(clearTimeout); timers = [];
  t0 = performance.now();
  setPhase('intro');
  const a = A();
  if (a) setTimeout(() => { if (phase !== 'ready' && a.state().ctx === 'running') a.sfx('intro'); }, 160);
  timers.push(setTimeout(() => setPhase('docked'), reduce ? 300 : 1300));
  timers.push(setTimeout(() => setPhase('ready'), reduce ? 600 : 2700));
}
function skipIntro(){
  if (phase === 'ready') return false;
  timers.forEach(clearTimeout); timers = [];
  t0 = performance.now() - 4000;           // wordmark lands immediately
  setPhase('ready');
  return true;
}

/* ---------- typewriter subtitle ---------- */
const I18N = window.TetrisifyI18n;
const tr = (k, v, en) => I18N ? I18N.t(k, v) : en;
const SUB = () => tr('t.sub', null, 'Stack the blocks. Remix the classic.');
let subTimer;
function typeSub(){
  clearInterval(subTimer);
  const el = $('tSub'), sub = SUB();
  if (reduce){ el.textContent = sub; return; }
  let i = 0; el.textContent = '';
  subTimer = setInterval(() => { el.textContent = sub.slice(0, ++i); if (i >= sub.length) clearInterval(subTimer); }, 38);
}

/* ---------- block wordmark ---------- */
const GLYPHS = {
  T:['#####','..#..','..#..','..#..','..#..'],
  E:['####','#...','###.','#...','####'],
  R:['###.','#..#','###.','#.#.','#..#'],
  I:['###','.#.','.#.','.#.','###'],
  S:['.###','#...','.##.','...#','###.'],
  '-':['...','...','###','...','...'],
  F:['####','#...','###.','#...','#...'],
  Y:['#...#','.#.#.','..#..','..#..','..#..']
};
const WORD = 'TETRIS-IFY', HEAD = 3;
const wordCells = [];
{
  let cx = 0;
  for (const ch of WORD){
    const g = GLYPHS[ch];
    for (let y = 0; y < 5; y++) for (let x = 0; x < g[y].length; x++)
      if (g[y][x] === '#') wordCells.push({ x: cx + x, y, d: Math.random() });
    cx += g[0].length + 1;
  }
}
const WCOLS = 49;
const wordCv = $('tWord'), wctx = wordCv.getContext('2d');
let ww = 0, wh = 0, wcell = 0;
const wordStops = () => soviet() ? ['#fff1cf', '#f2c14e', '#e0312b', '#a3000f'] : ['#67e8f9', '#818cf8', '#c084fc', '#f472b6'];
const soviet = () => document.documentElement.classList.contains('soviet');
function sizeWord(){
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  ww = wordCv.clientWidth || 800; wcell = ww / WCOLS; wh = wcell * (5 + HEAD);
  wordStill = false;
  wordCv.style.height = wh + 'px';
  wordCv.width = Math.round(ww * dpr); wordCv.height = Math.round(wh * dpr);
  wctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function rr(c, x, y, w, h, r){
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
const easeBack = p => { const c = 1.4, q = p - 1; return 1 + (c + 1) * q * q * q + c * q * q; };
let wordStill = false;
function drawWord(now){
  const el = now - t0;
  // only repaint while blocks are landing or the shine is passing; the filter on this canvas is costly
  const sp = ((el - 2200) % 5200) / 1100, shining = el > 2200 && sp >= 0 && sp <= 1;
  const landing = el < (reduce ? 0 : 900) + 650 + 160 + 560;
  if (!landing && !shining){ if (wordStill) return; wordStill = true; }
  else wordStill = false;
  wctx.clearRect(0, 0, ww, wh);
  const grad = wctx.createLinearGradient(0, 0, ww, 0);
  const stops = wordStops();
  stops.forEach((c, i) => grad.addColorStop(i / (stops.length - 1), c));
  const pad = wcell * .07, s = wcell - pad * 2, r = wcell * .2;
  const startAt = reduce ? 0 : 900;
  for (const c of wordCells){
    const delay = startAt + (c.x / WCOLS) * 650 + c.d * 160;
    let p = (el - delay) / 520;
    if (p <= 0) continue;
    p = Math.min(1, p);
    const off = (1 - easeBack(p)) * -(HEAD + 2) * wcell;
    const x = c.x * wcell + pad, y = (c.y + HEAD) * wcell + pad + off;
    wctx.globalAlpha = Math.min(1, p * 3);
    wctx.fillStyle = grad; rr(wctx, x, y, s, s, r); wctx.fill();
    wctx.globalAlpha = Math.min(1, p * 3) * .32; wctx.fillStyle = '#fff';
    rr(wctx, x + s * .14, y + s * .1, s * .72, s * .2, r * .5); wctx.fill();
  }
  wctx.globalAlpha = 1;
  // a light sweep across the letters every few seconds
  if (shining){
    const sx = -ww * .2 + sp * ww * 1.4;
    wctx.save();
    wctx.globalCompositeOperation = 'source-atop';
    const g = wctx.createLinearGradient(sx - wcell * 4, 0, sx + wcell * 4, wcell * 3);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    wctx.fillStyle = g; wctx.fillRect(0, 0, ww, wh);
    wctx.restore();
  }
}

/* ---------- background: parallax tetromino rain + spectrum ribbon ---------- */
const bg = $('tBg'), bctx = bg.getContext('2d');
let bw = 0, bh = 0;
let sprites = {};
function sprite(type){
  if (sprites[type]) return sprites[type];
  const S = 40, cv = document.createElement('canvas'), m = SHAPES[type];
  const w = Math.max(...m.map(p => p[0])) + 1, h = Math.max(...m.map(p => p[1])) + 1;
  cv.width = w * S; cv.height = h * S;
  const c = cv.getContext('2d'), g0 = G(), col = (g0 && g0.colors || COLORS)[type], sq = soviet();
  for (const [x, y] of m){
    const g = c.createLinearGradient(0, y * S, 0, y * S + S);
    g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
    c.fillStyle = g; rr(c, x * S + 2, y * S + 2, S - 4, S - 4, sq ? 1 : 8); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, x * S + 7, y * S + 6, S - 14, 7, sq ? 1 : 3); c.fill();
  }
  return (sprites[type] = cv);
}
const drops = [];
function seedDrops(){
  drops.length = 0;
  const n = Math.round(Math.min(36, Math.max(14, bw * bh / 52000)));
  for (let i = 0; i < n; i++) drops.push(newDrop(true));
  drops.sort((a, b) => a.z - b.z);
}
function newDrop(anywhere){
  const z = .25 + Math.random() * .75;
  return {
    type: TYPES[Math.floor(Math.random() * 7)], z,
    x: Math.random() * bw, y: anywhere ? Math.random() * bh : -120 - Math.random() * 200,
    v: 14 + 46 * z, rot: Math.random() * 6.28, vr: (Math.random() - .5) * .25 * (reduce ? 0 : 1),
    s: (10 + 22 * z) / 40
  };
}
function sizeBg(){
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  bw = root.clientWidth; bh = root.clientHeight;
  bg.width = Math.round(bw * dpr); bg.height = Math.round(bh * dpr);
  bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  seedDrops();
}
let beatV = 0;
function drawBg(now, dt){
  bctx.clearRect(0, 0, bw, bh);
  const a = A();
  const v = a && a.visual ? a.visual() : null;
  // pieces
  for (let i = 0; i < drops.length; i++){
    const d = drops[i];
    if (!reduce){ d.y += d.v * dt / 1000; d.rot += d.vr * dt / 1000; }
    if (d.y > bh + 120){ drops[i] = newDrop(false); drops[i].z = d.z; drops[i].v = d.v; drops[i].s = d.s; continue; }
    const sp = sprite(d.type);
    bctx.save();
    bctx.globalAlpha = .05 + .2 * d.z * d.z;
    bctx.translate(d.x, d.y); bctx.rotate(d.rot); bctx.scale(d.s, d.s);
    bctx.drawImage(sp, -sp.width / 2, -sp.height / 2);
    bctx.restore();
  }
  // spectrum ribbon across the lower third, mirrored so the bass sits in the middle
  const N = 64, base = bh * .78, amp = bh * .09;
  const pts = [];
  let energy = 0;
  for (let i = 0; i <= N; i++){
    const f = Math.abs(i / N - .5) * 2;
    let val;
    if (v && v.bins){
      const k = Math.min(v.bins.length - 1, Math.floor(Math.pow(f, 1.3) * v.bins.length * .7));
      val = v.bins[k] / 255 * (1 - f * f * .5); energy += val;
    } else val = .25 + .15 * Math.sin(f * 9 + now / 900) * Math.sin(f * 3.1 - now / 1400);
    pts.push(val);
  }
  energy /= N + 1;
  beatV += ((v ? Math.min(1, energy * 1.8) : 0) - beatV) * Math.min(1, dt / 120);
  root.style.setProperty('--beat', beatV.toFixed(3));
  const rib = soviet() ? ['224,49,43', '242,193,78', '255,241,207'] : ['103,232,249', '192,132,252', '244,114,182'];
  for (const [mul, alpha, width] of [[1, .55, 2], [-.6, .25, 1.2]]){
    const g = bctx.createLinearGradient(0, 0, bw, 0);
    g.addColorStop(0, `rgba(${rib[0]},0)`); g.addColorStop(.2, `rgba(${rib[0]},${alpha})`);
    g.addColorStop(.55, `rgba(${rib[1]},${alpha})`); g.addColorStop(.85, `rgba(${rib[2]},${alpha})`);
    g.addColorStop(1, `rgba(${rib[2]},0)`);
    bctx.strokeStyle = g; bctx.lineWidth = width;
    bctx.beginPath();
    for (let i = 0; i <= N; i++){
      const x = i / N * bw;
      const y = base - pts[i] * amp * mul * (1 + .3 * Math.sin(i * .7 + now / 600));
      i ? bctx.lineTo(x, y) : bctx.moveTo(x, y);
    }
    bctx.stroke();
  }
  // soft glow under the ribbon
  const gl = bctx.createRadialGradient(bw / 2, base, 0, bw / 2, base, Math.max(bw, bh) * .5);
  const gc = soviet() ? '224,49,43' : '167,139,250';
  gl.addColorStop(0, `rgba(${gc},${.06 + .1 * beatV})`); gl.addColorStop(1, `rgba(${gc},0)`);
  bctx.fillStyle = gl; bctx.fillRect(0, 0, bw, bh);
}

/* ---------- grain texture ---------- */
{
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), img = x.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4){
    const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  root.style.setProperty('--grain', `url(${c.toDataURL()})`);
}

/* ---------- jukebox: two spinning record reels (song, style) and a turntable that previews the pair ---------- */
const STEP = 22 * Math.PI / 180;           // angle between neighbouring records on a reel
const mod = (a, n) => ((a % n) + n) % n;
const SONG_COLORS = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#22d3ee', '#818cf8', '#e879f9', '#f472b6'];
const reels = [];
let activeReel = 0, lastTick = 0;
function detent(){
  const now = performance.now(), a = A();
  if (a && now - lastTick > 45){ lastTick = now; a.sfx('move'); }
}
function setActive(i){
  activeReel = i;
  reels.forEach((r, j) => r.el.classList.toggle('active', j === i));
}
function makeReel(el, kind, items, commit){
  const win = el.querySelector('.t-reel-win'), drum = el.querySelector('.t-drum'), spools = el.querySelectorAll('.t-spool');
  let N = 0;
  const r = { el, kind, items, pos: 0, target: 0, drag: null, shown: -1, committed: null, h: 0, acc: 0 };
  // (re)stock the reel, e.g. when another record is loaded
  r.fill = list => {
    drum.textContent = '';
    r.items = items = list; N = list.length; r.shown = -1;
    items.forEach((it, i) => {
      const b = document.createElement('div');
      b.className = 't-item'; b.dataset.id = it.id; b.dataset.i = i; b.setAttribute('role', 'option');
      b.style.setProperty('--c1', it.colors[0]); b.style.setProperty('--c2', it.colors[1]);
      b.innerHTML = '<i class="t-disc"></i><b></b><span></span>';
      drum.appendChild(b); it.el = b;
    });
  };
  r.fill(items);
  r.index = () => mod(Math.round(r.pos), N);
  r.item = () => items[r.index()];
  r.find = id => Math.max(0, items.findIndex(x => x.id === id));
  r.step = d => { r.target = Math.round(r.target) + d; };
  // shortest way round the reel to record i
  r.goTo = i => { const cur = Math.round(r.target); r.target = cur + mod(i - cur + N / 2, N) - N / 2; };
  r.jump = i => { r.pos = r.target = i; r.committed = items[i].id; r.render(true); };
  r.render = quiet => {
    const h = r.h || (r.h = items[0].el.offsetHeight || 34), R = h / (2 * Math.tan(STEP / 2));
    drum.style.transform = `translateZ(${-R}px)`;
    for (let i = 0; i < N; i++){
      const ang = (mod(i - r.pos + N / 2, N) - N / 2) * STEP, e = items[i].el, vis = Math.abs(ang) < 1.4;
      e.style.visibility = vis ? '' : 'hidden';
      if (!vis) continue;
      e.style.transform = `translateY(-50%) rotateX(${(-ang).toFixed(4)}rad) translateZ(${R.toFixed(1)}px)`;
      e.style.opacity = Math.max(0, Math.cos(ang) * 1.2 - .2).toFixed(3);
    }
    for (const s of spools) s.style.backgroundPositionY = (-r.pos * h * .5).toFixed(1) + 'px';
    const idx = r.index();
    if (idx !== r.shown){
      items.forEach((it, i) => { it.el.classList.toggle('on', i === idx); it.el.setAttribute('aria-selected', i === idx ? 'true' : 'false'); });
      if (r.shown >= 0 && !quiet) detent();
      r.shown = idx;
      paintDeck();
    }
  };
  r.update = dt => {
    if (r.drag){ r.render(); return; }
    const diff = r.target - r.pos;
    if (Math.abs(diff) > .001){ r.pos += diff * (1 - Math.exp(-dt / 70)); r.render(); return; }
    if (r.pos !== r.target){ r.pos = r.target; r.render(); }
    const id = r.item().id;
    if (id !== r.committed){ r.committed = id; commit(id); }
  };

  win.addEventListener('pointerdown', e => {
    if (e.button) return;
    win.setPointerCapture(e.pointerId);
    const now = performance.now();
    r.drag = { y: e.clientY, p: r.pos, ly: e.clientY, lt: now, v: 0, moved: 0, hit: e.target };
    setActive(reels.indexOf(r));
  });
  win.addEventListener('pointermove', e => {
    const d = r.drag; if (!d) return;
    const now = performance.now(), h = r.h || 34;
    d.moved = Math.max(d.moved, Math.abs(e.clientY - d.y));
    r.pos = d.p + (d.y - e.clientY) / h;
    d.v = d.v * .6 + (d.ly - e.clientY) / h / Math.max(1, now - d.lt) * 1000 * .4;
    d.ly = e.clientY; d.lt = now;
  });
  const release = () => {
    const d = r.drag; if (!d) return;
    r.drag = null;
    if (d.moved < 5){
      const it = d.hit && d.hit.closest && d.hit.closest('.t-item');
      if (it) r.goTo(+it.dataset.i); else r.target = Math.round(r.pos);
    } else r.target = Math.round(r.pos + Math.max(-8, Math.min(8, d.v * .18)));   // flick: coast a few records
  };
  win.addEventListener('pointerup', release);
  win.addEventListener('pointercancel', release);
  win.addEventListener('wheel', e => {
    e.preventDefault();
    setActive(reels.indexOf(r));
    r.acc += e.deltaY;
    if (Math.abs(r.acc) >= 40){ r.step(Math.sign(r.acc)); r.acc = 0; }
  }, { passive: false });
  el.addEventListener('focus', () => setActive(reels.indexOf(r)));
  reels.push(r);
  return r;
}

function labelReels(){
  if (reels.length < 2) return;
  for (const it of reels[0].items){
    const [b, s] = [it.el.children[1], it.el.children[2]];
    if (!it.song){ b.textContent = tr('song.shuffleChip', null, 'Shuffle'); s.textContent = tr('t.everyLevel', null, 'EVERY LEVEL'); }
    else { b.textContent = I18N ? I18N.song(it.song) : it.song.name; s.textContent = I18N ? I18N.songSub(it.song) : it.song.ru; }
  }
  for (const it of reels[1].items){
    const [b, s] = [it.el.children[1], it.el.children[2]], l = it.style ? (I18N ? I18N.style(it.style) : it.style) : null;
    b.textContent = l ? l.name : tr('t.auto', null, 'Auto remix');
    s.textContent = l ? l.tag : tr('t.everyLevel', null, 'EVERY LEVEL');
  }
  paintCrate();
  paintDeck();
}
const songItems = a => [{ id: 'shuffle', colors: ['#fbbf24', '#f472b6'] }]
  .concat(a.songs.map((s, i) => ({ id: s.id, song: s, colors: [SONG_COLORS[i % SONG_COLORS.length], SONG_COLORS[(i + 3) % SONG_COLORS.length]] })));
function buildReels(){
  const a = A(); if (!a || !$('tSongReel')) return;
  const styles = [{ id: 'chain', colors: ['#67e8f9', '#f472b6'] }]
    .concat(a.styles.map(s => ({ id: s.id, style: s, colors: s.colors })));
  makeReel($('tSongReel'), 'song', songItems(a), id => { a.setSong(id); onCommit('song'); });
  makeReel($('tStyleReel'), 'style', styles, id => { a.setSource(id); onCommit('style'); });
  buildCrate();
  labelReels();
  syncReels();
  setActive(0);
  // a record loaded from the game sidebar restocks the song reel too
  if (a.onRecord) a.onRecord(() => { restock(); });
}
/* ---------- record crate: pick which record the jukebox plays from ---------- */
// cover art for each record's jacket (100×100 SVG); grain + ring wear make it read as printed card
const onion = (cx, y, w, h) => `M${cx - w * .3} ${y + h}C${cx - w * .78} ${y + h * .68} ${cx - w * .3} ${y + h * .3} ${cx} ${y}C${cx + w * .3} ${y + h * .3} ${cx + w * .78} ${y + h * .68} ${cx + w * .3} ${y + h}Z`;
const jacketFx = id => `<filter id="${id}g"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/>` +
  `<feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .7 0 0 0 -.28"/></filter>`;
const jacketWear = (id, ink) => `<circle cx="50" cy="50" r="43" fill="none" stroke="${ink}" stroke-width="6" opacity=".07"/>` +
  `<rect width="100" height="100" filter="url(#${id}g)"/>`;
const COVERS = {
  russian: () => {
    const domes = [[29, 55, 11], [40, 49, 9], [60, 49, 9], [71, 55, 11]].map(([x, y, w]) =>
      `<rect x="${x - w * .3}" y="${y + 11}" width="${w * .6}" height="${70 - y - 11}"/><path d="${onion(x, y, w, 11)}"/>` +
      `<path d="M${x} ${y - 4}V${y}M${x - 1.6} ${y - 2.6}H${x + 1.6}" stroke="#e8c46a" stroke-width=".7"/>`).join('');
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs>
      <radialGradient id="rcR" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="#d42a38"/><stop offset="1" stop-color="#4e050e"/></radialGradient>
      <linearGradient id="rcG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dd92"/><stop offset="1" stop-color="#b8892f"/></linearGradient>${jacketFx('rc')}</defs>
      <rect width="100" height="100" fill="url(#rcR)"/>
      <rect x="5" y="5" width="90" height="90" fill="none" stroke="#e8c46a" stroke-width="1.3"/>
      <rect x="7.6" y="7.6" width="84.8" height="84.8" fill="none" stroke="#e8c46a" stroke-width=".45"/>
      <g font-family="Georgia,'Times New Roman',serif" fill="#f6e2a6" text-anchor="middle">
        <text x="50" y="17.5" font-size="7" letter-spacing=".6">РУССКИЕ</text>
        <text x="50" y="25.5" font-size="7" letter-spacing=".6">НАРОДНЫЕ</text>
        <text x="50" y="36" font-size="10.5" font-weight="700" letter-spacing="1.2">ПЕСНИ</text></g>
      <g fill="url(#rcG)">${domes}<path d="M46 70V54L50 41L54 54V70Z"/><rect x="18" y="70" width="64" height="15"/>
        <path d="M50 37.5V41M48.4 38.8H51.6" stroke="#e8c46a" stroke-width=".7"/></g>
      <g fill="#7a0b16">${[24, 33, 42, 54, 63, 72].map(x => `<path d="M${x} 85V78a2 2 0 0 1 4 0V85Z"/>`).join('')}</g>
      <text x="50" y="92" font-family="Georgia,serif" font-size="4.2" fill="#e8c46a" text-anchor="middle" letter-spacing="1.4">МЕЛОДИЯ</text>
      ${jacketWear('rc', '#fff')}</svg>`;
  },
  chinese: () => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs>
      <linearGradient id="ccP" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4ead3"/><stop offset="1" stop-color="#dccaa3"/></linearGradient>
      <linearGradient id="ccF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f7a78"/><stop offset="1" stop-color="#6f7a78" stop-opacity="0"/></linearGradient>
      <linearGradient id="ccN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f2726"/><stop offset=".8" stop-color="#1f2726" stop-opacity=".15"/></linearGradient>${jacketFx('cc')}</defs>
      <rect width="100" height="100" fill="url(#ccP)"/>
      <circle cx="31" cy="31" r="11" fill="#c0392b" opacity=".92"/>
      <path d="M0 66C9 55 16 47 25 53C32 57 38 38 50 43C60 47 66 59 76 54C84 50 92 56 100 52V100H0Z" fill="url(#ccF)" opacity=".75"/>
      <path d="M0 80C8 70 15 63 24 70C31 76 40 58 52 66C62 72 70 64 80 71C88 76 94 72 100 75V100H0Z" fill="url(#ccN)"/>
      <g stroke="#2a3231" stroke-width=".5" opacity=".45"><path d="M10 88H30M38 91H62M68 87H86"/></g>
      <path d="M44 85L55 85L53 87.5H46Z" fill="#1f2726"/><path d="M49.5 85V79" stroke="#1f2726" stroke-width=".5"/>
      <g font-family="'STKaiti','KaiTi','Kaiti SC','Kaiti TC',serif" font-size="11.5" fill="#1a1a1a" text-anchor="middle">
        <text x="85" y="19">中</text><text x="85" y="32">国</text><text x="85" y="45">旋</text><text x="85" y="58">律</text></g>
      <rect x="79.5" y="63" width="11" height="11" rx="1" fill="#b3261e"/>
      <text x="85" y="71.3" font-family="'STKaiti','KaiTi',serif" font-size="7.5" fill="#f4ead3" text-anchor="middle">曲</text>
      <text x="8" y="12" font-family="Georgia,serif" font-size="4.2" fill="#5b4a34" letter-spacing="1">CHINESE MELODIES</text>
      ${jacketWear('cc', '#5b4a34')}</svg>`
};
function buildCrate(){
  const a = A(), crate = $('tCrate'); if (!crate || !a.records) return;
  crate.textContent = '';
  for (const rec of a.records){
    const b = document.createElement('button');
    b.type = 'button'; b.className = 't-sleeve'; b.dataset.record = rec.id; b.setAttribute('role', 'radio');
    b.style.setProperty('--c1', rec.colors[0]); b.style.setProperty('--c2', rec.colors[1]);
    const art = COVERS[rec.id] ? COVERS[rec.id]() : '';
    b.innerHTML = '<i class="t-sl-disc" aria-hidden="true"><i class="t-sl-vinyl"></i></i><i class="t-sl-art" aria-hidden="true">' + art + '</i><span></span>';
    b.addEventListener('click', e => { e.stopPropagation(); pickRecord(rec.id); });
    crate.appendChild(b);
  }
}
function pickRecord(id){
  const a = A(); if (!a || a.state().record === id) return;
  a.sfx('ui');
  a.setRecord(id);   // fires onRecord → restock
}
function restock(){
  const a = A(); if (!a || reels.length < 2) return;
  reels[0].fill(songItems(a));
  reels[0].h = 0;
  labelReels();
  reels[0].jump(reels[0].find(a.state().songSel));
  if (deck.on){ resolve('song'); a.auditionSong(deck.song); }
  paintCrate(); paintDeck();
}
function paintCrate(){
  const a = A(), crate = $('tCrate'); if (!crate || !a) return;
  const cur = a.state().record;
  for (const b of crate.children){
    const rec = a.records.find(r => r.id === b.dataset.record), on = rec.id === cur;
    b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    b.lastChild.textContent = I18N ? I18N.record(rec) : rec.name;
  }
}
// line the reels up with the saved choices (the sidebar can change them during a game)
function syncReels(){
  const a = A(); if (!a || reels.length < 2) return;
  const s = a.state();
  if (reels[0].items.length !== a.songs.length + 1 || reels[0].items.some((it, i) => i && it.id !== a.songs[i - 1].id)) restock();
  reels[0].jump(reels[0].find(s.songSel));
  reels[1].jump(reels[1].find(s.source === 'off' ? 'chain' : s.source));
}

const deck = { on: false, song: null, style: null };
const pickOther = (list, prev) => { const c = list.filter(x => x.id !== prev); return c[Math.floor(Math.random() * c.length)].id; };
// Shuffle and Auto preview a random song / style, so spinning the turntable again is a new surprise
function resolve(kind){
  const a = A(), s = reels[0].item(), y = reels[1].item();
  if (kind !== 'style') deck.song = s.song ? s.song.id : pickOther(a.songs, deck.song);
  if (kind !== 'song') deck.style = y.style ? y.style.id : pickOther(a.styles, deck.style);
}
function onCommit(kind){
  if (!deck.on) return;
  const a = A(); resolve(kind);
  a.audition(deck.style); a.auditionSong(deck.song);
  paintDeck();
}
function jukeStart(){
  const a = A(); if (!a || reels.length < 2) return;
  deck.on = true; resolve();
  a.unlock(); a.sfx('ui'); a.audition(deck.style); a.auditionSong(deck.song);
  paintDeck();
}
function jukeStop(quiet){
  const was = deck.on;
  deck.on = false;
  const a = A();
  if (a && was && !quiet){ a.sfx('ui'); a.audition(null); a.auditionSong(null); }
  paintDeck();
}
function toggleJuke(){ deck.on ? jukeStop() : jukeStart(); }
function paintDeck(){
  if (reels.length < 2) return;
  const a = A(), s = reels[0].item(), y = reels[1].item(), v = $('tVinyl');
  v.style.setProperty('--c1', y.colors[0]); v.style.setProperty('--c2', y.colors[1]);
  $('tVSong').textContent = s.el.children[1].textContent;
  $('tVStyle').textContent = y.el.children[1].textContent;
  const rec = a && a.records && a.records.find(r => r.id === a.state().record);
  if ($('tVRec')) $('tVRec').textContent = rec ? (I18N ? I18N.record(rec) : rec.name) : '';
  root.classList.toggle('juke-on', deck.on);
  const btn = $('tJukeBtn');
  btn.setAttribute('aria-pressed', deck.on ? 'true' : 'false');
  btn.firstChild.textContent = deck.on ? '■' : '▶';
  btn.lastChild.textContent = deck.on ? tr('juke.stop', null, 'Stop') : tr('juke.play', null, 'Preview');
  let now = tr('juke.hint', null, 'Spin the reels, then preview the pair');
  if (deck.on && a){
    const so = a.songs.find(x => x.id === deck.song), st = a.styles.find(x => x.id === deck.style);
    if (so && st) now = '♪ ' + (I18N ? I18N.song(so) : so.name) + ' · ' + (I18N ? I18N.style(st) : st).name;
  }
  $('tNow').textContent = now;
}
$('tJukeBtn').addEventListener('click', e => { e.stopPropagation(); toggleJuke(); });

/* ---------- settings ---------- */
function paintSettings(){
  const g = G(); if (!g) return;
  for (const b of root.querySelectorAll('[data-fx]')) b.classList[b.dataset.fx === g.fxMode ? 'add' : 'remove']('on');
  for (const b of root.querySelectorAll('[data-vis]')) b.classList[b.dataset.vis === g.visuals ? 'add' : 'remove']('on');
  for (const b of root.querySelectorAll('[data-sens]')) b.classList[b.dataset.sens === g.sensitivity ? 'add' : 'remove']('on');
  const s = $('tShake');
  s.classList[g.shake ? 'add' : 'remove']('on'); s.textContent = g.shake ? tr('on', null, 'On') : tr('off', null, 'Off');
  s.setAttribute('aria-pressed', g.shake ? 'true' : 'false');
}
$('tSettingsBtn').addEventListener('click', () => {
  const p = $('tSettings'), open = !p.classList.contains('open');
  p.classList[open ? 'add' : 'remove']('open');
  $('tSettingsBtn').setAttribute('aria-expanded', open ? 'true' : 'false');
  const a = A(); if (a) a.sfx('ui');
});
for (const b of root.querySelectorAll('[data-fx]')) b.addEventListener('click', () => {
  const g = G(); if (g){ g.setFx(b.dataset.fx); paintSettings(); }
  const a = A(); if (a) a.sfx('ui');
});
for (const b of root.querySelectorAll('[data-vis]')) b.addEventListener('click', () => {
  const g = G(); if (g){ g.setVisuals(b.dataset.vis); sprites = {}; wordStill = false; paintSettings(); }
  const a = A(); if (a) a.sfx('ui');
});
for (const b of root.querySelectorAll('[data-sens]')) b.addEventListener('click', () => {
  const g = G(); if (g){ g.setSensitivity(b.dataset.sens); paintSettings(); }
  const a = A(); if (a) a.sfx('ui');
});
$('tShake').addEventListener('click', () => {
  const g = G(); if (g){ g.setShake(!g.shake); paintSettings(); }
  const a = A(); if (a) a.sfx('ui');
});
for (const b of root.querySelectorAll('[data-lang]')) b.addEventListener('click', () => {
  if (I18N) I18N.set(b.dataset.lang);
  const a = A(); if (a) a.sfx('ui');
});
if (I18N) I18N.onChange(() => {
  labelReels(); paintSettings(); paintStats();
  clearInterval(subTimer); $('tSub').textContent = SUB();
});

/* ---------- stats ---------- */
function paintStats(){
  const best = +(localStorage.getItem('tetris-best') || 0);
  $('tBest').textContent = best.toLocaleString();
  let last = null;
  try { last = JSON.parse(localStorage.getItem('tetrisify-last') || 'null'); } catch (e){}
  $('tLast').innerHTML = last ? tr('t.lastRun', { score: (+last.score).toLocaleString(), level: +last.level, lines: +last.lines },
    `Last run <b>${(+last.score).toLocaleString()}</b> · L${+last.level} · ${+last.lines} lines`) : '';
}

/* ---------- play / show / hide ---------- */
function play(){
  if (!visible) return;
  jukeStop(true);
  const a = A(); if (a){ a.unlock(); a.audition(null); a.auditionSong(null); }
  hide();
  if (G()) G().play();
}
function hide(){
  visible = false;
  root.classList.add('hide'); root.setAttribute('aria-hidden', 'true');
  if (G()) G().titleUp(false);
}
function show(){
  visible = true;
  root.classList.remove('hide'); root.removeAttribute('aria-hidden');
  if (G()) G().titleUp(true);
  paintStats(); syncReels(); setActive(0); jukeStop(true); paintSettings();
  last = performance.now();
  startIntro();
  skipIntro();                     // coming back from a game: skip straight to the menu
  requestAnimationFrame(loop);
}
$('tPlay').addEventListener('click', e => { e.stopPropagation(); play(); });

// title owns the keyboard while visible
window.addEventListener('keydown', e => {
  if (!visible) return;
  const k = e.key;
  if (k === 'm' || k === 'M' || k === 'n' || k === 'N' || k === 'Tab' || k === 'F11' || k === 'F12') return;
  e.stopImmediatePropagation();
  const a = A(); if (a) a.unlock();
  if (skipIntro()){ e.preventDefault(); return; }
  const onBtn = e.target && e.target.closest && e.target.closest('.t-seg button, .t-toggle, .t-link, .t-juke-btn, .t-sleeve');
  if (k === 'Enter' || k === ' '){
    if (onBtn) return;            // let the focused control handle it
    e.preventDefault(); play();
  } else if (k === 'ArrowUp' || k === 'ArrowDown'){
    e.preventDefault(); if (reels[activeReel]) reels[activeReel].step(k === 'ArrowDown' ? 1 : -1);
  } else if (k === 'ArrowRight' || k === 'ArrowLeft'){
    e.preventDefault(); setActive(k === 'ArrowRight' ? 1 : 0);
  } else if (k === 'j' || k === 'J'){
    e.preventDefault(); toggleJuke();
  } else if (k === 'Escape'){
    const p = $('tSettings');
    if (p.classList.contains('open')){ p.classList.remove('open'); $('tSettingsBtn').setAttribute('aria-expanded', 'false'); }
  }
}, true);
root.addEventListener('pointerdown', () => { const a = A(); if (a) a.unlock(); if (phase !== 'ready') skipIntro(); });

/* ---------- loop ---------- */
let last = performance.now();
function loop(now){
  if (!visible) return;
  requestAnimationFrame(loop);
  const dt = Math.min(100, now - last); last = now;
  if (document.hidden) return;
  drawBg(now, dt);
  drawWord(now);
  for (const r of reels) r.update(dt);
}
function fit(){
  root.style.setProperty('--tz', Math.max(.72, Math.min(1.5, innerWidth / 1280, innerHeight / 820)).toFixed(3));
  sizeBg(); sizeWord();
  for (const r of reels){ r.h = 0; r.render(true); }
}
window.addEventListener('resize', fit);

fit();
buildReels(); paintStats(); paintSettings();
if (G()) G().titleUp(true);
startIntro();
requestAnimationFrame(loop);

window.TetrisifyTitle = { show, hide, play, skip: skipIntro, get visible(){ return visible; }, get phase(){ return phase; },
  get reels(){ return reels.map(r => r.item().id); }, get jukebox(){ return { ...deck }; } };
})();
