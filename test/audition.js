// Audition: renders every remix and sound effect offline, writes WAVs to ./audition
// for listening, and scores them with psychoacoustic measures of harshness/fatigue.
//   node test/audition.js            -> full report (60 s per remix)
//   node test/audition.js --quick    -> 24 s per remix, used by the browser test
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const STYLES = ['jazz', 'lofi', 'neon', 'chip', 'tundra', 'hyper', 'cpop', 'kpop', 'xmas'];
const SFX = ['move', 'rot', 'lock', 'drop', 'hold', 'clear', 'tetris', 'tspin', 'level', 'start', 'intro', 'perfect', 'over', 'pause', 'resume', 'ui'];
const OUT = path.join(__dirname, '..', 'audition');

/* ---------------------------- DSP helpers ---------------------------- */
const twiddles = new Map();
function fft(re, im){
  const n = re.length;
  let tw = twiddles.get(n);
  if (!tw){
    tw = { c: new Float64Array(n / 2), s: new Float64Array(n / 2) };
    for (let k = 0; k < n / 2; k++){ tw.c[k] = Math.cos(-2 * Math.PI * k / n); tw.s[k] = Math.sin(-2 * Math.PI * k / n); }
    twiddles.set(n, tw);
  }
  for (let i = 1, j = 0; i < n; i++){
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j){ let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1){
    const half = len >> 1, step = n / len;
    for (let i = 0; i < n; i += len){
      for (let k = 0; k < half; k++){
        const cr = tw.c[k * step], ci = tw.s[k * step], p = i + k, q = p + half;
        const tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
      }
    }
  }
}
function psd(x, N = 8192){
  const P = new Float64Array(N / 2), win = new Float64Array(N);
  for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
  let frames = 0;
  for (let s = 0; s + N <= x.length; s += N / 2){
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = x[s + i] * win[i];
    fft(re, im);
    for (let k = 0; k < N / 2; k++) P[k] += re[k] * re[k] + im[k] * im[k];
    frames++;
  }
  return P.map(v => v / Math.max(1, frames));
}
function biquad(x, type, f, q, sr){
  const w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * q), c = Math.cos(w);
  let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (type === 'bp'){ b0 = al; b1 = 0; b2 = -al; }
  else { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }     // highpass
  const y = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++){
    const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}
const bark = f => 13 * Math.atan(.00076 * f) + 3.5 * Math.atan((f / 7500) ** 2);
const thresholdDb = f => { const k = Math.max(f, 20) / 1000; return 3.64 * k ** -.8 - 6.5 * Math.exp(-.6 * (k - 3.3) ** 2) + 1e-3 * k ** 4; };
const db = v => 10 * Math.log10(v + 1e-20);

/* Zwicker-style specific loudness at a 70 dB SPL playback level, then DIN 45692 sharpness.
   Returns raw sharpness; it is calibrated against a 1 kHz critical-band noise (= 1 acum). */
function sharpnessRaw(P, sr, splDb = 70){
  const N = P.length * 2, total = P.reduce((a, b) => a + b, 0);
  const bands = new Float64Array(48), fc = new Float64Array(48);
  for (let k = 1; k < P.length; k++){
    const f = k * sr / N, z = bark(f), i = Math.min(47, Math.floor(z * 2));
    bands[i] += P[k]; if (!fc[i]) fc[i] = f;
  }
  let num = 0, den = 0;
  for (let i = 0; i < 48; i++){
    if (!bands[i]) continue;
    const z = (i + .5) / 2, L = db(bands[i] / total) + splDb + 3;       // per-Bark density
    const tq = thresholdDb(fc[i]), E = 10 ** (L / 10), Etq = 10 ** (tq / 10);
    const n = Math.max(0, .08 * Etq ** .23 * ((.5 + .5 * E / Etq) ** .23 - 1));
    const g = z < 15.8 ? 1 : .15 * Math.exp(.42 * (z - 15.8)) + .85;
    num += n * g * z; den += n;
  }
  return den ? .11 * num / den : 0;
}
let SHARP_CAL = 1;

