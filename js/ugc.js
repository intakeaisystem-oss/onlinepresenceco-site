/* Online Presence Co.: menu focus, video players, hero captions, the line picker, the cut map and the website field.
   Every section still reads without this file. */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) { return null; } };

// The phone menu closes with Escape and keeps the keyboard inside while it is open.
const menu = $('[data-mnav]'), burger = $('[data-burger]'), shut = $('[data-close]'), rest = $$('.skip,header,main,footer');
let was = false;
new MutationObserver(() => { const on = menu.classList.contains('on'); if (on === was) return; was = on; rest.forEach(n => n.inert = on); (on ? shut : burger).focus(); }).observe(menu, { attributes: true, attributeFilter: ['class'] });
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
  if (p.get('for') !== 'line') q.checked = true;
  $$('.want input').forEach(r => r.addEventListener('change', sync)); sync(); addEventListener('pageshow', sync);
  $('.form').addEventListener('submit', () => store('opc_want', q.checked ? 'quote' : 'line'));
  if (/[?&]sent=1/.test(location.search)) { $('[data-line]').hidden = store('opc_want') !== 'line'; store('opc_site', null); }
}

// Pictures of videos further down load as they get close.
const po = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.poster = e.target.dataset.poster; po.unobserve(e.target); } }), { rootMargin: '900px' });
$$('video[data-poster]').forEach(v => po.observe(v));

// Players. Only one thing on the page has sound at a time, and a video the visitor paused stays paused.
const players = []; let quiet = () => {};
const hush = v => { players.forEach(o => { if (o !== v) o.muted = true; }); };
const icon = { play: '<path d="M4 2l13 8-13 8z"/>', pause: '<path d="M4 2h4v16H4zM12 2h4v16h-4z"/>', off: '<path d="M1 7h4l5-5v16l-5-5H1zM12.5 7.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="2"/>', on: '<path d="M1 7h4l5-5v16l-5-5H1z"/><path d="M13 6q3 4 0 8M16 4q4.500 6 0 12" fill="none" stroke="currentColor" stroke-width="2"/>' };
const go = v => { const p = v.play(); if (p) p.catch(() => {}); };
$$('[data-player]').forEach(box => {
  const v = $('video', box), s = $('[data-sound]', box), b = $('[data-play]', box), hero = v.id === 'heroVid', what = hero ? '' : ': ' + v.getAttribute('aria-label').replace(/^Ad: /, '');
  players.push(v); v.held = !hero || calm;
  const set = (el, i, t) => { el.innerHTML = `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">${icon[i]}</svg><span>${t}</span>`; el.setAttribute('aria-label', t + what); };
  const sync = () => { v.paused ? set(b, 'play', 'Play') : set(b, 'pause', 'Pause'); v.muted ? set(s, 'off', 'Unmute') : set(s, 'on', 'Mute'); };
  ['play', 'pause', 'volumechange'].forEach(e => v.addEventListener(e, sync));
  s.onclick = () => { if (v.muted) { quiet(); hush(v); v.muted = false; if (hero) v.currentTime = 0; v.held = false; go(v); } else v.muted = true; };
  b.onclick = () => { if (v.paused) { v.held = false; if (!hero) { quiet(); hush(v); v.muted = false; players.forEach(o => { if (o !== v && o.id !== 'heroVid') { o.held = true; o.pause(); } }); } go(v); } else { v.held = true; v.pause(); } };
  if (calm) { v.removeAttribute('autoplay'); v.pause(); }
  sync();
});
const io = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: i }) => { if (i && !v.held) go(v); else if (!i) v.pause(); }), { threshold: .2 });
players.forEach(v => io.observe(v));

