/* Clouds of coloured points that take a shape. Two uses:
   [data-flow]  the steps of a job: one shape for each step, changing as the page is scrolled
   [data-dust]  the last section: points spell whatever is typed in the website field
   Without this file, without WebGL, or with reduced motion, the steps are a plain numbered list. */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
const VS = `
precision highp float;
attribute vec2 uv; attribute vec4 r, a, b;
uniform sampler2D tex; uniform float time, form, k, pa, pb, dpr, scale, asp, dim, push, hs; uniform vec2 rot, at, mouse;
varying vec3 col; varying float al;
vec3 ramp(float h){
  h = fract(h) * 7.; float i = floor(h), f = smoothstep(0., 1., h - i);
  vec3 c[8]; c[0]=vec3(1.,.33,.30); c[1]=vec3(1.,.62,.16); c[2]=vec3(1.,.88,.30); c[3]=vec3(.42,.92,.36);
  c[4]=vec3(.14,.90,.80); c[5]=vec3(.26,.60,1.); c[6]=vec3(.72,.46,1.); c[7]=c[0];
  vec3 x = c[0], y = c[1];
  for (int n = 0; n < 7; n++) if (float(n) == i) { x = c[n]; y = c[n + 1]; }
  return mix(x, y, f);
}
vec3 flow(vec3 p, float t){
  return vec3(sin(p.y*3.1+t)+sin(p.z*4.3-t*.7), sin(p.z*3.7+t*.9)+sin(p.x*4.1+t*.6), sin(p.x*3.3-t*.8)+sin(p.y*4.7+t*.5)) * .5;
}
/* xyz, and how solid the point is */
vec4 person(out float lum){
  float l = texture2D(tex, vec2(clamp(uv.x, .004, .996) * .5, uv.y * 1.3333 - .3333)).r;
  float d = texture2D(tex, vec2(.5 + clamp(uv.x, .006, .994) * .5, uv.y * 1.3333 - .3333)).r;
  lum = clamp((l - .157) / .843, 0., 1.);
  vec3 p = vec3((uv.x - .5) * .5625, .5 - uv.y, 0.) * 2.; p.z = (d - .43) * 1.1; p.xy *= 1. - p.z * .12;
  float e = max(smoothstep(.78, 1., uv.y), smoothstep(.34, .5, abs(uv.x - .5)) * smoothstep(.35, .7, uv.y));
  p += (r.xyz - .5) * e * e * .35; p.y -= e * e * r.w * .3; p = p * 1.62 + vec3(0., .16, 0.);
  return vec4(p, smoothstep(.08, .14, l) * (1. - e * .5));
}
void main(){
  float an = r.x * 6.2832 + time * .05, u = r.y * 2. - 1., q = sqrt(1. - u * u), ra = .75 + .75 * pow(r.z, .6);
  vec3 s = vec3(q * cos(an) * 1.9, u * 1.3, q * sin(an)) * ra; s += flow(s * 1.3, time * .2) * .22;
  float lp = 0.; vec4 P = vec4(0.); if (pa + pb > 0.) P = person(lp);
  vec4 A = mix(vec4(a.xyz, step(.001, a.w)), P, pa), B = mix(vec4(b.xyz, step(.001, b.w)), P, pb);
  float lq = .16 + pow(lp, 1.3) * 1.35, la = mix(a.w, lq, pa), lb = mix(b.w, lq, pb);
  float m = clamp(k * 1.6 - r.w * .6, 0., 1.); m = m * m * (3. - 2. * m);
  vec3 p = mix(A.xyz, B.xyz, m); p += flow(p * 1.7 + r.xyz, time * .5) * sin(3.1416 * m) * .30;
  p += flow(p * 2. + r.xyz * 3., time * .3) * .006;
  float f = clamp(form * 1.7 - r.w * .7, 0., 1.); f = f * f * (3. - 2. * f);
  float stay = f * mix(A.w, B.w, m) * step(.05, r.z); p = mix(s, p, stay);
  float cy = cos(rot.x), sy = sin(rot.x), cx = cos(rot.y), sx = sin(rot.y);
  p.xz = mat2(cy, -sy, sy, cy) * p.xz; p.yz = mat2(cx, -sx, sx, cx) * p.yz;
  float w = 3.4 / (3.4 - p.z); vec2 xy = p.xy * w * scale; xy.x /= asp; xy += at;
  vec2 g = (xy - mouse) * vec2(asp, 1.); xy += normalize(g + 1e-4) / vec2(asp, 1.) * .08 * push * smoothstep(.24, 0., length(g));
  gl_Position = vec4(xy, 0., 1.);
  float lum = mix(la, lb, m); col = ramp(p.x * hs - p.y * .30 + p.z * .2 + time * .012 + .12);
  col = mix(col, vec3(1.), stay * smoothstep(.75, 1.2, lum) * .5);
  al = mix((.35 + .65 * r.y) * .5 * dim * (1. - .72 * f * mix(pa, pb, m)), lum, stay);
  gl_PointSize = dpr * w * mix(1.1 + r.z * r.z * 2.2, 1.35 + step(.99, r.z), stay);
}`;
const FS = `precision mediump float; varying vec3 col; varying float al;
void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(col * al * smoothstep(.5, .22, d), 1.); }`;

