/* /services/: the pen mark, and the take whose good pieces slide together as you scroll. */
(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  if (!window.site || !site.motion) return;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.closest('section').classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -30% 0px' });
  $$('.won,.mgr').forEach(e => io.observe(e));

  const stage = $('.reel__stage'), cut = $('.lane--cut'), pieces = $$('li', cut), h = $$('.flow--h polygon'), v = $$('.flow--v polygon'), up = matchMedia('(max-width:44rem)');
  const ease = t => 1 - Math.pow(1 - t, 3), clamp = t => Math.min(1, Math.max(0, t));
  let last = -1, tick = 0, near = false;
  const draw = () => {
    tick = 0;
    const r = stage.getBoundingClientRect(), vh = innerHeight, tall = up.matches;
    /* starts when the take is well in view, done before the cut reaches the middle */
    const p = clamp((vh * .78 - r.top) / (tall ? vh * .62 : Math.min(r.height, vh) * .72));
    if (p === last) return; last = p;
    pieces.forEach((li, i) => {
      const from = +li.dataset.from, to = +li.dataset.to, w = +li.dataset.w, t = ease(clamp((p - i * .12) / .64)), at = from + (to - from) * t, off = (at - to) / w * 100;
      li.style.transform = off ? (tall ? `translateY(${off}%)` : `translateX(${off}%)`) : '';
      h[i].setAttribute('points', `${from},0 ${from + w},0 ${at + w},100 ${at},100`);
      v[i].setAttribute('points', `0,${from} 0,${from + w} 100,${at + w} 100,${at}`);
    });
  };
  const ask = () => { if (near && !tick) tick = requestAnimationFrame(draw); };
  new IntersectionObserver(es => { near = es[0].isIntersecting; last = -1; near ? ask() : 0; }, { rootMargin: '20% 0px' }).observe(stage);
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { last = -1; draw(); });
  draw();
})();