// Hero captions land with the spoken words: [colour, start, first line, start, second line].
const hv = $('#heroVid');
if (hv) {
  const T = [['yellow', .1, 'You’re probably', .8, 'losing customers'], ['yellow', 1.4, 'that you never', 2.1, 'even knew existed.'], ['green', 3.2, 'What’s the first', 3.95, 'thing someone does'], ['green', 5, 'when they hear', 5.32, 'about your business?'], ['blue', 6.5, 'They', 6.63, 'Google you.'], ['violet', 7.55, 'If your business', 8.2, 'is hard to find,'], ['pink', 9.25, 'your website', 9.8, 'is outdated,'], ['orange', 10.85, 'and if your', 11.35, 'competitor looks'], ['orange', 12.1, 'better than you,', 99, ''], ['red', 13.05, 'who do you think', 13.55, 'they’re going to'], ['red', 13.95, 'call first?', 99, '']];
  const sp = $('#spoken'); let last = '';
  const caption = () => {
    const t = hv.currentTime + .05; let g = T[0]; for (const x of T) if (t >= x[1]) g = x;
    const two = t >= g[3], k = g[1] + '' + two; if (k === last) return; last = k;
    sp.style.setProperty('--slab', `var(--${g[0]})`); sp.textContent = '';
    [g[2], two ? g[4] : ''].forEach((w, i) => { if (!w) return; if (i) sp.append(document.createElement('br')); const e = document.createElement('span'); e.className = 'slab'; e.textContent = w; sp.append(e); });
  };
  sp.style.setProperty('--slab', 'var(--yellow)');
  (function loop() { if (!hv.paused) caption(); requestAnimationFrame(loop); })();
  hv.addEventListener('seeked', caption);
}

// Picker
const pick = $('#pick');
if (pick) {
  const K = [
    ['App', ['You paid for three streaming services to watch one show.', 'For an app that tracks subscriptions. The viewer can check it against their own bank statement.'], ['You took a photo of that receipt so you wouldn’t lose it. Where is it?', 'For an expenses app. Most people would have to go and look, and looking is the problem the app fixes.']],
    ['Software', ['Someone on your team is retyping a spreadsheet right now.', 'For software that connects two systems. It describes a job the boss has probably seen someone doing.'], ['Your new hire asked where that file is again this morning.', 'For a shared workspace. It describes an ordinary morning and leaves the product for the second line.']],
    ['Skincare', ['Go and check the date on your sunscreen.', 'It gives the viewer something to do before we mention a product.'], ['There are six bottles in your shower. You use two.', 'For a brand that sells fewer products. It makes the case before the product shows up.']],
    ['Food and drink', ['You threw out a bag of spinach again this week.', 'For a meal kit or frozen greens. Plenty of people who cook have done it.'], ['It’s 3 p.m. and you’re standing at the vending machine.', 'For a snack brand. It says when and where the craving hits.']],
    ['Home services', ['That brown spot on your ceiling was smaller last month.', 'For a roofer. Anyone with a stain will look up, and everyone else can scroll on.'], ['You’ve been jiggling that toilet handle for a year.', 'For a plumber. People live with it until someone mentions it.']],
    ['Gym', ['You’re still paying for the gym you stopped going to.', 'For a gym with month-to-month plans. It starts with the bill they already resent.'], ['You took the elevator to the second floor today.', 'It’s a small thing to be caught doing, so it can be said with a smile.']],
    ['Pet brand', ['Your dog heard you open the cheese from upstairs.', 'For a treat brand. Dog owners will recognize it.'], ['Turn the bag over and read the third ingredient.', 'For a food brand with a short label. The viewer checks the claim in their own kitchen.']],
    ['Dentist', ['You’ve been chewing on the left side since August.', 'For someone putting off a bad tooth. It describes what they do at dinner and never mentions a dentist.'], ['What year was your last cleaning?', 'The viewer has to stop and work out the answer.']]];
  const kinds = $('#kinds'), line = $('#line'), why = $('#why'), out = $('.line-out'); let ki = 0, li = 0;
  const show = move => { const [a, b] = K[ki][1 + li]; line.textContent = a; why.textContent = b; $$('button', kinds).forEach((x, i) => x.setAttribute('aria-pressed', i === ki)); if (move) { const p = line.parentNode; p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); } };
  K.forEach((k, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = k[0]; b.onclick = () => { ki = i; li = 0; show(1); }; kinds.append(b); });
  // hold the space of the tallest line so the buttons never jump
  const fit = () => { let m = 0; out.style.minHeight = 0; K.forEach(k => [k[1], k[2]].forEach(x => { line.textContent = x[0]; why.textContent = x[1]; m = Math.max(m, out.offsetHeight); })); out.style.minHeight = m + 'px'; show(); };
  let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; fit(); } }); document.fonts.ready.then(fit);
  $('#another').onclick = () => { li = 1 - li; show(1); }; show();
}

