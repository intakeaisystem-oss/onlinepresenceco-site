/* /faq/: first answer of each group open, several may stay open, and the bar shows which group you are in */
(() => {
  const bar = document.querySelector('.qa__bar'), links = [...bar.querySelectorAll('a')], groups = links.map(a => document.querySelector(a.hash));
  document.querySelectorAll('.qs').forEach(q => { const d = q.querySelectorAll('details'); d.forEach(x => x.removeAttribute('name')); d[0].open = true; });
  const mark = () => {
    const y = bar.getBoundingClientRect().bottom + innerHeight * .3; let n = -1;
    if (bar.getBoundingClientRect().top < document.querySelector('.nav').offsetHeight + 2) groups.forEach((g, i) => { if (g.getBoundingClientRect().top < y) n = i; });
    links.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  /* a link to one question opens it */
  const go = () => { const d = /^#q\d+$/.test(location.hash) && document.querySelector(location.hash); if (d) { d.open = true; d.scrollIntoView({ behavior: site.motion ? 'smooth' : 'auto' }); d.querySelector('summary').focus({ preventScroll: true }); } };
  addEventListener('hashchange', go); go();
  document.querySelectorAll('.you a').forEach(a => a.addEventListener('click', () => { if (a.hash === location.hash) go(); }));
  mark(); addEventListener('scroll', mark, { passive: true }); addEventListener('resize', mark);
})();