function analyze(L, R, sr){
  const n = L.length, x = new Float64Array(n);
  for (let i = 0; i < n; i++) x[i] = (L[i] + R[i]) / 2;
  const P = psd(x), N = P.length * 2;
  const band = (lo, hi) => { let s = 0; for (let k = Math.ceil(lo * N / sr); k < Math.min(P.length, hi * N / sr); k++) s += P[k]; return s; };
  const total = band(20, sr / 2);
  // octave-band tilt from 500 Hz to 8 kHz
  const oct = [500, 1000, 2000, 4000, 8000].map(f => db(band(f / Math.SQRT2, f * Math.SQRT2)));
  const xs = [0, 1, 2, 3, 4], mx = 2, my = oct.reduce((a, b) => a + b) / 5;
  const tilt = xs.reduce((a, xi, i) => a + (xi - mx) * (oct[i] - my), 0) / xs.reduce((a, xi) => a + (xi - mx) ** 2, 0);
  const presence = db(band(2000, 5000)) - db(band(100, 1000));
  const above3k = band(3000, sr / 2) / total;
  const sharp = sharpnessRaw(P, sr) * SHARP_CAL;

  // transients: loudest 3 ms burst above 5 kHz relative to the track's average level
  const hp = biquad(biquad(x, 'hp', 5000, .707, sr), 'hp', 5000, .707, sr);
  const W = Math.round(sr * .003);
  let ms = 0; for (let i = 0; i < n; i++) ms += x[i] * x[i]; ms /= n;
  let hiPeak = 0, fullPeak = 0;
  for (let s = 0; s + W <= n; s += W){
    let a = 0, b = 0;
    for (let i = s; i < s + W; i++){ a += hp[i] * hp[i]; b += x[i] * x[i]; }
    hiPeak = Math.max(hiPeak, a / W); fullPeak = Math.max(fullPeak, b / W);
  }
  // roughness proxy: envelope modulation at 25-150 Hz in the 1-4 kHz bands (where the ear hears "buzz")
  let rough = 0, rw = 0;
  for (const fcB of [1000, 1600, 2500, 4000]){
    const y = biquad(x, 'bp', fcB, 4, sr), dec = 16, m = Math.floor(n / dec);
    const env = new Float64Array(m); let l1 = 0, l2 = 0, k = 0;
    const a = 1 - Math.exp(-2 * Math.PI * 400 / sr);
    for (let i = 0; i < n; i++){ l1 += a * (Math.abs(y[i]) - l1); l2 += a * (l1 - l2); if (i % dec === 0 && k < m) env[k++] = l2; }
    const esr = sr / dec, NE = 4096; let mod = 0, dc = 0, fr = 0;
    for (let s = 0; s + NE <= m; s += NE){
      const re = new Float64Array(NE), im = new Float64Array(NE);
      for (let i = 0; i < NE; i++) re[i] = env[s + i];
      fft(re, im);
      dc += re[0] * re[0];
      for (let j = Math.ceil(25 * NE / esr); j < 150 * NE / esr; j++) mod += 2 * (re[j] * re[j] + im[j] * im[j]);
      fr++;
    }
    const e = band(fcB / 1.2, fcB * 1.2);
    rough += Math.sqrt(mod / (dc || 1)) * e; rw += e;
  }
  // loudness movement: spread of 400 ms levels (how much it jumps out at you)
  const S = Math.round(sr * .4), lv = [];
  for (let s = 0; s + S <= n; s += S){ let a = 0; for (let i = s; i < s + S; i++) a += x[i] * x[i]; lv.push(db(a / S)); }
  const active = lv.filter(v => v > Math.max(...lv) - 30).sort((a, b) => a - b);
  const range = active.length ? active[Math.floor(active.length * .95)] - active[Math.floor(active.length * .1)] : 0;
  return {
    rmsDb: db(ms), sharp, presence, tilt, above3k, oct: [125, 250, ...[500, 1000, 2000, 4000, 8000]].map(f => db(band(f / Math.SQRT2, f * Math.SQRT2)) - db(total)),
    hiBurst: db(hiPeak) - db(ms), crest: db(fullPeak) - db(ms),
    rough: rw ? rough / rw : 0, range
  };
}