// The cut map. Offsets were measured by matching frames of the ad to frames of the phone take.
const raw = $('#raw'), ad = $('#ad');
if (!raw) return;
const RAW = 53.633, AD = 33.9;
const CLIPS = [[3.13, 0, 2.85, 'Opener', '--red'], [9.75, 2.85, 4.45, 'Question', '--orange'], [17.86, 7.3, 7.4, 'Problem', '--yellow'], [27.73, 14.7, 12.27, 'Offer', '--green'], [48.67, 26.97, 4.33, 'Ask', '--blue']]; // take start, ad start, length
const END = [31.3, 2.6, '--violet'];
const CUTS = [[0, 3.13, 'Cut: the wait before the first word'], [5.98, 9.75, 'Cut: “Think about it.”'], [14.2, 17.86, 'Cut: “So guess what?”'], [25.26, 27.73, 'Cut: a pause'], [40, 48.67, 'Cut: the price comparison and the line after it'], [53, RAW, 'Cut: the end of the take']];
const TEXT = [ // words, clip (-1 = cut), when each word starts in the take
  ['You’re probably losing customers that you never even knew existed.', 0, [3.13, 3.45, 3.59, 3.95, 4.25, 4.55, 4.67, 4.91, 5.21, 5.41]],
  ['Think about it.', -1, [8.62, 9.1, 9.58]],
  ['What’s the first thing someone does when they hear about your business? They Google you.', 1, [9.98, 10.18, 10.28, 10.56, 10.8, 11.04, 11.38, 11.84, 11.94, 12.1, 12.28, 12.4, 13.24, 13.44, 13.6]],
  ['So guess what?', -1, [16.64, 17.12, 17.26]],
  ['If your business is hard to find, your website is outdated, and if your competitor looks better than you, who do you think they’re going to call first?', 2, [18.1, 18.2, 18.32, 18.62, 18.78, 18.98, 19.14, 19.74, 20.14, 20.38, 20.62, 21.36, 21.72, 21.9, 21.98, 22.38, 22.62, 22.8, 23.02, 23.68, 23.94, 24, 24.04, 24.16, 24.26, 24.38, 24.46, 24.62]],
  ['You see, that’s why we built Online Presence Co. Not only do we build your entire website or rebuild your website, but we also handle your search engine optimization, how AI talks about you, and your Google listing packaged into one.', 3, [28.03, 28.09, 28.33, 28.49, 28.59, 28.71, 28.83, 29.05, 29.43, 30.15, 30.17, 30.47, 30.85, 30.95, 31.15, 31.29, 31.51, 31.95, 32.23, 32.51, 32.71, 33.39, 33.55, 33.65, 33.87, 34.27, 34.47, 34.65, 34.93, 36.07, 36.15, 36.39, 36.73, 36.99, 37.65, 37.71, 37.91, 38.07, 38.51, 38.91, 39.47]],
  ['And we do all of this for the same price that other people would charge you for just one website.', -1, [41.86, 42.26, 42.36, 42.48, 42.72, 42.86, 43.06, 43.52, 43.64, 43.86, 44.22, 44.74, 44.9, 45.16, 45.32, 45.48, 45.74, 46.02, 46.2, 46.4]],
  ['We already have a track record of it.', -1, [47.3, 47.34, 47.46, 47.62, 47.7, 47.92, 48.08, 48.36]],
  ['Why not try it out? Get your free 15-minute audit today. See what we can do for you.', 4, [48.88, 49.08, 49.22, 49.44, 49.58, 49.72, 50.2, 50.3, 50.48, 51.04, 51.22, 51.96, 52.16, 52.32, 52.42, 52.54, 52.64, 52.76]]];