/* Points placed over a drawing. Layers sit at different depths. */
let hold = false; addEventListener('hold', e => { hold = e.detail; });
/* points are stored in a scattered order (the same one for every shape), so a slow device that draws fewer still draws the whole picture */
const orders = {}, order = N => { if (!orders[N]) { const o = orders[N] = Uint32Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0, x = o[i]; o[i] = o[j]; o[j] = x; } } return orders[N]; };
function sample(N, layers, wide = 1, S = 560) {
  const W = Math.round(S * wide), c = document.createElement('canvas'); c.width = W; c.height = S;
  const x = c.getContext('2d', { willReadFrequently: true }), all = []; let sum = 0;
  for (const [z, draw] of layers) {
    x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, W, S); x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineJoin = x.lineCap = 'round'; draw(x, W, S);
    const d = x.getImageData(0, 0, W, S).data; for (let i = 0, n = W * S; i < n; i++) { const v = d[i * 4]; if (v > 24) { sum += v; all.push(i, v, z); } }
  }
  const out = new Float32Array(N * 4); if (!sum) return out;
  const thick = Math.min(1, sum / 255 / N * 2.6);   /* small drawings get many points for their size, so each one is dimmer */
  let j = 0, run = all[1]; const seat = order(N);
  for (let n = 0; n < N; n++) {
    const u = (n + Math.random()) / N * sum; while (run < u && j < all.length - 3) { j += 3; run += all[j + 1]; }
    const i = all[j], v = all[j + 1] / 255;
    out.set([((i % W) + Math.random()) / S * 2 - wide, 1 - ((i / W | 0) + Math.random()) / S * 2, all[j + 2] + (Math.random() - .5) * .02, (.30 + .62 * v) * (.35 + .65 * thick)], seat[n] * 4);
  }
  return out;
}
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); };
const grey = (x, v) => { x.fillStyle = x.strokeStyle = `rgb(${v},${v},${v})`; };
const face = (x, n) => { x.font = `700 ${n}px Heros, "Helvetica Neue", Arial, sans-serif`; try { x.letterSpacing = `${-n * .035}px`; } catch (e) {} };
const SHAPES = {
  site: [[0, x => { rr(x, 30, 70, 500, 420, 14); x.stroke(); x.beginPath(); x.moveTo(30, 128); x.lineTo(530, 128); x.stroke(); for (const k of [56, 78, 100]) { x.beginPath(); x.arc(k, 99, 6, 0, 7); x.fill(); } }],
    [.05, x => { x.lineWidth = 3; rr(x, 128, 84, 300, 30, 15); x.stroke(); face(x, 19); x.fillText('yourbusiness.com', 146, 106); }],
    [.05, x => { grey(x, 130); rr(x, 316, 168, 178, 176, 6); x.fill(); for (const k of [66, 212, 358]) { rr(x, k, 384, 136, 70, 6); x.fill(); } }],
    [.12, x => { for (const [y, w] of [[176, 216], [214, 178]]) { rr(x, 66, y, w, 24, 4); x.fill(); } grey(x, 110); for (const [y, w] of [[264, 200], [282, 160]]) { rr(x, 66, y, w, 9, 4); x.fill(); } grey(x, 255); rr(x, 66, 312, 112, 32, 16); x.fill(); }]],
  line: [[.05, x => { face(x, 86); ['You’re', 'probably', 'losing', 'customers'].forEach((t, i) => x.fillText(t, 34, 142 + i * 92)); }],
    [0, x => { grey(x, 150); face(x, 34); x.fillText('that you never even knew', 38, 476); x.fillText('existed.', 38, 516); }]],
  script: [[0, x => { rr(x, 96, 26, 368, 508, 10); x.stroke(); }],
    [.06, x => { rr(x, 132, 68, 170, 22, 4); x.fill(); grey(x, 135); [296, 262, 288, 0, 296, 240, 280, 0, 290, 190].forEach((w, i) => { if (w) { rr(x, 132, 122 + i * 30, w, 11, 4); x.fill(); } }); }],
    [.3, x => { x.lineWidth = 26; x.beginPath(); x.moveTo(300, 420); x.lineTo(362, 480); x.lineTo(500, 316); x.stroke(); }]],
  cut: [[0, x => { rr(x, 172, 16, 216, 372, 20); x.stroke(); }],
    [.10, x => { grey(x, 120); x.beginPath(); x.arc(280, 158, 46, 0, 7); x.fill(); x.beginPath(); x.ellipse(280, 300, 84, 82, 0, Math.PI, 0); x.fill(); }],
    [.18, x => { rr(x, 206, 316, 148, 22, 5); x.fill(); rr(x, 226, 346, 108, 22, 5); x.fill(); }],
    [.05, x => { let p = 24; for (const [w, on] of [[92, 1], [34, 0], [136, 1], [22, 0], [62, 1], [118, 1]]) { if (on) { x.lineWidth = 4; rr(x, p, 424, w, 50, 6); x.stroke(); grey(x, 150); for (let q = p + 10; q < p + w - 6; q += 6) { const h = 8 + 26 * Math.abs(Math.sin(q * .19) * Math.cos(q * .07)); x.fillRect(q, 449 - h / 2, 3, h); } grey(x, 255); } p += w + 8; } }],
    [.24, x => { x.lineWidth = 5; x.beginPath(); x.moveTo(300, 404); x.lineTo(300, 500); x.stroke(); x.beginPath(); x.moveTo(288, 396); x.lineTo(312, 396); x.lineTo(300, 412); x.fill(); }]],
  file: [[0, x => { x.lineWidth = 7; rr(x, 146, 14, 268, 532, 38); x.stroke(); rr(x, 244, 30, 72, 14, 7); x.fill(); }],
    [.20, x => { x.beginPath(); x.moveTo(236, 196); x.lineTo(346, 262); x.lineTo(236, 328); x.closePath(); x.fill(); }],
    [.08, x => { rr(x, 176, 424, 170, 20, 5); x.fill(); rr(x, 176, 454, 122, 20, 5); x.fill(); grey(x, 110); rr(x, 176, 500, 208, 6, 3); x.fill(); }]],
};