/* ---------------------------- reference anchors ---------------------------- */
function anchors(sr){
  const n = sr * 8, rnd = () => Math.random() * 2 - 1;
  const mk = fn => { const a = new Float64Array(n); for (let i = 0; i < n; i++) a[i] = fn(i); return a; };
  // 1 kHz critical-band noise: the definition of 1 acum
  const nb = (() => { const w = biquad(biquad(mk(rnd), 'bp', 1000, 6.3, sr), 'bp', 1000, 6.3, sr); return w; })();
  let b0 = 0, b1 = 0, b2 = 0;
  const pink = mk(() => { const w = rnd(); b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913; return (b0 + b1 + b2 + w * .1848) * .1; });
  // a raw, unfiltered sawtooth playing the tune: the kind of tone that tires ears
  const notes = [76, 71, 72, 74, 72, 71, 69, 69, 72, 76, 74, 72], nd = sr * .25;
  let ph = 0;
  const saw = mk(i => { const f = 440 * 2 ** ((notes[Math.floor(i / nd) % notes.length] - 69) / 12); ph = (ph + f / sr) % 1; return .3 * (2 * ph - 1); });
  ph = 0;
  const sine = mk(i => { const f = 440 * 2 ** ((notes[Math.floor(i / nd) % notes.length] - 69) / 12); ph = (ph + f / sr) % 1; return .3 * Math.sin(2 * Math.PI * ph); });
  return { nb, pink, saw, sine };
}

function wav(file, L, R, sr){
  const n = L.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24);
  b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++){
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4);
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4);
  }
  fs.writeFileSync(file, b);
}
function decode({ sr, pcm }){
  const buf = Buffer.from(pcm, 'base64'), n = buf.length / 4, L = new Float64Array(n), R = new Float64Array(n);
  for (let i = 0; i < n; i++){ L[i] = buf.readInt16LE(i * 4) / 32767; R[i] = buf.readInt16LE(i * 4 + 2) / 32767; }
  return { L, R, sr };
}

// what "warm, gentle, easy to listen to for an hour" means in numbers.
// Both ends matter: too bright tires the ear, too dark sounds muffled and dull.
const LIMITS = {
  sharp:    [0, 1.1,   'sharpness (acum, DIN 45692)'],
  presence: [-99, -16, '2-5 kHz vs 100 Hz-1 kHz (dB)'],
  tilt:     [-11, -6,  'spectral tilt 0.5-8 kHz (dB/oct)'],
  hiBurst:  [-99, -8,  'loudest 3 ms burst above 5 kHz (dB re average)'],
  crest:    [0, 15,    'loudest 3 ms burst (dB re average)'],
  rough:    [0, .35,   'buzz / roughness index']
};
// effects you hear many times a minute must be softer than the occasional rewards
const FREQUENT = ['move', 'rot', 'lock', 'drop', 'pause', 'resume', 'ui'];
const SFX_LIMITS = {
  frequent: { sharp: [0, 1.3], presence: [-99, -4], hiBurst: [-99, -3] },
  reward:   { sharp: [0, 1.6], presence: [-99, 3],  hiBurst: [-99, 0] }
};