const tl = $('#tl'), labels = $('#labels'), state = $('#state'), seek = $('#seek'), W = $('#words'), jump = $('#jump'), playB = $('#play'), hr = $('#hearRaw'), ha = $('#hearAd');
const el = (n, a) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); for (const k in a) k === 'fill' ? e.style.fill = a[k] : e.setAttribute(k, a[k]); tl.append(e); };
const label = (l, w, top, t) => { const s = document.createElement('span'); s.textContent = t; s.style.cssText = `left:${l / RAW * 100}%;width:${w / RAW * 100}%;top:${top}%`; labels.append(s); };
el('rect', { x: 0, y: 0, width: RAW, height: 36, fill: '#c9c9c9' });
CLIPS.forEach(([r, a, n, name, c], i) => {
  el('path', { d: `M${r} 0H${r + n}V36L${a + n} 114V150H${a}V114L${r} 36Z`, fill: `var(${c})`, stroke: '#fff', 'stroke-width': 2, 'vector-effect': 'non-scaling-stroke' });
  label(r, n, 0, name); label(a, n, 76, name);
  const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.style.background = `var(${c})`; b.onclick = () => { to(r + .02); setPlaying(true); }; jump.append(b);
});
el('rect', { x: END[0], y: 114, width: END[1], height: 36, fill: `var(${END[2]})` }); label(END[0], END[1], 76, 'End');
const words = [];
TEXT.forEach(([t, c, times]) => {
  const e = document.createElement('span'); e.tabIndex = 0; e.setAttribute('role', 'button');
  if (c < 0) { e.className = 'x'; const h = document.createElement('b'); h.className = 'vh'; h.textContent = 'Cut: '; e.append(h); } else e.style.background = `var(${CLIPS[c][4]})`;
  t.split(' ').forEach((w, i) => { const s = document.createElement('i'); s.textContent = w; words.push([times[i], s]); if (i) e.append(' '); e.append(s); });
  e.onclick = () => { to(times[0] - .05); setPlaying(true); };
  e.onkeydown = k => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); e.click(); } };
  W.append(e, ' ');
});

