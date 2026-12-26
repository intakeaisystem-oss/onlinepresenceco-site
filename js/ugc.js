/* Online Presence Co.: menu focus, the website field, the quote form, videos and cards.
   Every page still reads without this file. */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) { return null; } };

// The phone menu closes with Escape and keeps the keyboard inside while it is open.
const menu = $('[data-mnav]'), burger = $('[data-burger]'), shut = $('[data-close]'), rest = $$('.skip,header,main,footer');
let was = false;
new MutationObserver(() => { const on = menu.classList.contains('on'); if (on === was) return; was = on; rest.forEach(n => n.inert = on); (on ? shut : burger).focus(); }).observe(menu, { attributes: true, attributeFilter: ['class'] });
matchMedia('(min-width:901px)').addEventListener('change', e => { if (e.matches && menu.classList.contains('on')) { shut.click(); setTimeout(() => $('.brand').focus()); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('on')) shut.click(); });

// Website field: carried to the form in this tab only, so it never sits in the address or reaches the ad pixel.
$$('[data-ask]').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); store('opc_site', f.website.value.trim()); location.href = '/quote/?for=line#form'; }));
const job = $('[data-job]');
if (job) {
  const q = $('[data-quote]'), p = new URLSearchParams(location.search), site = p.get('website') || store('opc_site'), box = $('.form [name=website]'), send = $('[data-send]');
  const sync = () => {
    job.hidden = job.disabled = !q.checked; if (!send.disabled) send.textContent = q.checked ? 'Send it' : 'Send me my line';
    $$('[data-for]').forEach(d => d.hidden = (d.dataset.for === 'quote') !== q.checked);
  };
  if (site && !box.value) box.value = site.slice(0, 200);
  const sent = /[?&]sent=1/.test(location.search);
  if ((sent ? store('opc_want') : p.get('for')) !== 'line') q.checked = true;
  $$('.want input').forEach(r => r.addEventListener('change', sync)); sync(); addEventListener('pageshow', sync);
  $('.form').addEventListener('submit', () => store('opc_want', q.checked ? 'quote' : 'line'));
  if (sent) { $('[data-line]').hidden = store('opc_want') !== 'line'; store('opc_site', null); }
}

// Pictures of videos further down load as they get close.
const po = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.poster = e.target.dataset.poster; po.unobserve(e.target); } }), { rootMargin: '900px' });
$$('video[data-poster]').forEach(v => po.observe(v));

// Videos: one tap plays with sound, another stops it, and starting one stops the rest.
const players = $$('[data-player]');
const PATH = { play: 'M4 2l13 8-13 8z', pause: 'M4 2h4v16H4zM12 2h4v16h-4z' };
players.forEach(box => {
  const v = $('video', box), b = $('[data-play]', box), name = v.getAttribute('aria-label');
  const sync = () => { const on = !v.paused; box.classList.toggle('on', on); $('path', b).setAttribute('d', on ? PATH.pause : PATH.play); b.setAttribute('aria-label', (on ? 'Pause: ' : 'Play: ') + name); };
  b.onclick = () => { if (!v.paused) return v.pause(); players.forEach(o => { if (o !== box) $('video', o).pause(); }); const p = v.play(); if (p) p.catch(sync); };
  ['play', 'pause'].forEach(e => v.addEventListener(e, sync));
  v.addEventListener('ended', () => { v.currentTime = 0; });
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); }).observe(box);
});

// Pause: stops everything that moves by itself, on the whole page.
$$('[data-stop]').forEach((b, _, all) => b.onclick = () => { const on = b.textContent === 'Pause'; all.forEach(x => x.textContent = on ? 'Play' : 'Pause'); dispatchEvent(new CustomEvent('hold', { detail: on })); });

// Before and after: one file holds both pictures side by side, so they stay in step. The line between them can be dragged.
$$('[data-pair]').forEach(box => {
  const v = $('video', box), cv = $('canvas', box), x = cv.getContext('2d'), range = $('input', box), words = $$('[data-at]', box.closest('.wrap')); let at = .5, raf = 0, touched = false, img = null;
  const draw = () => {
    raf = 0; const src = v.readyState >= 2 && (v.currentTime > 0 || !img) ? v : img; if (!src) return;
    const w = cv.width, h = cv.height, s = (src.videoWidth || src.naturalWidth) / 2, y = src.videoHeight || src.naturalHeight, k = Math.round(at * w);
    x.drawImage(src, s, 0, s, y, 0, 0, w, h); if (k > 0) x.drawImage(src, 0, 0, s * k / w, y, 0, 0, k, h);
    box.style.setProperty('--at', at * 100 + '%'); const t = v.currentTime; words.forEach(n => n.classList.toggle('now', !v.paused && t >= +n.dataset.at && t < +n.dataset.to));
    if (!v.paused) wake();
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const set = n => { at = Math.max(0, Math.min(1, n)); range.value = Math.round(at * 100); box.classList.toggle('lo', at < .37); box.classList.toggle('hi', at > .61); range.setAttribute('aria-valuetext', `${Math.round(at * 100)}% phone take, ${100 - Math.round(at * 100)}% finished ad`); wake(); };
  const move = e => { touched = true; const r = cv.getBoundingClientRect(); set((e.clientX - r.left) / r.width); };
  const grip = $('.grip', box); for (const n of [cv, grip]) { 
    /* a finger may only be scrolling the page: wait until it goes sideways, or lifts without moving */
    let from = null, drag = false;
    n.addEventListener('pointerdown', e => { from = e; drag = e.pointerType !== 'touch'; n.setPointerCapture(e.pointerId); if (drag) move(e); });
    n.addEventListener('pointermove', e => { if (!from) return; const x = Math.abs(e.clientX - from.clientX); if (!drag && x > 6 && x > Math.abs(e.clientY - from.clientY)) drag = true; if (drag) move(e); });
    n.addEventListener('pointerup', e => { if (from && !drag) move(e); from = null; }); n.addEventListener('pointercancel', () => { from = null; });
  }
  range.addEventListener('input', () => { touched = true; set(range.value / 100); });
  ['play', 'pause', 'seeked', 'loadeddata'].forEach(e => v.addEventListener(e, wake));
  new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); img = new Image(); img.onload = wake; img.src = v.dataset.poster; }, { rootMargin: '900px' }).observe(box);
  /* it moves once by itself, to show that it can */
  if (!calm) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); const t0 = performance.now(), run = n => { const t = (n - t0) / 2400; if (touched || t > 1) return touched || set(.5); set(.5 + Math.sin(t * Math.PI * 2) * .3 * (1 - t * .3)); requestAnimationFrame(run); }; requestAnimationFrame(run); }, { threshold: .6 }).observe(box);
});

// Cards: the buttons move one card at a time and switch off at each end.
$$('[data-cards]').forEach(list => {
  const back = $('[data-back]'), next = $('[data-next]'), step = () => list.children[1].offsetLeft - list.children[0].offsetLeft;
  const move = d => list.scrollBy({ left: d * step(), behavior: calm ? 'auto' : 'smooth' });
  const ends = () => { back.setAttribute('aria-disabled', list.scrollLeft < 4); next.setAttribute('aria-disabled', list.scrollLeft > list.scrollWidth - list.clientWidth - 4); };
  back.onclick = () => move(-1); next.onclick = () => move(1); list.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends();
});
})();
