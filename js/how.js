/* /how-it-works/: one red line through every step. It is measured from the [data-pt] marks in the page, so it fits any width. */
(() => {
  const box = document.querySelector('.run6'), svg = box && box.querySelector('.thread'), path = svg && svg.querySelector('path');
  if (!path) return;
  const motion = window.site && site.motion, rad = Math.PI / 180;
  const stacked = matchMedia('(max-width:60rem)');
  let len = 0, deep = [], tick = 0;
  const lay = () => {
    const b = box.getBoundingClientRect(), W = b.width, H = b.height;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pts = [...box.querySelectorAll('[data-pt]')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return { x: r.left - b.left, y: r.top - b.top, a: +e.dataset.pt * rad }; });
    let d = `M${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], far = Math.hypot(q.x - p.x, q.y - p.y) * .5, k = stacked.matches ? Math.min(far, Math.max(16, (q.y - p.y) * .7)) : Math.max(60, far); /* one column: no loops back over the words */
      d += `C${p.x + Math.cos(p.a) * k} ${p.y + Math.sin(p.a) * k} ${q.x - Math.cos(q.a) * k} ${q.y - Math.sin(q.a) * k} ${q.x} ${q.y}`;
    }
    /* it ends as the tick on step six */
    const t = box.querySelector('[data-tick]').getBoundingClientRect(), l = pts[pts.length - 1], x = t.left - b.left, y = t.top - b.top, w = t.width, gx = x - w * .5;
    d += `C${l.x} ${l.y + w * 1.2} ${gx - w * .6} ${y - w * .55} ${x} ${y}L${x + w * .36} ${y + w * .38}L${x + w} ${y - w * .42}`;
    path.setAttribute('d', d); len = path.getTotalLength();
    /* how far down the page the line has got after each hundredth of its length */
    deep = []; let m = 0; for (let i = 0; i <= 240; i++) { m = Math.max(m, path.getPointAtLength(len * i / 240).y); deep.push(m); }
    if (motion) { path.style.strokeDasharray = len; draw(); }
  };
  const draw = () => {
    tick = 0;
    const y = innerHeight * .72 - box.getBoundingClientRect().top; let i = 0;
    while (i < 240 && deep[i + 1] <= y) i++;
    const f = i >= 240 ? 1 : (i + Math.min(1, Math.max(0, (y - deep[i]) / Math.max(1, deep[i + 1] - deep[i])))) / 240;
    path.style.strokeDashoffset = len * (1 - f);
  };
  lay(); new ResizeObserver(lay).observe(box); document.fonts && document.fonts.ready.then(lay);
  if (motion) addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(draw); }, { passive: true });
})();

/* step six: the finished ad plays in the phone. The quote below writes out what its lines add up to. */
(() => {
  const v = document.querySelector('.done video'), b = document.querySelector('.done__play');
  if (v && b) { v.controls = false; b.addEventListener('click', () => { b.hidden = true; v.controls = true; v.play(); v.focus(); }); v.addEventListener('ended', () => { v.load(); v.controls = false; b.hidden = false; }); }
  const f = document.querySelector('.q4'), out = document.querySelector('.buy4__say span');
  if (!f) return;
  const on = id => f.querySelector('#' + id).checked, pick = o => Object.entries(o).find(([k]) => on(k))[1];
  const say = () => {
    const x = [on('x1') && 'more openings to test', on('x2') && 'posting', on('x3') && 'running the ads'].filter(Boolean);
    const list = x.length > 1 ? x.slice(0, -1).join(', ') + ' and ' + x[x.length - 1] : x[0];
    out.textContent = pick({ v1: 'One video', v2: 'A few videos', v3: 'New videos every month' }) + pick({ e1: ' of a straight talk to camera', e2: ' with captions', e3: ' with captions, screens and product shots' }) + pick({ w1: ', for your own page', w2: ', for paid ads', w3: ', for your page and paid ads' }) + (list ? '. Plus ' + list : '') + '.';
  };
  f.addEventListener('change', say); f.addEventListener('submit', e => e.preventDefault()); say();
})();
