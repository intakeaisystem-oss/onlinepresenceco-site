/* A person talking, drawn as a cloud of coloured points. Each point reads its brightness and its distance
   from a small video: left half is the picture, right half is how far away each part is. */
(() => {
const box = document.querySelector('[data-face]'); if (!box) return;
const done = () => document.documentElement.classList.add('formed'), picture = () => { dead = true; box.classList.add('still'); done(); };
let dead = false;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, cv = box.querySelector('canvas');
const gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
if (!gl || !gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) return picture();
cv.addEventListener('webglcontextlost', () => { picture(); v.pause(); });
const VS = `
precision highp float;
attribute vec2 uv; attribute vec4 r;
uniform sampler2D tex; uniform float time, form, burst, hue, dpr, scale, asp, push; uniform vec2 rot, at, mouse; uniform vec4 say;
varying vec3 col; varying float al;
vec3 ramp(float h){
  h = fract(h) * 7.; float i = floor(h), f = smoothstep(0., 1., h - i);
  vec3 c[8]; c[0]=vec3(1.,.33,.30); c[1]=vec3(1.,.62,.16); c[2]=vec3(1.,.88,.30); c[3]=vec3(.42,.92,.36);
  c[4]=vec3(.14,.90,.80); c[5]=vec3(.26,.60,1.); c[6]=vec3(.72,.46,1.); c[7]=c[0];
  vec3 a = c[0], b = c[1];
  for (int k = 0; k < 7; k++) if (float(k) == i) { a = c[k]; b = c[k + 1]; }
  return mix(a, b, f);
}
vec3 flow(vec3 p, float t){
  return vec3(sin(p.y*3.1+t)+sin(p.z*4.3-t*.7), sin(p.z*3.7+t*.9)+sin(p.x*4.1+t*.6), sin(p.x*3.3-t*.8)+sin(p.y*4.7+t*.5)) * .5;
}
void main(){
  float l = texture2D(tex, vec2(clamp(uv.x, .004, .996) * .5, uv.y * 1.3333 - .3333)).r;
  float d = texture2D(tex, vec2(.5 + clamp(uv.x, .006, .994) * .5, uv.y * 1.3333 - .3333)).r;
  float on = smoothstep(.08, .14, l), lum = clamp((l - .157) / .843, 0., 1.);
  vec3 p = vec3((uv.x - .5) * .5625, .5 - uv.y, 0.) * 2.;
  p.z = (d - .43) * 1.1; p.xy *= 1. - p.z * .12;
  /* the frame edge comes apart, so the body never ends in a straight line */
  float e = max(smoothstep(.80, 1.02, uv.y), smoothstep(.34, .5, abs(uv.x - .5)) * smoothstep(.35, .7, uv.y));
  p += flow(p * 2. + r.xyz, time * .25) * (.004 + e * e * .22) + (r.xyz - .5) * e * e * .35; p.y -= e * e * r.w * .3;
  /* the loose cloud it comes from */
  float an = r.x * 6.2832 + time * .05, u = r.y * 2. - 1., q = sqrt(1. - u * u), ra = .75 + .75 * pow(r.z, .6);
  vec3 s = vec3(q * cos(an) * 1.5, u * 1.05 - .1, q * sin(an)) * ra; s += flow(s * 1.3, time * .2) * .22;
  float k = clamp(form * 1.7 - r.w * .7, 0., 1.); k = k * k * (3. - 2. * k); k *= 1. - burst * step(.55, r.z) * .5;
  float stay = on * k; p = mix(s, p, stay);
  float cy = cos(rot.x), sy = sin(rot.x), cx = cos(rot.y), sx = sin(rot.y);
  p.xz = mat2(cy, -sy, sy, cy) * p.xz; p.yz = mat2(cx, -sx, sx, cx) * p.yz;
  float w = 3.4 / (3.4 - p.z);
  vec2 xy = p.xy * w * scale; xy.x /= asp; xy += at;
  vec2 m = (xy - mouse) * vec2(asp, 1.); float md = length(m); xy += normalize(m + 1e-4) / vec2(asp, 1.) * .09 * push * smoothstep(.26, 0., md);
  gl_Position = vec4(xy, 0., 1.);
  float h = p.x * .95 - p.y * .42 + p.z * .2 + time * .012 + .12 + hue;
  col = ramp(h); col = mix(col, vec3(1.), stay * smoothstep(.62, 1.05, lum) * .62);
  float lit = mix(.75, .13 + pow(lum, 1.6) * 1.15, stay);
  al = lit * mix(.35 + .65 * r.y, 1., stay) * (1. - e * .45) * mix(.55, 1., max(k * on, 1. - k));
  /* quieter behind the small text */
  vec2 q2 = abs(xy - say.xy) / say.zw; al *= mix(.26, 1., smoothstep(.5, 1.9, length(q2)));
  gl_PointSize = dpr * w * mix(1.1 + r.z * r.z * 2.2, (1.0 + lum * .75 + step(.988, r.z) * 1.5), stay) * max(scale, .7);
}`;
const FS = `precision mediump float; varying vec3 col; varying float al;
void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(col * al * smoothstep(.5, .22, d), 1.); }`;
const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return picture(); gl.useProgram(pr);
const U = {}; for (const n of ['time', 'form', 'burst', 'hue', 'dpr', 'scale', 'asp', 'rot', 'at', 'mouse', 'say', 'push']) U[n] = gl.getUniformLocation(pr, n);
const small = innerWidth < 760, N = small ? 70000 : 160000, A = new Float32Array(N * 6);
let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
/* evenly spread, closer together around the head, so the face stays clean */
const spread = (a, b, mid, wide, more) => { const n = 512, c = [0]; for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + .5) / n; c.push(c[i] + 1 + more * Math.exp(-(((x - mid) / wide) ** 2))); }
  return u => { const t = u * c[n]; let lo = 0, hi = n; while (hi - lo > 1) { const m = lo + hi >> 1; c[m] > t ? hi = m : lo = m; } return a + (b - a) * (lo + (t - c[lo]) / (c[lo + 1] - c[lo])) / n; }; };