async function run({ quick = false, write = !quick, song } = {}){
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + path.join(__dirname, '..', 'index.html'));
  await page.waitForFunction(() => window.TetrisifyAudio);
  const sr = 44100, A = anchors(sr);
  SHARP_CAL = 1 / analyze(A.nb, A.nb, sr).sharp;
  const ref = {};
  for (const k of ['pink', 'saw', 'sine']) ref[k] = analyze(A[k], A[k], sr);

  const secs = quick ? 24 : 60, res = {};
  if (write) fs.mkdirSync(OUT, { recursive: true });
  for (const id of STYLES){
    const d = decode(await page.evaluate(([id, s, song]) => window.TetrisifyAudio.renderOffline(id, s, { pcm:true, level:3, song }), [id, secs, song]));
    res[id] = analyze(d.L, d.R, d.sr);
    if (write) wav(path.join(OUT, `remix-${STYLES.indexOf(id) + 1}-${id}.wav`), d.L, d.R, d.sr);
  }
  const sfx = {};
  for (const k of SFX){
    const d = decode(await page.evaluate(k => window.TetrisifyAudio.renderOffline(k, 2.5, { pcm:true }), k));
    sfx[k] = analyze(d.L, d.R, d.sr);
    if (write) wav(path.join(OUT, `sfx-${k}.wav`), d.L, d.R, d.sr);
  }
  await browser.close();

  const problems = [];
  for (const id of STYLES) for (const [m, [lo, hi]] of Object.entries(LIMITS))
    if (res[id][m] < lo || res[id][m] > hi) problems.push(`${id} ${m}=${res[id][m].toFixed(2)} (want ${lo}..${hi})`);
  for (const k of SFX) for (const [m, [lo, hi]] of Object.entries(SFX_LIMITS[FREQUENT.includes(k) ? 'frequent' : 'reward']))
    if (sfx[k][m] < lo || sfx[k][m] > hi) problems.push(`sfx ${k} ${m}=${sfx[k][m].toFixed(2)} (want ${lo}..${hi})`);
  const lv = STYLES.map(id => res[id].rmsDb);
  if (Math.max(...lv) - Math.min(...lv) > 3) problems.push('remix loudness spread ' + (Math.max(...lv) - Math.min(...lv)).toFixed(1) + ' dB');
  return { res, sfx, ref, problems };
}

function print({ res, sfx, ref, problems }){
  const cols = ['rmsDb', 'sharp', 'presence', 'tilt', 'above3k', 'hiBurst', 'crest', 'rough', 'range'];
  const fmt = (k, v) => k === 'above3k' ? (100 * v).toFixed(1) + '%' : v.toFixed(2);
  const row = (name, r) => console.log(name.padEnd(14) + cols.map(k => fmt(k, r[k]).padStart(9)).join(''));
  console.log(''.padEnd(14) + cols.map(k => k.padStart(9)).join(''));
  console.log('-- references');
  for (const [k, v] of Object.entries(ref)) row('ref ' + k, v);
  console.log('-- remixes');
  for (const [k, v] of Object.entries(res)) row(k, v);
  console.log('-- remix octave bands, dB re total (125 250 500 1k 2k 4k 8k)');
  for (const [k, v] of Object.entries(res)) console.log(k.padEnd(14) + v.oct.map(x => x.toFixed(1).padStart(7)).join(''));
  console.log('ref pink'.padEnd(14) + ref.pink.oct.map(x => x.toFixed(1).padStart(7)).join(''));
  console.log('-- effects');
  for (const [k, v] of Object.entries(sfx)) row(k, v);
  console.log('\nLimits:'); for (const [k, [lo, hi, d]] of Object.entries(LIMITS)) console.log(`  ${k.padEnd(9)} ${lo}..${hi}  ${d}`);
  console.log(problems.length ? '\nPROBLEMS:\n  ' + problems.join('\n  ') : '\nAll remixes and effects are inside the warm/gentle limits.');
}

module.exports = { run, print };
if (require.main === module){
  const songArg = process.argv.find(a => a.startsWith('--song='));
  run({ quick: process.argv.includes('--quick'), song: songArg && songArg.slice(7) }).then(r => {
    print(r);
    if (!process.argv.includes('--quick')) console.log('\nWAVs written to ' + OUT);
    process.exitCode = r.problems.length ? 1 : 0;
  });
}