function cloud(box, cv, N) {
  const gl = cv.getContext('webgl', { alpha: false, antialias: false }); if (!gl || !gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
  const U = {}; for (const n of ['time', 'form', 'k', 'pa', 'pb', 'dpr', 'scale', 'asp', 'dim', 'push', 'hs', 'rot', 'at', 'mouse']) U[n] = gl.getUniformLocation(pr, n);
  const A = new Float32Array(N * 6), R = Math.random; for (let i = 0; i < N; i++) A.set([(.5 + i * .7548776662466927) % 1, .27 + .75 * ((.5 + i * .5698402909980532) % 1), R(), R(), R(), R()], i * 6);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, A, gl.STATIC_DRAW);
  for (const [n, s, o] of [['uv', 2, 0], ['r', 4, 8]]) { const l = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 24, o); }
  const la = gl.getAttribLocation(pr, 'a'), lb = gl.getAttribLocation(pr, 'b'); gl.enableVertexAttribArray(la); gl.enableVertexAttribArray(lb);
  const buffer = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return { b, person: 0 }; };
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3));
  for (const [q, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, q, v);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 1);
  const none = buffer(new Float32Array(N * 4));
  const c = { gl, N, buffer, form: 0, want: 0, dim: 1, fat: 1, hs: .62, scale: 1, at: [0, 0], sway: 1, tick: null, from: none, to: none, next: null, k: 1, vis: false,
    put: s => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, s),
    drop(s) { if (s && s.temp) { gl.deleteBuffer(s.b); s.temp = 0; } },
    show(s) { if (c.next ? s !== c.next : s !== c.to) { c.drop(c.next); c.next = s; } } };
  let raf = 0, last = 0, t = 20 * R(), w, h, dpr, mx = 9, my = 9, tx = 0, ty = 0, rx = 0, ry = 0, count = N, slow = 0, push = 0, moved = -9e9;
  c.size = () => { dpr = Math.min(devicePixelRatio || 1, 2); w = box.clientWidth; h = box.clientHeight; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); } c.w = w; c.h = h; if (c.place) c.place(w, h); };
  const wake = () => { if (!raf && c.vis) raf = requestAnimationFrame(draw); };
  function draw(now) {
    raf = 0; const gap = now - last, dt = Math.min(.05, gap / 1000); last = now; if (!hold) t += dt; if (c.tick) c.tick(dt);
    slow = gap > 42 && gap < 250 ? slow + 1 : Math.max(0, slow - .5); if (slow > 24 && count > N * .45) { count = Math.max(N * .45, count * .7) | 0; slow = 0; }
    if (c.k < 1) c.k = Math.min(1, c.k + dt / (c.next ? .55 : 1.25));
    if (c.k >= 1 && c.next) { c.drop(c.from); c.from = c.to; c.to = c.next; c.next = null; c.k = 0; }
    c.form += (c.want - c.form) * Math.min(1, dt * 3.2); rx += (tx - rx) * Math.min(1, dt * 3); ry += (ty - ry) * Math.min(1, dt * 3);
    for (const [l, s] of [[la, c.from], [lb, c.to]]) { gl.bindBuffer(gl.ARRAY_BUFFER, s.b || none.b); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0); }
    gl.uniform1f(U.time, t); gl.uniform1f(U.form, c.form); gl.uniform1f(U.k, c.k); gl.uniform1f(U.pa, c.from.person); gl.uniform1f(U.pb, c.to.person); gl.uniform1f(U.dim, c.dim); gl.uniform1f(U.hs, c.hs);
    gl.uniform1f(U.dpr, dpr * c.fat * Math.max(w < 760 ? 1.05 : 1, h / 950) * Math.sqrt(N / count)); gl.uniform1f(U.asp, w / h); gl.uniform1f(U.scale, c.scale); gl.uniform2f(U.at, ...c.at); gl.uniform2f(U.mouse, mx, my); push += ((now - moved < 500 ? 1 : 0) - push) * Math.min(1, dt * 5); gl.uniform1f(U.push, push);
    gl.uniform2f(U.rot, rx + (Math.sin(t * .45) * .24 - .10) * c.sway, ry + Math.sin(t * .31) * .07 * c.sway);
    gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, count); wake();
  }
  box.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = cv.getBoundingClientRect(); mx = (e.clientX - b.left) / w * 2 - 1; my = 1 - (e.clientY - b.top) / h * 2; moved = performance.now(); tx = mx * .3 * c.sway; ty = -my * .12 * c.sway; });
  box.addEventListener('pointerleave', () => { mx = my = 9; tx = ty = 0; });
  cv.addEventListener('webglcontextlost', () => { c.vis = false; box.classList.add('lost'); if (box.parentNode.dataset && 'mind' in box.parentNode.dataset) box.parentNode.classList.add('lost'); });
  new IntersectionObserver(([e]) => { c.vis = e.isIntersecting; if (c.vis) { last = performance.now(); wake(); } if (c.seen) c.seen(c.vis); }, { rootMargin: '80px' }).observe(box);
  let was = 0; addEventListener('resize', () => { if (innerWidth !== was || innerWidth > 900) { was = innerWidth; c.size(); } });
  return c;
}
const small = innerWidth < 760 || innerHeight < 560;

