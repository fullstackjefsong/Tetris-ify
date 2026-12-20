/* Tetris-ify psychedelic backdrop: a liquid light show rendered by one WebGL fragment shader.
   Domain-warped flow with oil-film rainbow bands, tinted by the playing remix's colors and
   breathing with the music. Drawn at low resolution and upscaled, ~30 fps, so it costs little. */
(() => {
'use strict';

const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `
precision mediump float;
uniform vec2 R; uniform float T, B, E, P, D, I, S;
uniform vec3 C1, C2;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0., a = .5;
  for (int i = 0; i < 5; i++){ v += a * n(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; }
  return v;
}
vec3 pal(float t){ return .5 + .5 * cos(6.2831 * (t + vec3(0., .33, .67))); }
void main(){
  vec2 uv = (gl_FragCoord.xy - .5 * R) / R.y;
  float t = T * S;
  float r = length(uv), a = atan(uv.y, uv.x);
  a += .45 * sin(t * .9 + r * 2.4) + P * .6 * sin(r * 9. - T * 3.);      // slow swirl, a ripple on big clears
  uv = r * vec2(cos(a), sin(a));
  vec2 q = vec2(fbm(uv * 1.5 + t * .4), fbm(uv * 1.5 - t * .3 + 4.1));
  vec2 w = vec2(fbm(uv * 1.5 + 2.4 * q + vec2(1.7, 9.2) + t * .5), fbm(uv * 1.5 + 2.4 * q + vec2(8.3, 2.8) - t * .45));
  float f = fbm(uv * 1.5 + (2.6 + E * 1.4) * w);
  float band = f * 2.6 + length(w) * 1.3 - t * .35 + r * .35;
  vec3 col = mix(mix(C1, C2, smoothstep(.25, .75, f)), pal(band), .6);
  float rim = smoothstep(.02, .18, abs(fract(f * 5. - t * .25) - .5));       // liquid-light contour lines
  col *= .78 + .22 * rim;
  float lum = .12 + .7 * f * f + .22 * B + .35 * P;
  col *= lum;
  col = mix(col, vec3(.75, .06, .16) * (lum + .2), D * .55);
  col *= 1. - .6 * smoothstep(.35, 1.15, r);
  gl_FragColor = vec4(col * I, 1.);
}`;

const hex = s => { const v = parseInt(s.slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };

function create(cv){
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return null;
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const k of ['R', 'T', 'B', 'E', 'P', 'D', 'I', 'S', 'C1', 'C2']) U[k] = gl.getUniformLocation(pr, k);
  return { gl, U };
}

const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv = document.createElement('canvas');
cv.id = 'psy'; cv.setAttribute('aria-hidden', 'true');
document.body.prepend(cv);
const g = create(cv);

const SCALE = .5;
let on = false, onTitle = true, danger = false, pulse = 0, beat = 0, energy = 0;
let c1 = hex('#22d3ee'), c2 = hex('#d946ef'), t1 = c1.slice(), t2 = c2.slice();
let last = 0, lastDraw = 0, raf = 0;

function size(){
  cv.width = Math.max(2, Math.round(innerWidth * SCALE));
  cv.height = Math.max(2, Math.round(innerHeight * SCALE));
  if (g) g.gl.viewport(0, 0, cv.width, cv.height);
}
function frame(now){
  raf = on ? requestAnimationFrame(frame) : 0;
  if (!on || document.hidden || now - lastDraw < 32) return;
  const dt = Math.min(100, now - last); last = lastDraw = now;
  const A = window.TetrisifyAudio, v = A && A.visual ? A.visual() : null, b = A && A.beat ? A.beat() : null;
  if (v){
    if (v.colors){ t1 = hex(v.colors[0]); t2 = hex(v.colors[1]); }
    let lo = 0; for (let i = 1; i < 6; i++) lo += v.bins[i]; lo /= 5 * 255;
    energy += (lo - energy) * Math.min(1, dt / 300);
  } else energy += (0 - energy) * Math.min(1, dt / 600);
  const k = Math.min(1, dt / 900);
  for (let i = 0; i < 3; i++){ c1[i] += (t1[i] - c1[i]) * k; c2[i] += (t2[i] - c2[i]) * k; }
  const bp = b ? Math.pow(1 - b.phase, 3) : 0;
  beat += (bp - beat) * Math.min(1, dt / 60);
  pulse = Math.max(0, pulse - dt / 1400);
  const { gl, U } = g;
  gl.uniform2f(U.R, cv.width, cv.height);
  gl.uniform1f(U.T, now / 1000);
  gl.uniform1f(U.S, reduce ? .25 : (onTitle ? 1 : .8));
  gl.uniform1f(U.B, reduce ? 0 : beat * (onTitle ? 1 : .7));
  gl.uniform1f(U.E, energy);
  gl.uniform1f(U.P, reduce ? 0 : pulse);
  gl.uniform1f(U.D, danger ? 1 : 0);
  gl.uniform1f(U.I, onTitle ? 1 : .85);
  gl.uniform3fv(U.C1, c1); gl.uniform3fv(U.C2, c2);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

const api = {
  get supported(){ return !!g; },
  get on(){ return on; },
  set(enabled){
    on = !!enabled && !!g;
    document.documentElement.classList.toggle('psy', on);
    if (on && !raf){ size(); last = performance.now(); raf = requestAnimationFrame(frame); }
  },
  title(up){ onTitle = !!up; document.documentElement.classList.toggle('psy-title', onTitle); },
  pulse(k){ pulse = Math.min(1.2, pulse + (k || .5)); },
  danger(d){ danger = !!d; }
};
addEventListener('resize', () => { if (on) size(); });
window.TetrisifyPsy = api;
})();
