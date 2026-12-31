/* Home page scenes. Runs after site.js. */
(() => {
  const root = document.documentElement, $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const { motion, run } = window.site, site = window.site;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const inout = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out = t => 1 - Math.pow(1 - t, 3);
  const docTop = el => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
  const docLeft = el => { let x = 0; while (el) { x += el.offsetLeft; el = el.offsetParent; } return x; };
  const small = matchMedia('(max-width:44rem)'), oneCol = matchMedia('(max-width:60rem)'), upright = matchMedia('(max-width:62.5rem)');

  /* 1. opening row: its middle ad is the player's own frame, scaled down into the row */
  const rail = $('.rail'), track = $('.rail__track'), lead = $('.col--lead'), player = $('.player'), frame = $('.player__frame'), inner = $('.player__in'), nav = $('.nav');
  /* each moving part gets its own style: a value set on a parent makes the browser restyle everything inside it, every picture */
  const cols = $$('.col', track).filter(c => c !== lead), side = cols.map(c => c.compareDocumentPosition(lead) & 4 ? -1 : 1), note = $('.rail__note'), ui = $$('.player__say>*,.picks,.player__bar', player); let rr = -1, part = -1, seen = -1, noted = -1;
  const rowLoops = $$('video', track); let resting = false, m, last = -1, back = true;
  /* while one ad grows the others hold still: fewer videos to decode, one thing to follow */
  const rest = on => { if (on === resting) return; resting = on; rowLoops.forEach(v => { v.dataset.hold = on ? '1' : ''; run(v); }); };
  function measure() {
    const vw = root.clientWidth, vh = innerHeight;
    m = { vw, vh, lc: lead.offsetLeft + lead.offsetWidth / 2 };
    m.rx = small.matches ? docLeft(lead) + lead.offsetWidth / 2 : vw / 2; /* phones: the ad sits at the left margin, cards beside it */ m.ry = docTop(rail) + rail.offsetHeight / 2;
    m.px = docLeft(frame) + frame.offsetWidth / 2; m.py = docTop(frame) + frame.offsetHeight / 2;
    m.s0 = lead.offsetHeight / frame.offsetHeight; 
    /* one column: the ad lands while the player is still coming up, so nobody stops on a lone picture */
    m.end = Math.max(1, docTop(player) - nav.offsetHeight - (oneCol.matches ? vh * .35 : 0));
    last = rr = part = seen = noted = -1; track.style.setProperty('--x', -m.lc + 'px');
  }
  function place() {
    let p = clamp(scrollY / m.end); if (p > .985) p = 1; rest(p > .04);
    if (p === 1 && last === 1) return;
    if (p === last) return;
    /* back in the opening the row shows its own first ad again, never the same one twice */
    if (p < .4 && !back) { back = true; site.first && site.first(); } else if (p > .6) back = false;
    const e = inout(p), s = lerp(m.s0, 1, e);
    frame.style.transform = p === 1 ? 'none' : `translate(${lerp(m.rx - m.px, 0, e)}px,${lerp(m.ry - m.py, 0, p)}px) scale(${s})`;
    const r = Math.round(lerp(16, 24, e) / s), n = clamp(1 - p * 5), x = Math.round(e * m.vw * .2), u = oneCol.matches ? 1 : clamp((p - .55) / .3);
    if (r !== rr) inner.style.setProperty('--rr', (rr = r) + 'px'); /* a new corner means drawing the ad again, so only in whole steps */
    if (n !== noted) { noted = n; if (note) note.style.opacity = n; }
    if (x !== part) { part = x; cols.forEach((c, i) => { c.style.transform = `translateX(${x * side[i]}px)`; }); }
    if (u !== seen) { seen = u; ui.forEach(el => { el.style.opacity = u; }); }
    last = p;
  }

  /* graphic columns page upward like a feed, one at a time */
  const feeds = $$('.col--feed:not(.col--far) .feed'); let turnNo = 0;
  if (motion) {
    feeds.forEach(f => { const c = f.firstElementChild.cloneNode(true); c.setAttribute('aria-hidden', 'true'); f.append(c); f.i = 0; });
    setInterval(() => {
      if (site.halted || resting || document.hidden || !feeds.length) return;
      const f = feeds[turnNo++ % feeds.length], n = [...f.children].filter(c => c.offsetParent).length - 1; if (n < 1) return;
      if (f.i === n) { f.style.transition = 'none'; f.style.setProperty('--i', f.i = 0); f.offsetHeight; f.style.transition = ''; }
      f.style.setProperty('--i', ++f.i);
    }, 2600);
  }

  /* phones: the player shows two lines of the script until this is tapped */
  const sheet = $('.sheet', player), more = $('.sheet__all', sheet);
  more.addEventListener('click', () => { const on = sheet.classList.toggle('is-all'); more.setAttribute('aria-expanded', on); more.textContent = on ? 'Show less' : 'Show the whole script'; re(); });

  /* 2. the take: apart, stacked, flat again, then the slider opens in the same place */
  const take = $('.take'), stack = $('.stack'), turn = $('.turn'), L = n => $('.ly--' + n), ly = { cap: L('cap'), scr: L('scr'), snd: L('snd') }, steps = $$('.take__list li'), cmp = $('.take .cmp'), range = $('input', cmp), pair = $('video', cmp);
  if (motion) pair.dataset.hold = 1;
  let tm, tp = -1, shown = -1;
  const seg = (p, a, b, ease = inout) => ease(clamp((p - a) / (b - a)));
  function takeAt(p) {
    if (p > .2 && pair.preload !== 'auto') pair.preload = 'auto'; /* ready before it is needed */
    const open = seg(p, .06, .22) * (1 - seg(p, .69, .8)), k = tm.small ? .52 : 1, u = tm.h / 700 * k;
    stack.style.transform = `translateY(${open * (tm.small ? 4 : 9)}%) scale(${lerp(1, tm.scale, open)}) rotateX(${open * 55}deg)`;
    turn.style.transform = `rotateZ(${open * -40}deg)`;
    const flat = 1 - seg(p, .69, .8), gone = 1 - seg(p, .62, .69); /* screens and sound leave while the stack is still tilted */
    const put = (el, z, a, b, fade) => { const v = seg(p, a, b, out); el.style.transform = `translateZ(${(z * u * flat * lerp(1.9, 1, v)).toFixed(1)}px)`; el.style.opacity = fade ? v * gone : v; };
    put(ly.cap, seg(p, .32, .42) * 150 + 130, .16, .28); put(ly.scr, 140, .34, .46, 1); put(ly.snd, -150, .5, .6, 1);
    const live = p >= .81;
    if (live !== cmp.classList.contains('is-live')) { cmp.classList.toggle('is-live', live); live ? delete pair.dataset.hold : pair.dataset.hold = 1; run(pair); }
    if (!cmp.dataset.used) { const c = seg(p, .83, .95) * 50; range.value = c; cmp.style.setProperty('--c', c + '%'); cmp.classList.toggle('no-l', c < 28); cmp.classList.remove('no-r'); }
    const i = p < .16 ? 0 : p < .34 ? 1 : p < .5 ? 2 : !live ? 3 : 4;
    if (i !== shown) { shown = i; steps.forEach((s, j) => s.classList.toggle('is-on', i === j)); }
  }
  function takeMeasure() {
    const st = $('.take__stage'), mid = docLeft(st) + st.offsetWidth / 2, room = 2 * Math.min(mid, root.clientWidth - mid) - 20; /* tilted, the stack is 1.07 times as wide as it is tall */
    tm = { scale: Math.min(.86, room / (st.offsetHeight * 1.07)), top: docTop(take) - nav.offsetHeight, len: take.offsetHeight - innerHeight, h: st.offsetHeight, small: matchMedia('(max-width:60rem)').matches }; tp = -1; }
  function takeTick() {
    const want = clamp((scrollY - tm.top) / tm.len);
    if (want === tp) return;
    tp = tp < 0 || Math.abs(want - tp) < .0015 ? want : tp + (want - tp) * .22;
    takeAt(tp);
  }

  /* 3. thirty seconds: the playhead crosses as the strip passes */
  const strip = $('.strip'), beats = $$('.beat__art'), veil = $('.strip__veil'), head = $('.strip__head'), tb = $('b', head), secs = [0, 4, 10, 19, 25, 30]; let am, ax = -1, as = -1;
  function anaMeasure() { ax = -1; const b = strip.getBoundingClientRect(); am = beats.map(x => { const r = x.getBoundingClientRect(); return upright.matches ? [r.top - b.top, r.bottom - b.top] : [r.left - b.left, r.right - b.left]; }); }
  function anaTick() {
    const r = strip.getBoundingClientRect(), vh = innerHeight; if (r.top > vh * 1.2 || r.bottom < -vh * .2) return;
    const t = 30 * (upright.matches ? clamp((vh * .66 - r.top) / r.height) : clamp((vh * .82 - r.top) / (vh * .6)));
    let i = 0; while (i < 4 && t >= secs[i + 1]) i++;
    const end = am[4][1], half = upright.matches ? 16 : 28, x = Math.min(end - 3, lerp(am[i][0], am[i][1], (t - secs[i]) / (secs[i + 1] - secs[i])));
    if (x !== ax) { ax = x; veil.style.setProperty('--px', x + 'px'); head.style.setProperty('--px', x + 'px'); head.style.setProperty('--tx', clamp(x, half, end - half) - x + 'px'); } /* the time tag never leaves the strip */
    if (Math.floor(t) !== as) { as = Math.floor(t); tb.textContent = '0:' + String(as).padStart(2, '0'); }
  }

  const all = () => { measure(); if (motion) { takeMeasure(); anaMeasure(); } };
  all();
  let rz; const re = () => { clearTimeout(rz); rz = setTimeout(all, 80); };
  addEventListener('resize', re); addEventListener('load', re); document.fonts && document.fonts.ready.then(re);
  if (motion) {
    if (scrollY > innerHeight * .4) root.classList.remove('intro'); else setTimeout(() => root.classList.remove('intro'), 1300);
    const loop = () => { place(); takeTick(); anaTick(); requestAnimationFrame(loop); };
    place(); takeTick(); anaTick(); requestAnimationFrame(loop);
  }

  /* drawings that only move while they are on screen */
  const live = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('on', motion && e.isIntersecting)), { threshold: .15 });
  $$('.a-edit').forEach(e => live.observe(e));
})();
