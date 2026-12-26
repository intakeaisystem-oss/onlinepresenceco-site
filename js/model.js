/* The living 3D models. Engine: brain.js (three.js, and brain code from ZacharySF/kitty, both MIT; see brain-LICENSE.txt).
   The points are generated here and stand for nothing private. A still picture shows first, and stays if WebGL is missing. */
import { createBrainScene, brainGroups, brainStyle, layoutBrain, brainShell, BRAIN_HUB, BRAIN_REACH } from "./brain.js";

const HUE = ["#ff5f6d", "#ffb02e", "#4fe06a", "#37c8ff", "#b57bff", "#ff7ad1", "#ffe14a"];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = matchMedia("(max-width: 900px)").matches;
const live = new Map();

/** Places the points in a worker; where that is not possible, here. */
function work(data, options, layout) {
  const here = () => ({ place: layoutBrain(data, brainGroups(data, "section", options), layout), shell: layout === "anatomy" ? brainShell() : null });
  return new Promise((done) => {
    let w; try { w = new Worker(new URL("./model-work.js", import.meta.url), { type: "module" }); } catch (e) { return done(here()); }
    w.onmessage = (e) => { done(e.data); w.terminate(); };
    w.onerror = () => { done(here()); w.terminate(); };
    w.postMessage({ data, options, layout });
  });
}

