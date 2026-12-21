/* Tetris-ify Soviet retro backdrop: Red Square as a 1930s-50s propaganda poster at dusk. The Historical Museum, the Kremlin wall
   with its swallowtail merlons, Lenin's Mausoleum, the Senate dome flying the red flag, Spasskaya
   Tower with its ruby star and a working clock, and St. Basil's onion domes, under constructivist
   sunburst wedges and sweeping searchlights from the star, a gold rim light on the silhouettes, a
   perspective cobblestone square, and a halftone + paper-grain print finish. Big clears fire a fireworks salute (салют). Canvas 2D: the buildings are
   drawn once per resize; the sky, star, clock, flag and fireworks at ~30 fps. */
(() => {
'use strict';

const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv = document.createElement('canvas');
cv.id = 'ussr'; cv.setAttribute('aria-hidden', 'true');
document.body.prepend(cv);
const ctx = cv.getContext('2d');
const city = document.createElement('canvas'), cc = city.getContext('2d');
const paper = document.createElement('canvas'), pc = paper.getContext('2d');

const RED = '#c8102e', GOLD = '#f2c14e';
let on = false, W = 0, H = 0, dpr = 1, u = 1, raf = 0, lastDraw = 0, last = 0;
let danger = false, beat = 0, skyG = null;
let star = { x: 0, y: 0, r: 0 }, clock = { x: 0, y: 0, r: 0 }, flag = { x: 0, y: 0, w: 0, h: 0 };
const sky = [], sparks = [];

function starPath(c, x, y, r, rot = -Math.PI / 2){
  c.beginPath();
  for (let i = 0; i < 10; i++){
    const a = rot + i * Math.PI / 5, rr = i % 2 ? r * .42 : r;
    c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
}
const lit = (c, y0, y1, top, bottom) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, top); g.addColorStop(1, bottom); return g; };
function tent(c, x, base, w, h, fill){
  c.fillStyle = fill; c.beginPath(); c.moveTo(x - w / 2, base); c.lineTo(x, base - h); c.lineTo(x + w / 2, base); c.closePath(); c.fill();
}
function onion(c, x, base, r, a, b){
  c.save();
  c.beginPath();
  c.moveTo(x - r * .72, base);
  c.bezierCurveTo(x - r * 1.4, base - r * .9, x - r * .85, base - r * 1.7, x, base - r * 2.7);
  c.bezierCurveTo(x + r * .85, base - r * 1.7, x + r * 1.4, base - r * .9, x + r * .72, base);
  c.closePath();
  c.fillStyle = a; c.fill();
  c.clip();
  // the twisted stripes of St. Basil's domes
  c.strokeStyle = b; c.lineWidth = r * .38;
  for (let k = -4; k <= 4; k++){
    c.beginPath(); c.moveTo(x + k * r * .7 - r, base + r * .2);
    c.quadraticCurveTo(x + k * r * .7, base - r * 1.2, x + k * r * .7 + r * .9, base - r * 2.8); c.stroke();
  }
  const sh = c.createLinearGradient(x - r * 1.4, 0, x + r * 1.4, 0);
  sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(.45, 'rgba(255,230,190,.12)'); sh.addColorStop(1, 'rgba(0,0,0,.55)');
  c.fillStyle = sh; c.fillRect(x - r * 1.5, base - r * 3, r * 3, r * 3.2);
  c.restore();
  c.strokeStyle = GOLD; c.lineWidth = Math.max(1, r * .09);
  c.beginPath(); c.moveTo(x, base - r * 2.7); c.lineTo(x, base - r * 3.5); c.moveTo(x - r * .3, base - r * 3.2); c.lineTo(x + r * .3, base - r * 3.2); c.stroke();
}

function buildCity(){
  const c = cc, G = Math.round(H * .9);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  u = Math.min(H / 100, W / 105);
  const brick = (top, bottom = G) => lit(c, top, bottom, '#3a0e0b', '#5c1912');

  // Kremlin wall, swallowtail merlons
  const wallTop = G - 10 * u, wx0 = W * .2, wx1 = W * .8;
  c.fillStyle = brick(wallTop - 2 * u); c.fillRect(wx0, wallTop, wx1 - wx0, 10 * u);
  for (let x = wx0; x < wx1 - u; x += 2.6 * u){
    c.beginPath();
    c.moveTo(x, wallTop); c.lineTo(x, wallTop - 2.3 * u); c.lineTo(x + .85 * u, wallTop - 1.4 * u);
    c.lineTo(x + 1.7 * u, wallTop - 2.3 * u); c.lineTo(x + 1.7 * u, wallTop); c.closePath(); c.fill();
  }

  // Senate dome behind the wall, with the flagpole
  const sx = W * .33;
  c.fillStyle = '#2c2a22'; c.fillRect(sx - 4.5 * u, G - 16 * u, 9 * u, 6 * u);
  c.fillStyle = lit(c, G - 21 * u, G - 16 * u, '#2f5545', '#1b3329');
  c.beginPath(); c.ellipse(sx, G - 16 * u, 5.5 * u, 4.6 * u, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#2c2a22'; c.fillRect(sx - .8 * u, G - 22.6 * u, 1.6 * u, 2.2 * u);
  c.strokeStyle = '#9a8a6a'; c.lineWidth = Math.max(1, .25 * u);
  c.beginPath(); c.moveTo(sx, G - 22.6 * u); c.lineTo(sx, G - 32 * u); c.stroke();
  flag = { x: sx + .1 * u, y: G - 32 * u, w: 9 * u, h: 5.4 * u };

  // Historical Museum: red brick with tented towers and lit windows
  const mx = W * .1;
  c.fillStyle = brick(G - 17 * u); c.fillRect(mx - 15 * u, G - 17 * u, 30 * u, 17 * u);
  for (const [dx, h, w] of [[-13, 25, 3.4], [-6, 30, 4.2], [6, 30, 4.2], [13, 25, 3.4]]){
    const tx = mx + dx * u;
    c.fillStyle = brick(G - h * u); c.fillRect(tx - w / 2 * u, G - h * u, w * u, (h - 17) * u + 1);
    tent(c, tx, G - h * u + 1, (w + .6) * u, 7 * u, '#2a1310');
    c.strokeStyle = GOLD; c.lineWidth = Math.max(1, .18 * u);
    c.beginPath(); c.moveTo(tx, G - (h + 7) * u); c.lineTo(tx, G - (h + 9) * u); c.stroke();
  }
  c.fillStyle = 'rgba(255,200,110,.55)';
  for (let r = 0; r < 3; r++) for (let k = -6; k <= 6; k++)
    if ((r * 7 + k * 3) % 5) c.fillRect(mx + k * 2.1 * u - .45 * u, G - (14 - r * 4.4) * u, .9 * u, 1.8 * u);

  // Lenin's Mausoleum: stepped red granite and black labradorite
  const lx = W * .37;
  const tiers = [[30, 3.5, '#4a1714'], [23, 3, '#141010'], [17, 3, '#4a1714'], [12, 2.6, '#141010'], [8, 2.4, '#4a1714']];
  let y = G;
  for (const [w, h, col] of tiers){ c.fillStyle = col; c.fillRect(lx - w / 2 * u, y - h * u, w * u, h * u); y -= h * u; }
  c.fillStyle = '#d23a26'; c.font = `700 ${(1.9 * u).toFixed(1)}px Bahnschrift, "Arial Narrow", Arial, sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('ЛЕНИН', lx, G - 5 * u);

  // Spasskaya Tower
  const px = W * .68;
  c.fillStyle = brick(G - 24 * u); c.fillRect(px - 5.5 * u, G - 24 * u, 11 * u, 24 * u);
  c.fillStyle = brick(G - 29 * u, G - 24 * u); c.fillRect(px - 4.5 * u, G - 29 * u, 9 * u, 5 * u);
  for (const dx of [-4.5, 4.5]){
    tent(c, px + dx * u, G - 24 * u, 1.8 * u, 3.4 * u, '#e9dcc0');
    tent(c, px + dx * .78 * u, G - 29 * u, 1.4 * u, 2.6 * u, '#e9dcc0');
  }
  c.fillStyle = '#e9dcc0'; c.fillRect(px - 3.3 * u, G - 33 * u, 6.6 * u, 4 * u);
  c.fillStyle = brick(G - 36 * u, G - 33 * u); c.fillRect(px - 2.3 * u, G - 36 * u, 4.6 * u, 3 * u);
  c.fillStyle = 'rgba(255,200,110,.6)'; c.fillRect(px - .5 * u, G - 35.4 * u, u, 1.9 * u);
  tent(c, px, G - 36 * u + 1, 5 * u, 11 * u, '#23463a');
  clock = { x: px, y: G - 19.5 * u, r: 3.2 * u };
  c.fillStyle = '#16202a'; c.beginPath(); c.arc(clock.x, clock.y, clock.r, 0, 7); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = Math.max(1, .35 * u); c.stroke();
  c.fillStyle = GOLD;
  for (let i = 0; i < 12; i++){
    const a = i * Math.PI / 6;
    c.beginPath(); c.arc(clock.x + Math.cos(a) * clock.r * .78, clock.y + Math.sin(a) * clock.r * .78, Math.max(.6, .22 * u), 0, 7); c.fill();
  }
  star = { x: px, y: G - 49.4 * u, r: 2.5 * u };

  // St. Basil's Cathedral
  const bx = W * .9;
  c.fillStyle = brick(G - 9 * u); c.fillRect(bx - 17 * u, G - 9 * u, 34 * u, 9 * u);
  c.fillStyle = 'rgba(255,200,110,.35)';
  for (let k = -7; k <= 7; k += 2) c.fillRect(bx + k * 2 * u - .5 * u, G - 6.5 * u, u, 2.4 * u);
  c.fillStyle = brick(G - 22 * u); c.fillRect(bx - 3 * u, G - 22 * u, 6 * u, 13 * u);
  tent(c, bx, G - 22 * u + 1, 7 * u, 13 * u, '#3a2a20');
  c.strokeStyle = 'rgba(242,193,78,.35)'; c.lineWidth = Math.max(1, .15 * u);
  for (let k = 1; k < 5; k++){ const yy = G - (22 + k * 2.6) * u, hw = 3.5 * u * (1 - k * 2.6 / 13); c.beginPath(); c.moveTo(bx - hw, yy); c.lineTo(bx + hw, yy); c.stroke(); }
  onion(c, bx, G - 35 * u, 1.1 * u, GOLD, '#b88a22');
  for (const [dx, top, r, a, b] of [
    [-13, 17, 3.1, '#c8341f', '#2f7d4f'], [13, 17, 3.1, '#2f7d4f', '#e0b23a'],
    [-7.5, 22, 2.7, '#e0b23a', '#2f7d4f'], [7.5, 22, 2.7, '#2f6fa8', '#efe2c0'], [0, 15, 2.4, '#2f7d4f', '#c8341f']
  ]){
    const dx2 = bx + dx * u;
    c.fillStyle = brick(G - top * u, G - 9 * u); c.fillRect(dx2 - r * .7 * u, G - top * u, r * 1.4 * u, (top - 9) * u + 1);
    onion(c, dx2, G - top * u, r * u, a, b);
  }

  // gold rim light: a tinted copy of the skyline peeks out up-left behind the silhouettes
  const rim = document.createElement('canvas'); rim.width = city.width; rim.height = city.height;
  const rc = rim.getContext('2d');
  rc.drawImage(city, 0, 0); rc.globalCompositeOperation = 'source-in';
  rc.fillStyle = 'rgba(255,200,120,.9)'; rc.fillRect(0, 0, rim.width, rim.height);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-over';
  c.drawImage(rim, -.35 * u * dpr, -.35 * u * dpr); c.restore();

  // the square: cobbles in perspective, converging on the Spasskaya star
  c.fillStyle = lit(c, G, H, '#3a120c', '#120504'); c.fillRect(0, G, W, H - G);
  c.fillStyle = 'rgba(255,200,120,.35)'; c.fillRect(0, G, W, Math.max(1, .25 * u));
  c.strokeStyle = 'rgba(242,193,78,.1)'; c.lineWidth = 1;
  c.beginPath();
  for (let k = -30; k <= 30; k++){ c.moveTo(px + k * .6 * u, G); c.lineTo(px + k * 9 * u, H); }
  for (let i = 1; i <= 9; i++){ const yy = G + (H - G) * Math.pow(i / 9, 1.8); c.moveTo(0, yy); c.lineTo(W, yy); }
  c.stroke();
}

// print finish: halftone dots heavier at the top, paper grain, and a vignette (drawn once per resize)
function buildPaper(){
  paper.width = Math.max(2, Math.round(W)); paper.height = Math.max(2, Math.round(H));
  const c = pc;
  c.clearRect(0, 0, W, H);
  const step = 7;
  c.fillStyle = 'rgba(30,4,4,.22)';
  for (let y = 0; y < H * .62; y += step){
    const r = 1.9 * (1 - y / (H * .62));
    if (r < .25) break;
    c.beginPath();
    for (let x = (y / step) % 2 ? step / 2 : 0; x < W; x += step){ c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.283); }
    c.fill();
  }
  const t = document.createElement('canvas'); t.width = t.height = 128;
  const tc = t.getContext('2d'), img = tc.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4){
    img.data[i] = 255; img.data[i + 1] = 236; img.data[i + 2] = 200; img.data[i + 3] = Math.random() * 23;
  }
  tc.putImageData(img, 0, 0);
  c.fillStyle = c.createPattern(t, 'repeat'); c.fillRect(0, 0, W, H);
  const v = c.createRadialGradient(W / 2, H * .55, Math.min(W, H) * .35, W / 2, H * .55, Math.hypot(W, H) * .6);
  v.addColorStop(0, 'rgba(10,2,2,0)'); v.addColorStop(1, 'rgba(10,2,2,.6)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
}
function size(){
  dpr = Math.min(1.5, window.devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  for (const c of [cv, city]){ c.width = Math.max(2, Math.round(W * dpr)); c.height = Math.max(2, Math.round(H * dpr)); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  skyG = ctx.createLinearGradient(0, 0, 0, H);
  skyG.addColorStop(0, '#1a0405'); skyG.addColorStop(.38, '#5a0f10'); skyG.addColorStop(.66, '#a8321c');
  skyG.addColorStop(.8, '#d9823a'); skyG.addColorStop(.9, '#f0cf96'); skyG.addColorStop(1, '#f0cf96');
  sky.length = 0;
  const n = Math.round(W * H / 90000);
  for (let i = 0; i < n; i++) sky.push({ x: Math.random() * W, y: Math.random() * H * .3, r: Math.random() * 1.1 + .3, p: Math.random() * 6.28 });
  buildCity(); buildPaper();
}

function salute(x, y){
  const cols = ['#ffd76a', '#ff4a3d', '#fff4d6', '#7dff9a', '#ff8fb1'];
  const col = cols[Math.floor(Math.random() * cols.length)], n = 46;
  for (let i = 0; i < n; i++){
    const a = i / n * 6.283 + Math.random() * .1, v = (60 + Math.random() * 40) * Math.max(.6, u / 8);
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, col });
  }
}

function hammerSickle(c, x, y, s){
  c.save(); c.translate(x, y); c.strokeStyle = GOLD; c.fillStyle = GOLD; c.lineCap = 'round';
  c.lineWidth = s * .13;
  c.beginPath(); c.arc(0, 0, s * .36, -.35 * Math.PI, .95 * Math.PI); c.stroke();          // sickle blade
  c.beginPath(); c.moveTo(-s * .3, s * .22); c.lineTo(-s * .45, s * .4); c.stroke();          // its handle
  c.rotate(-Math.PI / 4);
  c.fillRect(-s * .06, -s * .35, s * .12, s * .72);                                          // hammer shaft
  c.fillRect(-s * .22, -s * .42, s * .44, s * .16);                                          // hammer head
  c.restore();
}

function frame(now){
  raf = on ? requestAnimationFrame(frame) : 0;
  if (!on || document.hidden || now - lastDraw < 32) return;
  const dt = Math.min(100, now - last) / 1000; last = lastDraw = now;
  const A = window.TetrisifyAudio, b = A && A.beat ? A.beat() : null;
  beat += ((b ? Math.pow(1 - b.phase, 3) : 0) - beat) * Math.min(1, dt * 16);
  const t = now / 1000;

  ctx.fillStyle = skyG; ctx.fillRect(0, 0, W, H);
  if (danger){ ctx.fillStyle = `rgba(200,16,46,${.12 + .06 * Math.sin(t * 4)})`; ctx.fillRect(0, 0, W, H); }

  // constructivist sunburst from the ruby star, with sweeping searchlights
  ctx.save(); ctx.translate(star.x, star.y); ctx.rotate(reduce ? 0 : t * .01);
  const L = Math.hypot(W, H);
  ctx.fillStyle = `rgba(255,232,190,${.07 + .05 * beat})`;
  ctx.beginPath();
  for (let i = 0; i < 24; i += 2){
    const a = i * Math.PI / 12;
    ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * L, Math.sin(a) * L); ctx.lineTo(Math.cos(a + Math.PI / 12) * L, Math.sin(a + Math.PI / 12) * L);
  }
  ctx.fill();
  ctx.restore();
  const G = H * .9;
  for (const [fx, ph, sp] of [[.16, 0, .21], [.5, 2.1, .17], [.84, 4.2, .19]]){
    const a = -Math.PI / 2 + (reduce ? (fx - .5) * .6 : Math.sin(t * sp + ph) * .55), x0 = W * fx, wd = .05;
    const g = ctx.createLinearGradient(x0, G, x0 + Math.cos(a) * H * .9, G + Math.sin(a) * H * .9);
    g.addColorStop(0, 'rgba(255,240,210,.16)'); g.addColorStop(1, 'rgba(255,240,210,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x0, G);
    ctx.lineTo(x0 + Math.cos(a - wd) * L, G + Math.sin(a - wd) * L); ctx.lineTo(x0 + Math.cos(a + wd) * L, G + Math.sin(a + wd) * L);
    ctx.fill();
  }

  ctx.fillStyle = '#ffe9c4';
  for (const s of sky){ ctx.globalAlpha = .35; ctx.fillRect(s.x, s.y, s.r, s.r); }
  ctx.globalAlpha = 1;
  // fireworks salute
  if (sparks.length){
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = sparks.length - 1; i >= 0; i--){
      const p = sparks[i];
      p.vy += 38 * dt; p.vx *= 1 - dt * .9; p.vy *= 1 - dt * .9;
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * .55;
      if (p.life <= 0){ sparks.splice(i, 1); continue; }
      ctx.globalAlpha = p.life; ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.3 + p.life, 0, 7); ctx.fill();
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }

  ctx.drawImage(city, 0, 0, W, H);

  // the Spasskaya clock keeps real time
  const d = new Date(), hr = (d.getHours() % 12 + d.getMinutes() / 60) / 12, mn = (d.getMinutes() + d.getSeconds() / 60) / 60;
  ctx.strokeStyle = GOLD; ctx.lineCap = 'round';
  for (const [f, len, w] of [[hr, .5, .32], [mn, .74, .2]]){
    const a = f * Math.PI * 2 - Math.PI / 2;
    ctx.lineWidth = Math.max(1, w * u);
    ctx.beginPath(); ctx.moveTo(clock.x, clock.y); ctx.lineTo(clock.x + Math.cos(a) * clock.r * len, clock.y + Math.sin(a) * clock.r * len); ctx.stroke();
  }

  // the red flag over the Senate
  const N = 14, fw = flag.w / N;
  for (let i = 0; i < N; i++){
    const w0 = reduce ? 0 : Math.sin(t * 3.2 - i * .55) * flag.h * .07 * (i / N);
    const w1 = reduce ? 0 : Math.sin(t * 3.2 - (i + 1) * .55) * flag.h * .07 * ((i + 1) / N);
    ctx.fillStyle = i % 2 ? '#b80f28' : RED;
    ctx.beginPath();
    ctx.moveTo(flag.x + i * fw, flag.y + w0); ctx.lineTo(flag.x + (i + 1) * fw + .5, flag.y + w1);
    ctx.lineTo(flag.x + (i + 1) * fw + .5, flag.y + flag.h + w1); ctx.lineTo(flag.x + i * fw, flag.y + flag.h + w0);
    ctx.fill();
  }
  hammerSickle(ctx, flag.x + flag.h * .32, flag.y + flag.h * .42, flag.h * .4);
  ctx.strokeStyle = GOLD; ctx.lineWidth = Math.max(.6, u * .1);
  starPath(ctx, flag.x + flag.h * .32, flag.y + flag.h * .13, flag.h * .08); ctx.stroke();

  // the ruby star glows with the beat
  const glow = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, star.r * (4 + 2 * beat));
  glow.addColorStop(0, `rgba(255,60,50,${.45 + .3 * beat})`); glow.addColorStop(1, 'rgba(255,60,50,0)');
  ctx.fillStyle = glow; ctx.fillRect(star.x - star.r * 6, star.y - star.r * 6, star.r * 12, star.r * 12);
  const sg = ctx.createRadialGradient(star.x, star.y - star.r * .3, 0, star.x, star.y, star.r);
  sg.addColorStop(0, '#ff7a6a'); sg.addColorStop(1, '#a3000f');
  ctx.fillStyle = sg; starPath(ctx, star.x, star.y, star.r); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = Math.max(1, u * .25); ctx.stroke();

  ctx.drawImage(paper, 0, 0, W, H);
}

const api = {
  get on(){ return on; },
  set(enabled){
    on = !!enabled && !!ctx;
    document.documentElement.classList.toggle('soviet', on);
    if (!on) sparks.length = 0;
    if (on && !raf){ size(); last = performance.now(); raf = requestAnimationFrame(frame); }
  },
  title(up){ document.documentElement.classList.toggle('ussr-title', !!up); },
  pulse(k){
    if (!on || reduce) return;
    const n = Math.min(4, 1 + Math.round((k || .5) * 2.5));
    for (let i = 0; i < n; i++) setTimeout(() => salute(W * (.08 + Math.random() * .84), H * (.1 + Math.random() * .3)), i * 260);
  },
  danger(d){ danger = !!d; }
};
addEventListener('resize', () => { if (on) size(); });
window.TetrisifyUSSR = api;
})();