/* The steps of a job. */
$$('[data-flow]').forEach(sec => {
  const stage = $('.stage', sec), cv = $('canvas', stage), steps = $$('li', sec), c = cloud(stage, cv, small ? 34000 : 90000); if (!c) return;
  sec.classList.add('live'); $('[data-stop]', sec).hidden = false;
  const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'none'; v.className = 'src'; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; stage.append(v);
  const still = new Image(), film = { b: null, person: 1 }, made = {}, bar = $('.bar i', sec); let at = -1, seen = -1, filming = false;
  const shape = n => n === 'film' ? film : made[n] || (made[n] = c.buffer(sample(c.N, SHAPES[n])));
  const side = matchMedia('(min-width:901px),(max-height:560px) and (min-width:600px)');
  c.place = (w, h) => {
    c.sway = 1; if (side.matches) { c.scale = Math.min(.70, w / h * .42); c.at = [.42, .02]; return; }
    /* on a phone the picture gets the room above the tallest step */
    const top = stage.getBoundingClientRect().top, free = Math.min(...steps.map(s => s.getBoundingClientRect().top)) - top - 34, up = 14;
    c.scale = Math.min(.5, w / h * .90, (free - up) / h / 1.1); c.at = [0, 1 - (free + up) / h];
  };
  const go = () => {
    const r = sec.getBoundingClientRect(), run = r.height - innerHeight, p = Math.max(0, Math.min(.9999, -r.top / run)), i = Math.floor(p * steps.length);
    c.want = r.top < innerHeight * .72 && r.bottom > innerHeight * .4 ? 1 : 0; bar.style.transform = `scaleX(${p > .999 ? 1 : p})`;
    if (i !== at) { at = i; steps.forEach((s, n) => s.classList.toggle('on', n === i)); c.show(shape(steps[i].dataset.shape)); }
    const near = steps[i].dataset.shape === 'film' || (steps[i + 1] || steps[i]).dataset.shape === 'film';
    if (near && !v.src) { still.onload = () => { if (seen < 0) c.put(still); }; still.src = sec.dataset.still; v.src = sec.dataset.flow; }
    if (near !== filming) { filming = near; near && c.vis && !hold ? v.play().catch(() => {}) : v.pause(); }
  };
  c.tick = () => { if (filming && v.readyState >= 2 && v.currentTime !== seen) { seen = v.currentTime; c.put(v); } };
  addEventListener('hold', e => { if (filming && c.vis) e.detail ? v.pause() : v.play().catch(() => {}); });
  c.seen = on => { if (filming) on && !hold ? v.play().catch(() => {}) : v.pause(); };
  document.fonts.load('700 40px Heros').catch(() => {}).then(() => { c.size(); go(); addEventListener('scroll', go, { passive: true }); addEventListener('resize', go);
    const rest = steps.map(s => s.dataset.shape).filter(n => n !== 'film'), idle = window.requestIdleCallback || (f => setTimeout(f, 120)), more = () => { const n = rest.shift(); if (n) { shape(n); idle(more); } }; idle(more); });
});