async function build(host) {
  const kind = host.dataset.model, layout = kind === "glass" ? "anatomy" : kind;
  const names = (host.dataset.parts || "a,b,c,d,e,f").split(","), named = !!host.dataset.parts;
  const total = +(host.dataset.points || 0) || (small ? 2400 : 5600);
  const stage = host.parentElement.querySelector("[data-stage]") || host;
  const labels = document.createElement("div"), over = document.createElement("canvas"), ctx = over.getContext("2d");
  labels.className = "lobes"; over.className = "sparks";
  let model = null, sparks = [], wire = null, raf = 0, on = -1;

  const rows = [];
  // Each part gets a few bigger points with smaller ones around them, as in a real brain of notes.
  names.forEach((name, g) => {
    const n = Math.round(total / names.length) - g * 2;
    let parent = null;
    for (let k = 0; k < n; k++) {
      const id = `${kind}-${g}-${k}`;
      if (k % 6 === 0) parent = id;
      rows.push({ id, label: name, section: name, type: k % 6 ? "Section" : "Note", at: new Date(1.7e12 + ((k * 7919) % n) * 864e5 / 4).toISOString(), parent: k % 6 ? parent : null, kind: "record" });
    }
  });
  const data = { sections: names.map((id) => ({ id, label: id, group: "g" })), nodes: rows };
  const options = { overrides: Object.fromEntries(names.map((n, i) => [n, HUE[i % HUE.length]])) };
  const { place, shell } = await work(data, options, layout);
  const scene = createBrainScene(host, { reducedMotion: still, onHover() {}, onPick() {}, onFrame: follow, onBirth(done) { if (done) requestAnimationFrame(() => host.classList.add("on")); } });
  host.append(over, labels);
  scene.setMotion(!still, kind === "wheel" ? 0.35 : 0.5);

  const glass = kind === "glass";
  model = brainGroups(data, "section", options);
  const style = brainStyle(data, model), P = place.positions, C = style.colors, G = place.groups, A = place.anchors;
  if (layout === "anatomy") {
    // Where two parts meet their colours run into each other, so the brain reads as one thing.
    const soft = (place.radius * 0.3) ** 2;
    for (let i = 0; i < rows.length; i++) {
      const s = [0, 0, 0]; let sum = 0;
      model.groups.forEach((m, k) => {
        const w = Math.exp(-((P[i * 3] - A[k * 3]) ** 2 + (P[i * 3 + 1] - A[k * 3 + 1]) ** 2 + (P[i * 3 + 2] - A[k * 3 + 2]) ** 2) / soft) * (k === G[i] ? 2.2 : 1);
        m.rgb.forEach((v, q) => { s[q] += v * w; }); sum += w;
      });
      if (sum > 0.02) s.forEach((v, q) => { C[i * 3 + q] = C[i * 3 + q] * 0.42 + (v / sum) * 0.58; });
    }
  }
  rows.forEach((r, i) => { style.sizes[i] = (r.parent ? 0.72 : 1.3) * (glass ? 0.8 : 1) * (small ? 1.25 : 1) * (layout === "anatomy" ? 1 : 1.9); });
  scene.setCloud({ positions: P, colors: C, sizes: style.sizes, seeds: style.seeds, births: place.births, groups: G },
    { center: place.center, radius: place.radius, turnAxis: place.turnAxis, view: place.view, lineAlpha: 0.05, anchors: A, regions: null }, false);
  const net = place.network, rim = glass ? [1.5, 1.9, 2.2] : [0.62, 0.74, 0.76];
  if (net) {
    const c = new Float32Array(net.count * 3), dim = glass ? 0.3 : 1, tone = (i) => (model.groups[i] ? model.groups[i].rgb : [0.62, 0.74, 0.76]);
    for (let k = 0; k < net.count; k++) {
      const a = tone(net.groups[k]), b = tone(net.others[k]), t = net.mixes[k];
      for (let q = 0; q < 3; q++) c[k * 3 + q] = (a[q] + (b[q] - a[q]) * t) * dim;
    }
    scene.setNetwork({ network: net, colors: c, hub: BRAIN_HUB, reach: BRAIN_REACH });
  }
  if (shell) scene.setShell({ ...shell, color: rim, film: glass ? 1 : 0 });

  const groupOf = names.map((n) => model.groups.findIndex((g) => g.key === n));
  // On the spheres a name sits in the middle of its own sphere: the middle of a few of its points.
  const mids = kind === "spheres" ? groupOf.map((g) => { const m = []; for (let i = 0; i < rows.length; i += 23) if (G[i] === g) m.push(i); return m; }) : null;
  const spot = (i) => {
    if (!mids) return scene.anchorPoint(groupOf[i]);
    const s = mids[i].map((k) => scene.screenPoint(k)).filter(Boolean);
    return s.length ? { x: s.reduce((a, p) => a + p.x, 0) / s.length, y: s.reduce((a, p) => a + p.y, 0) / s.length } : null;
  };
  if (named) names.forEach((n, i) => {
    const s = document.createElement("span"); s.textContent = n; s.style.setProperty("--c", HUE[i % HUE.length]); labels.append(s);
  });

  function frame() {
    const h = host.getBoundingClientRect(), s = stage.getBoundingClientRect(), r = Math.min(1.5, devicePixelRatio || 1);
    scene.setInsets(Math.max(0, s.left - h.left), Math.max(0, h.right - s.right), Math.max(0, s.top - h.top), Math.max(0, h.bottom - s.bottom));
    over.width = Math.round(h.width * r); over.height = Math.round(h.height * r); ctx.setTransform(r, 0, 0, r, 0, 0);
  }
  /** Names follow their part. One that would cover another, or leave the picture, steps aside. */
  function follow() {
    if (!named) return;
    const h = host.getBoundingClientRect(), s = stage.getBoundingClientRect(), taken = [];
    [...labels.children].forEach((n, i) => {
      const p = spot(i), w = (n.w ||= n.offsetWidth), t = (n.t ||= n.offsetHeight);
      let ok = false;
      if (p) for (const dy of [0, -34, 34, -68, 68]) {
        const x = Math.max(s.left - h.left, Math.min(s.right - h.left - w, p.x - h.left - w / 2)), y = p.y - h.top - t / 2 + dy;
        if (y > s.top - h.top - 6 && y + t < s.bottom - h.top + 6 && taken.every((q) => x + w + 8 < q[0] || x > q[0] + q[2] + 8 || y + t + 4 < q[1] || y > q[1] + t + 4)) {
          n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; taken.push([x, y, w]); ok = true; break;
        }
      }
      n.style.opacity = ok ? "" : "0";
    });
  }
  // A thought: one point fires and fine lines run to what lies around it.
  function think(g = -1) {
    if (still || document.hidden || !visible) return;
    let i = Math.floor(Math.random() * rows.length);
    if (g >= 0) for (let n = 0; n < 400 && G[i] !== g; n++) i = Math.floor(Math.random() * rows.length);
    const near = [];
    for (let n = 0; n < 900; n++) {
      const k = Math.floor(Math.random() * rows.length);
      if (k !== i && G[k] === G[i]) near.push([(P[k * 3] - P[i * 3]) ** 2 + (P[k * 3 + 1] - P[i * 3 + 1]) ** 2 + (P[k * 3 + 2] - P[i * 3 + 2]) ** 2, k]);
    }
    near.sort((a, b) => a[0] - b[0]);
    const c = model.groups[G[i]].rgb.map((v) => Math.round(255 * (v * 0.55 + 0.45)));
    sparks.push({ i, to: near.slice(0, 14).map((x) => x[1]), born: performance.now(), color: `rgb(${c})` });
    if (sparks.length > 5) sparks.shift();
    scene.touch([i]); wake();
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };
  function draw(now) {
    raf = 0; const h = host.getBoundingClientRect(); ctx.clearRect(0, 0, h.width, h.height); ctx.lineCap = "round";
    sparks = sparks.filter((s) => now - s.born < 2400);
    for (const s of sparks) {
      const a = scene.screenPoint(s.i); if (!a) continue;
      const t = (now - s.born) / 2400, grow = 1 - (1 - Math.min(1, t / 0.3)) ** 3;
      ctx.strokeStyle = s.color; ctx.lineWidth = 0.9; ctx.globalAlpha = 0.75 * Math.min(1, t / 0.06) * (1 - t) ** 1.4; ctx.beginPath();
      for (const k of s.to) { const b = scene.screenPoint(k); if (b) { ctx.moveTo(a.x - h.left, a.y - h.top); ctx.lineTo(a.x - h.left + (b.x - a.x) * grow, a.y - h.top + (b.y - a.y) * grow); } }
      ctx.stroke();
    }
    if (wire && now - wire.born < 2600) { line(wire, now, h); wake(); } else wire = null;
    ctx.globalAlpha = 1;
    if (sparks.length) wake();
  }
  /** A line of light from the video to the part of the ad being spoken. */
  function line(w, now, h) {
    const f = w.from.getBoundingClientRect(), b = scene.anchorPoint(w.g); if (!b) return;
    const a = { x: (b.x < f.left ? f.left : b.x > f.right ? f.right : b.x) - h.left, y: Math.min(f.bottom, Math.max(f.top, b.y)) - h.top }, z = { x: b.x - h.left, y: b.y - h.top };
    const age = now - w.born, grow = 1 - (1 - Math.min(1, age / 500)) ** 3, seen = Math.min(1, age / 200) * Math.min(1, (2600 - age) / 1000), m = { x: (a.x + z.x) / 2, y: Math.min(a.y, z.y) - 40 };
    const q = (t) => [(1 - t) ** 2 * a.x + 2 * t * (1 - t) * m.x + t * t * z.x, (1 - t) ** 2 * a.y + 2 * t * (1 - t) * m.y + t * t * z.y];
    ctx.strokeStyle = w.color; ctx.beginPath(); ctx.moveTo(a.x, a.y);
    for (let i = 1; i <= 20; i++) ctx.lineTo(...q((i / 20) * grow));
    ctx.globalAlpha = seen * 0.16; ctx.lineWidth = 7; ctx.stroke(); ctx.globalAlpha = seen * 0.9; ctx.lineWidth = 1.4; ctx.stroke();
  }

  let visible = true;
  // Nothing is drawn while the model itself is off the screen.
  new IntersectionObserver((e) => { const v = e[e.length - 1].isIntersecting; if (v !== visible) { visible = v; scene.setActive(v); } }).observe(stage);
  // At rest the parts drift apart and flow back together.
  const rest = kind === "spheres" ? [[0.4, 0.01, 4, 9e9]] : kind === "wheel" ? [[0, 0.01, 4, 9e9]] : host.dataset.loose ? [[0.9, 0.05, 5, 9e9]] : glass ? [[0, 0.012, 3, 14e3], [0.3, 0.03, 6, 12e3]] : [[0, 0.012, 3, 11e3], [small ? 0.22 : 0.34, 0.035, 6, 13e3]];
  let beat = 0;
  (function breathe() { const [p, f, s, ms] = rest[beat++ % rest.length]; scene.setPart(still && kind !== "spheres" ? (host.dataset.loose ? 0.9 : 0) : p, f, s); if (!still && ms < 1e6) setTimeout(breathe, ms); })();
  if (!still && layout === "anatomy") setInterval(think, 1900);
  if (small) scene.setPace(50);
  new ResizeObserver(() => { for (const n of labels.children) n.w = n.t = 0; frame(); }).observe(host);
  frame();
  document.fonts.ready.then(() => { for (const n of labels.children) n.w = n.t = 0; });

  live.set(host, (i, from) => {
    if (i === on) return; on = i;
    [...labels.children].forEach((n, k) => n.classList.toggle("now", k === i));
    if (i < 0) return;
    const g = groupOf[i], lit = []; for (let k = 0; k < rows.length; k += 14) if (G[k] === g) lit.push(k);
    scene.touch(lit);
    if (from && !still) { wire = { from, g, color: HUE[i % HUE.length], born: performance.now() }; think(g); wake(); }
  });
  // The ad was already playing while the model loaded.
  const ad = document.querySelector("video[data-part]");
  if (named && kind === "anatomy" && ad) live.get(host)(+ad.dataset.part, ad.parentNode);
}

/** The hero ad says which of its parts is being spoken. */
document.addEventListener("ad-part", (e) => { for (const say of live.values()) say(e.detail.part, e.detail.from); });

const start = () => {
  const seen = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    build(e.target).catch((err) => { e.target.replaceChildren(...e.target.querySelectorAll("picture")); e.target.classList.remove("on"); console.warn("3D model not drawn:", err); });
  }), { rootMargin: "200px" });
  document.querySelectorAll("[data-model]").forEach((n) => seen.observe(n));
};
if (document.readyState === "complete") start(); else addEventListener("load", start);