// The video you can hear sets the pace, and the other follows it word for word.
let playing = false, visible = false, sound = null, ending = false, lastWord = null, live = false;
const run = v => { if (!v.paused) return; const p = v.play(); if (p) p.catch(e => { if (e.name === 'NotAllowedError') setPlaying(false); }); }, hold = v => { if (!v.paused) v.pause(); };
const atRaw = x => CLIPS.findIndex(c => x >= c[0] && x < c[0] + c[2]), atAd = x => CLIPS.findIndex(c => x >= c[1] && x < c[1] + c[2]), next = x => CLIPS.find(c => c[0] > x);
const pace = (v, x) => { v.playbackRate = Math.max(.75, Math.min(1.25, 1 + (x - v.currentTime) * 1.5)); };
const near = (v, x, d) => { if (!v.seeking && Math.abs(v.currentTime - x) > d) v.currentTime = x; };
const wake = () => { [raw, ad].forEach(v => { if (v.preload !== 'auto') { v.preload = 'auto'; v.load(); } }); };
function to(x) {
  wake(); ending = false; let t = Math.max(0, Math.min(x, RAW - .05)), i = atRaw(t); const n = next(t);
  if (sound === 'ad' && i < 0 && n) { t = n[0]; i = atRaw(t); }
  raw.currentTime = t; ad.currentTime = i >= 0 ? CLIPS[i][1] + t - CLIPS[i][0] : n ? n[1] : END[0];
  paint();
}
function setPlaying(p) { playing = p; playB.textContent = p ? 'Pause' : 'Play both'; if (p) { wake(); tick(); } else { hold(raw); hold(ad); } }
function setSound(s) {
  sound = s; raw.muted = s !== 'raw'; ad.muted = s !== 'ad'; if (s) hush(null);
  [[hr, 'raw', 'Hear the phone take'], [ha, 'ad', 'Hear the ad']].forEach(([b, k, n]) => { b.setAttribute('aria-pressed', s === k); b.textContent = s === k ? 'Mute' : n; b.setAttribute('aria-label', s === k ? 'Mute' + n.slice(4) : n); });
}
quiet = () => { if (sound) setSound(null); };
function step() {
  if (ending) { hold(raw); ad.playbackRate = 1; if (ad.ended || ad.currentTime > AD - .08) { ending = false; to(0); } else run(ad); return; }
  if (sound === 'ad') {
    ad.playbackRate = 1; run(ad); const i = atAd(ad.currentTime);
    if (i < 0) { if (ad.currentTime >= END[0] - .05) ending = true; return; }
    const x = CLIPS[i][0] + ad.currentTime - CLIPS[i][1]; near(raw, x, .3); pace(raw, x); run(raw);
  } else {
    if (raw.ended || raw.currentTime > RAW - .08) { ending = true; near(ad, END[0], .05); return; }
    raw.playbackRate = 1; run(raw); const x = raw.currentTime, i = atRaw(x);
    if (i >= 0) { const y = CLIPS[i][1] + x - CLIPS[i][0]; near(ad, y, .3); pace(ad, y); run(ad); } else { hold(ad); const n = next(x); near(ad, n ? n[1] : END[0], .04); }
  }
}
function paint() {
  const x = raw.currentTime, i = atRaw(x), k = ending ? null : CUTS.find(c => x >= c[0] && x < c[1]);
  raw.parentNode.classList.toggle('cutting', !!k && sound !== 'ad' && (playing || x > 0));
  const s = ending ? 'Added in the edit: the end card' : k ? k[2] : i >= 0 ? 'Kept: ' + CLIPS[i][3].toLowerCase() : ''; if (state.textContent !== s) state.textContent = s;
  $('#rawHead').style.left = (ending ? RAW : x) / RAW * 100 + '%'; $('#adHead').style.left = ad.currentTime / RAW * 100 + '%';
  if (document.activeElement !== seek || playing) seek.value = x;
  seek.setAttribute('aria-valuetext', Math.round(x) + ' seconds. ' + s);
  let w = null; if (!ending && playing) for (const q of words) if (q[0] <= x && x - q[0] < 1.1) w = q;
  if (w !== lastWord) { if (lastWord) lastWord[1].classList.remove('on'); if (w) w[1].classList.add('on'); lastWord = w; }
}
function tick() { if (live) return; live = true; (function f() { if (!playing || !visible) { live = false; hold(raw); hold(ad); return; } step(); paint(); requestAnimationFrame(f); })(); }
playB.onclick = () => setPlaying(!playing);
hr.onclick = () => { setSound(sound === 'raw' ? null : 'raw'); if (sound) setPlaying(true); };
ha.onclick = () => { setSound(sound === 'ad' ? null : 'ad'); if (sound) { if (atRaw(raw.currentTime) < 0) to(raw.currentTime); setPlaying(true); } };
seek.oninput = e => to(+e.target.value);
tl.onclick = e => { const r = tl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * RAW; if ((e.clientY - r.top) / r.height < .5) return to(x); const i = atAd(x); if (i >= 0) to(CLIPS[i][0] + x - CLIPS[i][1]); };
let first = !calm;
// Both videos stop once the whole section is off the screen, whatever started them.
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && playing) tick(); }).observe(raw.closest('section'));
new IntersectionObserver(([e]) => { if (e.isIntersecting && first) { first = false; visible = true; setPlaying(true); } }, { threshold: .25 }).observe($('.pair'));
})();
