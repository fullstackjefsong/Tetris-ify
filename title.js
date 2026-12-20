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

/* ---------- song chips ---------- */
const songsEl = $('tSongs');
const chips = [];
function buildSongs(){
  const a = A(); if (!a || !songsEl) return;
  // Shuffle comes first, like Auto among the remix styles
  for (const s of [null].concat(a.songs)){
    const id = s ? s.id : 'shuffle';
    const b = document.createElement('button');
    b.className = 't-song'; b.type = 'button'; b.dataset.id = id;
    b.innerHTML = '<b></b><span></span>';
    b._song = s;
    // hovering a song auditions it in the title remix; Shuffle stays on the title theme
    const aud = s ? id : null;
    b.addEventListener('pointerenter', () => hoverSong(aud));
    b.addEventListener('focus', () => hoverSong(aud));
    b.addEventListener('pointerleave', () => hoverSong(null));
    b.addEventListener('blur', () => hoverSong(null));
    b.addEventListener('click', () => { a.setSong(id); a.sfx('ui'); paintSongs(); });
    songsEl.appendChild(b); chips.push(b);
  }
  labelSongs();
  paintSongs();
}
function labelSongs(){
  for (const b of chips){
    const s = b._song;
    if (!s){
      b.firstChild.textContent = tr('song.shuffleChip', null, 'Shuffle');
      b.lastChild.textContent = '⤨';
      b.title = tr('song.shuffleTip', null, 'A different song every level');
      continue;
    }
    b.firstChild.textContent = I18N ? I18N.song(s) : s.name;
    b.lastChild.textContent = s.ru;
    b.title = tr('song.oneTip', null, 'Play this song');
  }
}
let songTimer;
function hoverSong(id){
  clearTimeout(songTimer);
  songTimer = setTimeout(() => { const a = A(); if (a && visible) a.auditionSong(id); }, id ? 140 : 260);
}
function paintSongs(){
  const a = A(), sel = a ? a.state().songSel : 'shuffle';
  for (const b of chips) b.classList[b.dataset.id === sel ? 'add' : 'remove']('sel');
}

/* ---------- remix cards ---------- */
const cardsEl = $('tCards');
const cards = [];
function buildCards(){
  const a = A(); if (!a) return;
  const items = [{ id: 'chain', colors: ['#67e8f9', '#f472b6'] }]
    .concat(a.styles.map(s => ({ id: s.id, style: s, colors: s.colors })));
  for (const it of items){
    const b = document.createElement('button');
    b.className = 't-card'; b.type = 'button'; b.dataset.id = it.id;
    b.style.setProperty('--c1', it.colors[0]); b.style.setProperty('--c2', it.colors[1]);
    b.innerHTML = '<b></b><span></span>';
    b._style = it.style;
    b.addEventListener('pointerenter', () => hover(it.id));
    b.addEventListener('focus', () => hover(it.id));
    b.addEventListener('pointerleave', () => hover(null));
    b.addEventListener('blur', () => hover(null));
    b.addEventListener('click', () => pick(it.id));
    cardsEl.appendChild(b); cards.push(b);
  }
  labelCards();
  paintCards();
}
function labelCards(){
  for (const b of cards){
    const s = b._style, l = s ? (I18N ? I18N.style(s) : s) : null;
    b.firstChild.textContent = l ? l.name : tr('t.auto', null, 'Auto remix');
    b.lastChild.textContent = l ? l.tag : tr('t.everyLevel', null, 'EVERY LEVEL');
    b.title = l ? tr('t.oneTip', null, 'Play only this remix') : tr('t.autoTip', null, 'A new remix every level');
  }
}
let hoverTimer;
function hover(id){
  clearTimeout(hoverTimer);
  // a short debounce so sweeping across cards doesn't restart music on every one
  hoverTimer = setTimeout(() => { const a = A(); if (a && visible) a.audition(id === 'chain' ? null : id); }, id ? 140 : 260);
}
function pick(id){
  const a = A(); if (!a) return;
  a.setSource(id); a.sfx('ui');
  paintCards();
}
function paintCards(){
  const a = A(), src = a ? a.state().source : 'chain';
  for (const b of cards) b.classList[b.dataset.id === src ? 'add' : 'remove']('sel');
}
let focusIdx = -1;
function moveCard(dir){
  if (!cards.length) return;
  if (focusIdx < 0){ const a = A(); focusIdx = Math.max(0, cards.findIndex(b => b.dataset.id === (a && a.state().source))); }
  else focusIdx = (focusIdx + dir + cards.length) % cards.length;
  cards[focusIdx].focus();
}

/* ---------- settings ---------- */
function paintSettings(){
  const g = G(); if (!g) return;
  for (const b of root.querySelectorAll('[data-fx]')) b.classList[b.dataset.fx === g.fxMode ? 'add' : 'remove']('on');
  for (const b of root.querySelectorAll('[data-vis]')) b.classList[b.dataset.vis === g.visuals ? 'add' : 'remove']('on');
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
$('tShake').addEventListener('click', () => {
  const g = G(); if (g){ g.setShake(!g.shake); paintSettings(); }
  const a = A(); if (a) a.sfx('ui');
});
for (const b of root.querySelectorAll('[data-lang]')) b.addEventListener('click', () => {
  if (I18N) I18N.set(b.dataset.lang);
  const a = A(); if (a) a.sfx('ui');
});
if (I18N) I18N.onChange(() => {
  labelCards(); labelSongs(); paintSettings(); paintStats();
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
  const a = A(); if (a){ a.unlock(); a.audition(null); a.auditionSong(null); }
  clearTimeout(hoverTimer);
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
  paintStats(); paintCards(); paintSongs(); paintSettings();
  focusIdx = -1;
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
  const onBtn = e.target && e.target.closest && e.target.closest('.t-card, .t-seg button, .t-toggle, .t-link');
  if (k === 'Enter' || k === ' '){
    if (onBtn) return;            // let the focused control handle it
    e.preventDefault(); play();
  } else if (k === 'ArrowRight' || k === 'ArrowLeft'){
    e.preventDefault(); moveCard(k === 'ArrowRight' ? 1 : -1);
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
}
function fit(){
  root.style.setProperty('--tz', Math.max(.72, Math.min(1.5, innerWidth / 1280, innerHeight / 820)).toFixed(3));
  sizeBg(); sizeWord();
}
window.addEventListener('resize', fit);

fit();
buildSongs(); buildCards(); paintStats(); paintSettings();
if (G()) G().titleUp(true);
startIntro();
requestAnimationFrame(loop);

window.TetrisifyTitle = { show, hide, play, skip: skipIntro, get visible(){ return visible; }, get phase(){ return phase; } };
})();