/* A name in big solid letters. The points fly in when it is on the screen; a tap throws them apart. */
$$('[data-mind]').forEach(sec => {
  const stage = $('.stage', sec), cv = document.createElement('canvas'), h2 = $('h2', stage); cv.setAttribute('aria-hidden', 'true'); stage.prepend(cv);
  const c = cloud(stage, cv, small ? 26000 : 130000); if (!c) return cv.remove();
  c.sway = .5; c.dim = .8; let key = '';
  c.place = (w, h) => {
    const b = stage.getBoundingClientRect(), r = h2.getBoundingClientRect(), wide = r.width / r.height * 1.06; if (!r.height) return;
    c.scale = r.height / h; c.at = [((r.left + r.width / 2 - b.left) / w) * 2 - 1, 1 - (r.top + r.height / 2 - b.top) / h * 2];
    c.hs = .42 / wide;
    /* the same light on every screen: points grow with the letters */
    c.fat = Math.min(2.2, Math.max(.8, Math.sqrt(r.width * r.height * .5 / c.N) / Math.max(w < 760 ? 1.05 : 1, h / 950)));
    const k = wide.toFixed(2); if (k === key) return; key = k;
    const n = 420 * parseFloat(getComputedStyle(h2).fontSize) / r.height, word = (x, W, H) => { face(x, n); try { x.letterSpacing = -n * .045 + 'px'; } catch (e) {} x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(h2.textContent, W / 2 - n * .02, H * .52); };
    c.show(Object.assign(c.buffer(sample(c.N, [[.10, word], [-.02, (x, W, H) => { grey(x, 90); word(x, W, H); }], [-.14, (x, W, H) => { grey(x, 60); word(x, W, H); }]], wide, 420)), { temp: 1 }));
  };
  const go = () => { const r = stage.getBoundingClientRect(); c.want = r.top < innerHeight * .55 && r.bottom > innerHeight * .3 ? 1 : 0; };
  cv.addEventListener('click', () => { c.form = 0; });
  document.fonts.load('700 40px Heros').catch(() => {}).then(() => { sec.classList.add('live'); c.size(); go(); addEventListener('scroll', go, { passive: true }); $('[data-stop]', sec).hidden = false; });
});

