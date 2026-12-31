/* Online Presence Co. Behaviour shared by every page. Pages read and work without it. */
(() => {
  const root = document.documentElement, $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const motion = root.classList.contains('motion');

  /* menu */
  const nav = $('.nav'), mb = $('.nav__menu'), menu = $('#menu');
  if (mb) {
    const setMenu = o => { mb.setAttribute('aria-expanded', o); menu.classList.toggle('is-open', o); };
    mb.addEventListener('click', () => setMenu(mb.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', e => e.target.closest('a') && setMenu(false));
    addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); mb.focus(); } });
  }

  /* the header wears the tone of the section under it, and switches in one frame */
  const toned = $$('main [data-tone], .foot');
  const tone = () => {
    const y = nav.offsetHeight + 1;
    const under = toned.find(s => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
    if (under && nav.dataset.tone !== under.dataset.tone) nav.dataset.tone = under.dataset.tone;
  };
  if (nav && toned.length) { tone(); addEventListener('scroll', tone, { passive: true }); addEventListener('resize', tone); }

  /* silent loops are pictures in the HTML; here they become video. They play only while on screen, and [data-pause] stops them all */
  $$('img[data-loop]').forEach(p => {
    const v = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none', poster: p.src, src: p.dataset.loop, className: p.className });
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.style.cssText = p.style.cssText; v.dataset.loop = ''; if ('pair' in p.dataset) v.dataset.pair = '';
    p.replaceWith(v);
  });
  const keep = v => { try { if (v) sessionStorage.setItem('opc_still', v); return sessionStorage.getItem('opc_still'); } catch (x) { return null; } };
  const site = window.site = { motion, halted: !motion || keep() === '1', onhalt: [] };
  const seen = new Set(), loops = $$('video[data-loop]');
  const run = site.run = v => { !site.halted && seen.has(v) && !document.hidden && !v.dataset.hold ? v.play().catch(() => {}) : v.pause(); };
  const io = new IntersectionObserver(es => es.forEach(e => { e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); run(e.target); }));
  loops.forEach(v => io.observe(v));
  document.addEventListener('visibilitychange', () => loops.forEach(run));
  /* Chrome slows the whole page to the speed of its videos, thirty pictures a second. A one-pixel video at sixty, playing only while another one plays, keeps scrolling smooth */
  const sixty = document.createElement('video'); Object.assign(sixty, { muted: true, loop: true, playsInline: true, src: '/assets/loops/sixty.mp4' }); sixty.setAttribute('aria-hidden', 'true'); sixty.tabIndex = -1;
  sixty.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:.01;pointer-events:none;z-index:1';
  const pace = e => { if (e.target === sixty) return; const on = $$('video').some(v => v !== sixty && !v.paused); if (on && !sixty.isConnected) document.body.append(sixty); on ? sixty.play().catch(() => {}) : sixty.pause(); };
  ['play', 'pause', 'ended'].forEach(n => document.addEventListener(n, pace, true));
  /* every pause button on the page says the same thing, and the choice lasts for the visit */
  const stops = $$('[data-pause]'), say = () => { stops.forEach(b => { b.setAttribute('aria-pressed', site.halted); b.setAttribute('aria-label', site.halted ? 'Play moving pictures' : 'Pause moving pictures'); }); root.classList.toggle('halted', site.halted); };
  say();
  stops.forEach(b => b.addEventListener('click', () => { site.halted = !site.halted; keep(site.halted ? '1' : '0'); say(); loops.forEach(run); }));

  /* sample player: a script you can tap, one ad, three picks */
  $$('.player').forEach(player => {
    const amb = $('.amb', player), full = $('.full', player), seek = $('.seek', player), clock = $('.player__bar time', player), btn = $('[data-play]', player), label = $('span', btn), list = $('.lines', player);
    let cur = $('.pick[aria-pressed=true]', player), want = null;
    full.controls = false; full.removeAttribute('poster'); full.removeAttribute('src'); full.load(); /* controls and source are there for people without JavaScript */
    const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    const mark = () => { const t = full.currentTime + .06, ls = $$('.line', list); let n = -1; ls.forEach((l, i) => { if (+l.dataset.at <= t) n = i; }); const live = player.classList.contains('is-held'); ls.forEach((l, i) => l.classList.toggle('is-on', live && i === n)); };
    const progress = () => { const r = full.duration ? full.currentTime / full.duration : 0; seek.value = r * 1000; seek.style.setProperty('--v', r * 100 + '%'); seek.setAttribute('aria-valuetext', fmt(full.currentTime)); clock.textContent = player.classList.contains('is-held') ? fmt(full.currentTime) : cur.dataset.len; mark(); };
    /* while an ad plays with sound, the silent pictures around it hold still */
    const others = loops.filter(v => player.contains(v) && v !== amb), hush = on => others.forEach(v => { on ? v.dataset.hold = 1 : delete v.dataset.hold; run(v); });
    const state = on => { hush(on); player.classList.toggle('is-playing', on); label.textContent = on ? 'Pause' : 'Play with sound'; if (on) { player.classList.add('is-held'); amb.dataset.hold = 1; } run(amb); };
    const reset = () => { player.classList.remove('is-held', 'is-playing'); delete amb.dataset.hold; run(amb); progress(); };
    const load = () => { if (full.dataset.for !== cur.dataset.full) { full.src = cur.dataset.full; full.dataset.for = cur.dataset.full; full.preload = 'metadata'; full.setAttribute('aria-label', 'Sample ad: ' + $('b', cur).textContent); } };
    const play = at => { load(); if (at != null) { if (full.readyState > 0) full.currentTime = at; else want = at; } full.play().then(() => state(true)).catch(() => state(false)); };
    const toggle = () => full.paused ? play() : full.pause();
    btn.addEventListener('click', toggle); $('.player__in', player).addEventListener('click', toggle);
    full.addEventListener('loadedmetadata', () => { if (want != null) { full.currentTime = want; want = null; } });
    full.addEventListener('pause', () => state(false));
    full.addEventListener('ended', () => { full.currentTime = 0; reset(); });
    full.addEventListener('timeupdate', progress); full.addEventListener('seeked', progress);
    const to = s => { player.classList.add('is-held'); amb.dataset.hold = 1; run(amb); load(); if (full.duration) full.currentTime = Math.min(full.duration - .05, Math.max(0, s)); else want = s; };
    seek.addEventListener('input', () => { if (full.duration) to(seek.value / 1000 * full.duration); else { const [m, s] = cur.dataset.len.split(':'); to(seek.value / 1000 * (m * 60 + +s)); } });
    /* arrow keys move one second; Page Up and Page Down keep the browser's bigger step */
    seek.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); to((want ?? full.currentTime) + d); });
    list.addEventListener('click', e => { const l = e.target.closest('.line'); if (l) play(+l.dataset.at); });
    const choose = b => {
      full.pause();
      cur.setAttribute('aria-pressed', 'false'); cur = b; b.setAttribute('aria-pressed', 'true');
      list.replaceChildren(...JSON.parse(b.dataset.lines).map(([at, text]) => {
        const li = document.createElement('li'), l = document.createElement('button'), t = document.createElement('time');
        l.type = 'button'; l.className = 'line'; l.dataset.at = at; t.textContent = fmt(at); l.append(t, text); li.append(l); return li;
      }));
      amb.poster = b.dataset.poster; amb.src = b.dataset.src; full.currentTime = 0; reset();
    };
    $$('.pick', player).forEach(b => b.addEventListener('click', () => { if (b === cur) return toggle(); const was = !full.paused; choose(b); if (was) play(0); }));
    site.first = () => { full.pause(); const b = $('.pick', player); if (b !== cur) choose(b); };
    new IntersectionObserver(es => es.forEach(e => !e.isIntersecting && full.pause())).observe(player);
  });

  /* before and after: one video, its right half painted on top so the two can never drift apart */
  $$('.cmp').forEach(cmp => {
    const v = $('[data-pair]', cmp), cv = $('canvas', cmp), cx = cv.getContext('2d'), range = $('input', cmp);
    const paint = () => { if (v.readyState > 1) cx.drawImage(v, v.videoWidth / 2, 0, v.videoWidth / 2, v.videoHeight, 0, 0, cv.width, cv.height); };
    if (v.requestVideoFrameCallback) { const f = () => { paint(); v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f); } else v.addEventListener('timeupdate', paint);
    const set = () => { const c = +range.value; cmp.style.setProperty('--c', c + '%'); cmp.classList.toggle('no-l', c < 28); cmp.classList.toggle('no-r', c > 72); }; range.addEventListener('input', () => { cmp.dataset.used = 1; set(); }); set();
  });

  /* panels open once */
  const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('rv-in'); requestAnimationFrame(() => e.target.classList.remove('rv')); rv.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  $$('.rv').forEach(e => rv.observe(e));

  /* example opening lines */
  $$('.trades').forEach(box => {
    const say = $('.ask__line span'); let st;
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', box).forEach(o => o.setAttribute('aria-pressed', o === b));
      say.classList.add('is-out'); clearTimeout(st); st = setTimeout(() => { say.textContent = b.dataset.line; say.classList.remove('is-out'); }, motion ? 120 : 0);
    });
  });

  /* one-field form */
  $$('form[data-ask]').forEach(form => {
    const f = form.elements.website, err = $('[role=alert]', form);
    form.addEventListener('submit', e => {
      const v = f.value.trim();
      if (!/^(https?:\/\/)?[^\s.@/]+(\.[^\s.@/]+)+([/?#]\S*|:\d+\S*)?$/i.test(v)) { e.preventDefault(); err.textContent = v ? 'That doesn’t look like a web address. Try yourwebsite.com' : 'Type your website first, like yourwebsite.com'; f.setAttribute('aria-invalid', 'true'); f.focus(); return; }
      /* carried in this tab only, so the address and the ad pixel never see it. Without JavaScript the form just opens the page */
      try { sessionStorage.setItem('opc_site', v); } catch (x) { return; }
      e.preventDefault(); location.href = '/quote/?for=line#form';
    });
    f.addEventListener('input', () => { err.textContent = ''; f.removeAttribute('aria-invalid'); });
  });
})();
