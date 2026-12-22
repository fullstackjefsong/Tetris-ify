/* Tetris-ify gameplay flair: one canvas layered over the stage.
 * Everything is drawn in board pixels and offset to where the well sits on the stage,
 * so particles can fly out of the well into the flanks. Effects are short (≤ ~1 s),
 * stay at the edges of the well, and never cover the falling piece for long. */
(() => {
'use strict';

const POOL = 900;
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const css = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const ease = t => 1 - Math.pow(1 - t, 3);
const HEAT = [[110, 231, 255], [253, 224, 71], [251, 146, 60], [236, 72, 153]];
// fully saturated rainbow colour for hue h (0..360), for Wild mode
const hue = h => { const f = n => { const k = (n + h / 30) % 12; return 255 * (.5 - .5 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };

window.TetrisifyFX = function createFX(cv, colors){
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, ox = 0, oy = 0, cell = 24, bw = 240, bh = 480;
  let mode = 'full', shakeOn = true, dirty = true;

  const P = Array.from({ length: POOL }, () => ({ on: false }));
  let pNext = 0;
  const streaks = [], flashes = [], sweeps = [], rings = [], texts = [];
  let bgFlash = null, bigSweep = null, floorGlow = null, confettiUntil = 0;
  const shake = { amp: 0, t: 0, dur: 1 };
  let clock = 0;
  let danger = false, dangerMix = 0, heat = -1;
  let glow = [110, 231, 255], glowTo = [110, 231, 255];
  let ghost = null, ghostType = 'T';

  const wild = () => mode === 'wild';
  const k = () => mode === 'wild' ? 1.8 : mode === 'full' ? 1 : mode === 'subtle' ? .35 : 0;
  // shake only ever grows: a small kick never cuts a big one short
  function kick(amp, dur){
    if (!shakeOn) return;
    const left = shake.amp * Math.max(0, 1 - shake.t / shake.dur);
    if (amp >= left){ shake.amp = amp; shake.t = 0; shake.dur = dur; }
  }
  const rainbow = () => hue((clock / 8 + Math.random() * 120) % 360);

  function spawn(o){
    for (let n = 0; n < POOL; n++){
      const p = P[pNext]; pNext = (pNext + 1) % POOL;
      if (!p.on){ Object.assign(p, { on: true, age: 0, rot: 0, vr: 0, g: 900, drag: 1.2, kind: 0 }, o); return p; }
    }
  }
  const cellColor = t => (colors[t] || ['#ffffff', '#cccccc']);

  return {
    resize(w, h, bx, by, c){
      W = w; H = h; ox = bx; oy = by; cell = c; bw = 10 * c; bh = 20 * c; dirty = true;
    },
    setMode(m){ mode = m; dirty = true; },
    setShake(on){ shakeOn = !!on; },
    setPalette(hexes){ if (hexes && hexes[0]) glowTo = rgb(hexes[0]); },
    setHeat(combo){ heat = combo; },
    setDanger(on){ danger = !!on; },
    setGhost(cells, type){ ghost = cells; ghostType = type; },
    reset(){
      for (const p of P) p.on = false;
      streaks.length = flashes.length = sweeps.length = rings.length = texts.length = 0;
      bgFlash = bigSweep = floorGlow = null; confettiUntil = 0; shake.amp = 0; heat = -1; danger = false; dirty = true;
    },

    // cells: [[x, y]] in visible-board cell units at the landing spot
    hardDrop(cells, dist, type){
      if (!k() || dist < 1) return;
      const [c1] = cellColor(type);
      const cols = {};
      for (const [x, y] of cells){
        const c = cols[x] || (cols[x] = { top: y, bot: y });
        c.top = Math.min(c.top, y); c.bot = Math.max(c.bot, y);
      }
      for (const x in cols){
        const c = cols[x];
        streaks.push({ x: +x * cell, y0: Math.max(0, (c.top - dist) * cell), y1: c.top * cell + cell * .5,
          color: wild() ? rainbow() : rgb(c1), t: 0, dur: wild() ? 340 : 190, w: wild() ? 1 : .64 });
        const n = Math.round((dist > 6 ? 5 : 3) * k());
        for (let i = 0; i < n; i++){
          const dir = Math.random() < .5 ? -1 : 1;
          spawn({ kind: 1, x: (+x + .5) * cell + dir * cell * .3, y: (c.bot + 1) * cell - 2,
            vx: dir * (40 + Math.random() * 110), vy: -20 - Math.random() * 70, g: 120, drag: 4,
            size: cell * (.08 + Math.random() * .1), life: 380 + Math.random() * 260, color: wild() ? rainbow() : [200, 210, 235], a: wild() ? .8 : .5 });
        }
      }
      if (wild()){
        // the landing sends a shockwave through the well
        let sx = 0, sy = 0; for (const [x, y] of cells){ sx += x; sy += y; }
        rings.push({ x: (sx / cells.length + .5) * cell, y: (sy / cells.length + .5) * cell, t: 0, dur: 520, color: rainbow(), wave: true });
        kick(Math.min(34, 10 + dist * 1.6), 520);
      } else if (mode === 'full' && dist >= 2) kick(Math.min(4, 1.4 + dist / 6), 170);
    },
    lock(cells){
      if (!k()) return;
      flashes.push({ cells: cells.slice(), t: 0, dur: wild() ? 260 : 170 });
      if (wild()) kick(7, 200);
    },
    // the light runs from the middle of each clearing row to its ends
    clearStart(rows, dur, big){
      if (!k()) return;
      sweeps.push({ rows: rows.slice(), t: 0, dur, big });
      if (wild()){
        kick(big ? 26 : 6 + rows.length * 3, big ? 700 : 380);
        bigSweep = { t: 0, dur: big ? 620 : 420 };
        bgFlash = { t: 0, dur: big ? 900 : 500, color: rainbow(), wild: true };
      } else if (big && mode === 'full'){
        bigSweep = { t: 0, dur: 520 };
        bgFlash = { t: 0, dur: 600, color: glow.slice() };
      }
    },
    // rowTypes: [{ y, types: [..10 piece letters] }]
    clearBurst(rowTypes, big){
      const m = k(); if (!m) return;
      const per = (big ? 4 : 2) * m;
      for (const { y, types } of rowTypes) for (let x = 0; x < types.length; x++){
        const [c1, c2] = cellColor(types[x]);
        let n = Math.floor(per) + (Math.random() < per % 1 ? 1 : 0);
        while (n--){
          const fromCenter = (x + .5 - 5) / 5;
          spawn({ kind: 0, x: (x + .5) * cell, y: (y + .5) * cell,
            vx: fromCenter * (160 + Math.random() * 260) + (Math.random() - .5) * 120,
            vy: -120 - Math.random() * (big ? 420 : 260), g: 1100, drag: .8,
            rot: Math.random() * 6, vr: (Math.random() - .5) * 14,
            size: cell * (big ? .22 + Math.random() * .22 : .16 + Math.random() * .16),
            life: 520 + Math.random() * (big ? 520 : 300), color: wild() && Math.random() < .5 ? rainbow() : rgb(Math.random() < .5 ? c1 : c2), a: 1 });
        }
      }
    },
    tspin(cx, cy){
      if (!k()) return;
      rings.push({ x: cx * cell, y: cy * cell, t: 0, dur: 560, color: [192, 132, 252], spin: true });
      if (wild()) kick(12, 420);
    },
    levelUp(hexes){
      if (hexes) glowTo = rgb(hexes[0]);
      if (!k()) return;
      rings.push({ x: bw / 2, y: bh / 2, t: 0, dur: 900, color: hexes ? rgb(hexes[0]) : [110, 231, 255], spin: false });
    },
    // 见底: the stack is dug back down to the floor - light wells up from the bottom of the well
    floor(){
      const m = k(); if (!m) return;
      floorGlow = { t: 0, dur: 1300 };
      const n = Math.round(46 * m);
      for (let i = 0; i < n; i++){
        spawn({ kind: 1, x: Math.random() * bw, y: bh - 2, vx: (Math.random() - .5) * 50, vy: -140 - Math.random() * 300,
          g: 90, drag: 1.4, size: cell * (.07 + Math.random() * .1), life: 900 + Math.random() * 700,
          color: wild() ? rainbow() : Math.random() < .5 ? [110, 231, 183] : [103, 232, 249], a: .9 });
      }
      rings.push({ x: bw / 2, y: bh, t: 0, dur: 900, color: [110, 231, 183], spin: false });
      if (wild()) kick(14, 520);
    },
    perfect(){
      const m = k(); if (!m) return;
      confettiUntil = 0;
      bigSweep = { t: 0, dur: 900 };
      bgFlash = { t: 0, dur: 1800, color: [253, 224, 71], wild: wild() };
      for (let i = 0; i < 3; i++) rings.push({ x: bw / 2, y: bh / 2, t: -i * 220, dur: 1100, color: wild() ? rainbow() : [253, 224, 71], spin: false });
      if (wild()) kick(30, 1100);
      const n = Math.round(220 * m), pal = Object.values(colors).map(c => rgb(c[0]));
      for (let i = 0; i < n; i++){
        spawn({ kind: 2, x: -ox + Math.random() * W, y: -oy - Math.random() * H * .5,
          vx: (Math.random() - .5) * 80, vy: 80 + Math.random() * 160, g: 140, drag: .6,
          rot: Math.random() * 6, vr: (Math.random() - .5) * 10,
          size: cell * (.18 + Math.random() * .16), life: 2200 + Math.random() * 1200,
          color: pal[i % pal.length], a: 1 });
      }
    },
    // floating score: x/y in board pixels
    text(str, x, y, big){
      if (!k()) return;
      texts.push({ str, x, y, t: 0, dur: big ? 1100 : 850, size: cell * (big ? .9 : .62) });
    },

    // returns the board shake offset in px
    frame(dt, beat){
      const m = k();
      clock += dt;
      // palette, heat and danger blend smoothly
      const target = danger ? [244, 63, 94] : heat >= 1 ? HEAT[Math.min(3, heat - 1)] : wild() ? hue((clock / 14) % 360) : glowTo;
      const a = 1 - Math.exp(-dt / 220);
      for (let i = 0; i < 3; i++) glow[i] += (target[i] - glow[i]) * a;
      dangerMix += ((danger ? 1 : 0) - dangerMix) * (1 - Math.exp(-dt / 300));

      if (!m){
        if (dirty){ ctx.clearRect(0, 0, W, H); dirty = false; }
        return { x: 0, y: 0, r: 0 };
      }
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.translate(ox, oy);

      // background flash behind the well (Tetris)
      if (bgFlash){
        bgFlash.t += dt;
        const f = 1 - bgFlash.t / bgFlash.dur;
        if (f <= 0) bgFlash = null;
        else {
          const g = ctx.createRadialGradient(bw / 2, bh / 2, 0, bw / 2, bh / 2, Math.max(W, H) * .7);
          g.addColorStop(0, css(bgFlash.color, (bgFlash.wild ? .42 : .22) * f)); g.addColorStop(1, css(bgFlash.color, 0));
          ctx.fillStyle = g; ctx.fillRect(-ox, -oy, W, H);
        }
      }

      if (floorGlow){
        floorGlow.t += dt;
        const p = floorGlow.t / floorGlow.dur;
        if (p >= 1) floorGlow = null;
        else {
          const top = bh - bh * .55 * ease(Math.min(1, p * 1.6)), f = p < .3 ? 1 : 1 - (p - .3) / .7;
          const c = wild() ? hue((clock / 6) % 360) : [110, 231, 183];
          const g = ctx.createLinearGradient(0, bh, 0, top);
          g.addColorStop(0, css(c, .55 * f)); g.addColorStop(1, css(c, 0));
          ctx.fillStyle = g; ctx.fillRect(0, top, bw, bh - top);
          ctx.fillStyle = css(c, .9 * f); ctx.fillRect(-cell * .3, bh - cell * .12, bw + cell * .6, cell * .12);
        }
      }

      // edge glow around the well: remix color → combo heat → danger red, pulsing on the beat
      const pulse = beat != null ? Math.exp(-beat * 6) : 0;
      const ga = (wild() ? .22 + .2 * pulse : .10 + .10 * pulse * (mode === 'full' ? 1 : .5)) * (1 + dangerMix * 1.6);
      const gw = cell * ((wild() ? 1.6 : .9) + .5 * pulse * m + dangerMix * .6);
      edge(ctx, glow, ga, gw);

      // the ghost outline breathes with the beat
      if (ghost && pulse > .02){
        const [gc] = cellColor(ghostType);
        ctx.strokeStyle = gc; ctx.globalAlpha = .55 * pulse * m;
        ctx.lineWidth = Math.max(1.5, cell * .1);
        const pad = cell * .055, r = cell * .18, s = cell - pad * 2;
        for (const [x, y] of ghost){
          if (y < 0) continue;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(x * cell + pad, y * cell + pad, s, s, r);
          else ctx.rect(x * cell + pad, y * cell + pad, s, s);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // hard-drop streaks
      for (let i = streaks.length - 1; i >= 0; i--){
        const s = streaks[i]; s.t += dt;
        const f = 1 - s.t / s.dur;
        if (f <= 0){ streaks.splice(i, 1); continue; }
        const g = ctx.createLinearGradient(0, s.y0, 0, s.y1);
        g.addColorStop(0, css(s.color, 0)); g.addColorStop(1, css(s.color, .38 * f));
        ctx.fillStyle = g;
        ctx.fillRect(s.x + cell * (1 - s.w) / 2, s.y0, cell * s.w, s.y1 - s.y0);
      }

      // lock flash: bright cell edges
      ctx.lineWidth = Math.max(1.5, cell * .08);
      for (let i = flashes.length - 1; i >= 0; i--){
        const f0 = flashes[i]; f0.t += dt;
        const f = 1 - f0.t / f0.dur;
        if (f <= 0){ flashes.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(255,255,255,${.55 * f})`;
        for (const [x, y] of f0.cells) if (y >= 0) ctx.strokeRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
      }

      // line-clear light: from the middle of the row outwards
      for (let i = sweeps.length - 1; i >= 0; i--){
        const s = sweeps[i]; s.t += dt;
        const p = Math.min(1, s.t / s.dur);
        if (s.t > s.dur + 120){ sweeps.splice(i, 1); continue; }
        const half = bw / 2 * ease(p), fade = s.t > s.dur ? 1 - (s.t - s.dur) / 120 : 1;
        for (const y of s.rows){
          const g = ctx.createLinearGradient(bw / 2 - half, 0, bw / 2 + half, 0);
          g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${.75 * fade})`);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g;
          ctx.fillRect(bw / 2 - half, y * cell + cell * .1, half * 2, cell * .8);
          if (s.big){
            const gb = ctx.createLinearGradient(-cell * .8, 0, bw + cell * .8, 0);
            gb.addColorStop(0, 'rgba(255,255,255,0)'); gb.addColorStop(.12, `rgba(255,255,255,${.12 * fade})`);
            gb.addColorStop(.88, `rgba(255,255,255,${.12 * fade})`); gb.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = gb;
            ctx.fillRect(-cell * .8, y * cell, bw + cell * 1.6, cell);
          }
        }
      }

      // Tetris: one wide diagonal light band across the whole stage
      if (bigSweep){
        bigSweep.t += dt;
        const p = bigSweep.t / bigSweep.dur;
        if (p >= 1) bigSweep = null;
        else {
          const x = -ox - W * .3 + (W * 1.6) * ease(p), bwid = W * .18;
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createLinearGradient(x - bwid, 0, x + bwid, 0);
          g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${.16 * (1 - p)})`);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g; ctx.fillRect(-ox, -oy, W, H);
          ctx.restore();
        }
      }

      // rings: T-spin (spinning dashed) and level-up (wide soft ring)
      for (let i = rings.length - 1; i >= 0; i--){
        const r = rings[i]; r.t += dt;
        const p = r.t / r.dur;
        if (p >= 1){ rings.splice(i, 1); continue; }
        if (p < 0) continue;   // staggered rings wait their turn
        const rad = r.wave ? cell * (.6 + 5 * ease(p)) : (r.spin ? cell * (1 + 2.6 * ease(p)) : Math.hypot(bw, bh) * .55 * ease(p));
        ctx.save();
        ctx.strokeStyle = css(r.color, (r.spin ? .9 : .5) * (1 - p));
        ctx.lineWidth = r.spin ? cell * .16 * (1 - p) + 1 : cell * (r.wave ? .3 : .5) * (1 - p) + 1;
        if (r.wave){ ctx.shadowColor = css(r.color, .9); ctx.shadowBlur = cell * .6; ctx.strokeStyle = css(r.color, .85 * (1 - p)); }
        if (r.spin){
          ctx.translate(r.x, r.y); ctx.rotate(p * 5);
          for (let s = 0; s < 6; s++){
            ctx.beginPath(); ctx.arc(0, 0, rad, s * Math.PI / 3, s * Math.PI / 3 + .6); ctx.stroke();
          }
        } else {
          ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }

      // particles
      const s = dt / 1000;
      for (const p of P){
        if (!p.on) continue;
        p.age += dt;
        if (p.age >= p.life){ p.on = false; continue; }
        const dr = Math.exp(-p.drag * s);
        p.vx *= dr; p.vy = p.vy * dr + p.g * s;
        p.x += p.vx * s; p.y += p.vy * s; p.rot += p.vr * s;
        const f = 1 - p.age / p.life, al = p.a * (p.kind === 2 ? Math.min(1, f * 3) : f);
        ctx.fillStyle = css(p.color, al);
        if (p.kind === 1){
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 + (1 - f) * 1.5), 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          const w = p.size, h = p.kind === 2 ? p.size * .45 * (1 + Math.sin(p.rot * 2) * .5) : p.size;
          ctx.fillRect(-w / 2, -h / 2, w, h);
          ctx.restore();
        }
      }

      // floating score
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = texts.length - 1; i >= 0; i--){
        const t = texts[i]; t.t += dt;
        const p = t.t / t.dur;
        if (p >= 1){ texts.splice(i, 1); continue; }
        const y = t.y - cell * 1.6 * ease(p), al = p < .7 ? 1 : 1 - (p - .7) / .3;
        const sc = p < .15 ? .7 + 2 * p : 1;
        ctx.font = `800 ${Math.round(t.size * sc)}px ui-sans-serif, system-ui, "Segoe UI", sans-serif`;
        ctx.lineWidth = Math.max(2, t.size * .14);
        ctx.strokeStyle = `rgba(8,10,18,${.8 * al})`; ctx.strokeText(t.str, t.x, y);
        ctx.fillStyle = `rgba(255,255,255,${al})`; ctx.fillText(t.str, t.x, y);
      }
      ctx.restore();

      if (shake.amp > 0){
        shake.t += dt;
        const f = 1 - shake.t / shake.dur;
        if (f <= 0){ shake.amp = 0; return { x: 0, y: 0, r: 0 }; }
        const a = shake.amp * f * f, y = a * Math.cos(shake.t / 18);
        if (!wild()) return { x: 0, y, r: 0 };
        return { x: a * 1.1 * Math.sin(shake.t / 11), y: y * 1.25, r: a * .16 * Math.sin(shake.t / 19) };
      }
      return { x: 0, y: 0, r: 0 };

      function edge(c, col, al, w){
        if (al <= 0) return;
        // four soft strips hugging the outside of the well, fading away from it
        const sides = [
          [-w, 0, w, bh, -w, 0, 0, 0],
          [bw, 0, w, bh, bw + w, 0, bw, 0],
          [0, -w, bw, w, 0, -w, 0, 0],
          [0, bh, bw, w, 0, bh + w, 0, bh]
        ];
        for (const [x, y, ww, hh, gx0, gy0, gx1, gy1] of sides){
          const g = c.createLinearGradient(gx0, gy0, gx1, gy1);
          g.addColorStop(0, css(col, 0)); g.addColorStop(1, css(col, al));
          c.fillStyle = g; c.fillRect(x, y, ww, hh);
        }
      }
    }
  };
};
})();