/* The last section: loose points, until something is typed. */
$$('[data-dust]').forEach(sec => {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); sec.prepend(cv);
  const c = cloud(sec, cv, small ? 16000 : 42000); if (!c) return cv.remove();
  const h2 = $('h2', sec), box = $('[name=website]', sec); let now = '', wait = 0; c.dim = .55; c.sway = .35;
  const name = s => s.trim().toLowerCase().replace(/^(https?:)?\/*(www\.)?/, '').split(/[/?#]/)[0].replace(/\s+/g, ' '), cut = s => [...s].slice(0, 40).join('').trim();
  c.place = (w, h) => { const was = c.wide + '|' + c.pad, b = sec.getBoundingClientRect(), r = h2.getBoundingClientRect(); c.scale = r.height / h; c.at = [0, 1 - (r.top - b.top + r.height * .5) / h * 2]; c.wide = Math.min(w, 1760) / r.height; c.sway = .3 / Math.max(1, c.wide); c.pad = parseFloat(getComputedStyle(h2.parentNode).paddingLeft) / r.height;
    if (now && was !== c.wide + '|' + c.pad) { clearTimeout(wait); wait = setTimeout(() => { now = ''; spell(); }, 160); } };
  const spell = () => {
    const s = cut(name(box.value)); if (s === now) return; now = s; sec.classList.toggle('typed', !!s); c.want = s ? 1 : 0; if (!s) return;
    const wide = Math.min(6, c.wide);
    c.show(Object.assign(c.buffer(sample(c.N, [[0, (x, W, H) => { let n = H * .8; face(x, n); const pad = H * c.pad / 2 + W * .012, k = (W - pad * 2) / x.measureText(s).width; if (k < 1) face(x, n *= k); x.textBaseline = 'middle'; x.fillText(s, pad, H * .5); }]], wide, 300)), { temp: 1 }));
  };
  box.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(spell, 140); });
  document.fonts.ready.then(() => { c.size(); $('[data-stop]', sec).hidden = false; if (box.value) spell(); addEventListener('pageshow', spell); });
});
})();
