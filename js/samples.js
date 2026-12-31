/* /samples/: the prompter follows the ad, the take's script follows the slider, "Hear it" turns its sound on */
(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)], site = window.site;
  const show = $('.show'), full = $('.full', show), list = $('.lines', show);

  /* the ad you pick grows out of its small picture into the big frame */
  const picks = $('.picks', show), frame = $('.player__frame', show); let from = null;
  picks.addEventListener('click', e => { const b = e.target.closest('.pick'); from = b && $('i', b).getBoundingClientRect(); }, true);
  picks.addEventListener('click', e => {
    if (!from || !e.target.closest('.pick')) return;
    const to = frame.getBoundingClientRect(), k = from.width / to.width;
    if (site.motion) { $('.player__in', frame).animate([{ transformOrigin: '0 100%', transform: `translate(${from.left - to.left}px,${from.bottom - to.bottom}px) scale(${k})` }, { transformOrigin: '0 100%', transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.77,0,.175,1)' }); }
    if (e.detail === 0) $('[data-play]', show).focus(); /* its button has left the row, so keyboard focus goes to the play button */
    from = null;
  });

  /* small screens show the line being said and the next one; this opens the rest */
  const prompt = $('.prompt', show), all = $('.prompt__all', show);
  all.addEventListener('click', () => { const on = prompt.classList.toggle('is-all'); all.setAttribute('aria-expanded', on); all.textContent = on ? 'Show less' : 'Show the whole script'; });

  /* keep the line being said at the red marker. On small screens there is nothing to move */
  let last = null;
  const follow = () => {
    const on = $('.is-on', list); if (on === last) return; last = on;
    if (getComputedStyle(list).overflowY !== 'auto' || getComputedStyle(list).position !== 'absolute') return;
    list.scrollTo({ top: on ? on.offsetTop - parseFloat(getComputedStyle(list).paddingTop) : 0, behavior: site.motion ? 'smooth' : 'auto' });
  };
  ['timeupdate', 'seeked', 'ended'].forEach(e => full.addEventListener(e, follow));
  new MutationObserver(() => { last = null; list.scrollTop = 0; }).observe(list, { childList: true });

  /* before and after */
  const cuts = $('.cuts'), pair = $('[data-pair]', cuts), hear = $('[data-hear]', cuts), words = $$('.snip span', cuts).map(w => [+w.dataset.at, w]);
  let now = null;
  const say = () => { const t = pair.currentTime; let w = null; for (const [at, el] of words) if (at <= t + .03 && t < at + .7) w = el; if (pair.paused && t < .05) w = null; if (w === now) return; now && now.classList.remove('is-on'); w && w.classList.add('is-on'); now = w; };
  if (pair.requestVideoFrameCallback) { const f = () => { say(); pair.requestVideoFrameCallback(f); }; pair.requestVideoFrameCallback(f); } else pair.addEventListener('timeupdate', say);
  const sound = on => { pair.muted = !on; hear.setAttribute('aria-pressed', on); $('span', hear).textContent = on ? 'Stop sound' : 'Hear it'; };
  hear.addEventListener('click', () => { const on = pair.muted; sound(on); if (on) { full.pause(); pair.currentTime = 0; pair.play().catch(() => sound(false)); } else site.run(pair); });
  full.addEventListener('play', () => { if (!pair.muted) { sound(false); site.run(pair); } });
  pair.addEventListener('pause', () => { if (!pair.muted) sound(false); });

  /* the strikes are drawn and the dog hears the cheese when each comes into view */
  [[$('.snips'), 'is-cut'], [$('.c-dog'), 'is-in']].forEach(([el, c]) => { const box = c === 'is-cut' ? cuts : $('.wall'); const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { box.classList.add(c); o.disconnect(); } }, { threshold: .4 }); o.observe(el); });
})();