const X = spread(0, 1, .37, .22, 1.6), Y = spread(.27, 1.02, .52, .20, 1.6);
for (let i = 0; i < N; i++) A.set([X((.5 + i * .7548776662466927) % 1), Y((.5 + i * .5698402909980532) % 1), R(), R(), R(), R()], i * 6);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, A, gl.STATIC_DRAW);
for (const [n, s, o] of [['uv', 2, 0], ['r', 4, 8]]) { const l = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 24, o); }
gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
const put = s => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, s);
gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 1);
/* a slow device draws fewer points */
let count = N, slow = 0, paused = false; const floor = small ? 40000 : 70000;
/* where the head is in each shot, so it stays in the picture on a narrow screen: [until this second, left to right] */
const HEAD = [[3.0, 0.461], [4.4, 0.447], [5.8, 0.496], [7.3, 0.296], [8.7, 0.414], [10.1, 0.496], [11.1, 0.469], [12.1, 0.568], [99, 0.418]]; let hx = HEAD[0][1];
let shot = 0, hue = 0, hueTo = 0, punch = 0, ready = false, t0 = 0, last = 0, seen = -1, form = 0, burst = 0, vis = true, rx = 0, ry = 0, tx = 0, ty = 0, mx = 9, my = 9, w, h, dpr;
const still = new Image(); still.onload = () => { if (!ready) { put(still); ready = true; wake(); } }; still.onerror = picture; still.src = box.dataset.still;
const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.className = 'src'; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; box.append(v); /* Safari only plays videos that are on the page */
if (!calm) { v.src = box.dataset.face; const E = ['click', 'touchend', 'keydown'], go = () => { if (!paused) v.play().then(() => E.forEach(e => removeEventListener(e, go)), () => {}); }; E.forEach(e => addEventListener(e, go)); go(); }
let push = 0, moved = -9e9, say = [9, 9, 1, 1]; const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); w = box.clientWidth; h = box.clientHeight; { const b = box.getBoundingClientRect(), s = box.querySelector('.say'); if (s) { const r = s.getBoundingClientRect(); say = [(r.left + r.width / 2 - b.left) / w * 2 - 1, 1 - (r.top + r.height / 2 - b.top) / h * 2, r.width / w * 1.05, r.height / h * 1.25]; } } const W = Math.round(w * dpr), H = Math.round(h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); } once(); };
let raf = 0; const once = () => { if (!raf && !dead) raf = requestAnimationFrame(draw); }, wake = () => { if (vis && !paused) once(); }; /* a new size clears the picture, so it is drawn once more even when paused */
function draw(now) {
  raf = 0; if (!ready) return; if (!t0) t0 = last = now;
  const dt = Math.min(.05, (now - last) / 1000), t = (now - t0) / 1000; { const gap = now - last; slow = gap > 42 && gap < 250 ? slow + 1 : Math.max(0, slow - .5); } last = now; if (slow > 24 && count > floor) { count = Math.max(floor, count * .6 | 0); slow = 0; }
  if (v.readyState >= 2 && v.currentTime !== seen) { const n = HEAD.findIndex(a => v.currentTime < a[0]); /* each cut knocks half the points loose, turns the colours and leans in */ if (n !== shot) { shot = n; if (seen > 0) { burst = 1; punch = 1; hueTo += .23; } } seen = v.currentTime; put(v); }
  const gone = Math.max(0, Math.min(1, scrollY / (h * .9)));
  const goal = 'loose' in box.dataset ? 0 : calm ? 1 : Math.min(1, Math.max(0, (t - .2) / 1.7)) * (1 - gone * 1.1);
  form = calm ? goal : form + (goal - form) * Math.min(1, dt * (boom > .05 ? 1.6 : 6)); boom *= Math.exp(-dt * 1.2); burst *= Math.exp(-dt * 6); punch *= Math.exp(-dt * 2.2); hue += (hueTo - hue) * Math.min(1, dt * 7);
  rx += (tx - rx) * Math.min(1, dt * 3); ry += (ty - ry) * Math.min(1, dt * 3);
  const wide = w > 900, tm = calm ? 0 : t;
  gl.uniform1f(U.time, tm); gl.uniform1f(U.form, Math.max(0, form)); gl.uniform1f(U.burst, burst); gl.uniform1f(U.hue, hue); gl.uniform1f(U.dpr, dpr * Math.max(small ? 1.28 : 1.06, h / 850) * Math.min(1, h / 560) * Math.sqrt(N / count));
  { const c = v.currentTime || 0, k = HEAD.find(a => c < a[0]); hx += (k[1] - hx) * Math.min(1, burst > .9 ? 1 : dt * 4); }
  const zoom = (wide ? 1.42 : Math.min(1.2, w / h * 2.0)) * (1 + punch * .09), off = (hx - .5) * 1.125 * zoom / (w / h); gl.uniform1f(U.asp, w / h);
  gl.uniform1f(U.scale, zoom); gl.uniform4f(U.say, ...say); gl.uniform2f(U.rot, rx + Math.sin(tm * .35) * (wide ? .30 : .14) - (wide ? .12 : 0), ry + Math.sin(tm * .27) * .05);
  gl.uniform2f(U.at, wide ? .34 - off * .5 : -off, wide ? .22 : .44); gl.uniform2f(U.mouse, mx, my); push += ((now - moved < 500 && boom < .1 ? 1 : 0) - push) * Math.min(1, dt * 5); gl.uniform1f(U.push, push);
  gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, count);
  if (form > .7 || 'loose' in box.dataset) done();
  if (!calm) wake();
}
box.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = box.getBoundingClientRect(); mx = (e.clientX - b.left) / w * 2 - 1; my = 1 - (e.clientY - b.top) / h * 2; moved = performance.now(); tx = mx * .35; ty = -my * .12; });
/* a tap throws the points apart, and they find their way back */
let boom = 0; cv.addEventListener('click', () => { if (!calm && !('loose' in box.dataset)) { boom = 1; form = Math.min(form, .12); wake(); } });
box.addEventListener('pointerleave', () => { mx = my = 9; tx = ty = 0; });
new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) { last = performance.now(); if (!calm && !paused) v.play().catch(() => {}); once(); } else v.pause(); }).observe(box);
const b = box.querySelector('[data-stop]'); if (b && !calm) b.hidden = false;
/* one Pause for the whole page: cloud.js listens too */
addEventListener('hold', e => { paused = e.detail; if (paused) v.pause(); else if (vis && !calm) { last = performance.now(); v.play().catch(() => {}); wake(); } });
addEventListener('resize', size); document.fonts.ready.then(size); size();
})();
