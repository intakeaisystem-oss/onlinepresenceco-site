/* Online Presence Co. The chat. Written answers are on this site already; a free question goes to our own computer, which picks one or writes a short reply.
   If that computer is off or busy, the closest written answer is shown instead, so the chat always works. */
(() => {
  const ver = document.currentScript.src.split('v=')[1] || '';
  const root = document.documentElement, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const store = v => { try { if (v) sessionStorage.setItem('opc_talk', JSON.stringify(v)); return JSON.parse(sessionStorage.getItem('opc_talk') || 'null'); } catch { return null; } };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const icon = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '2.4'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); s.append(p); return s; };
  const LINKS = { '/quote/': 'Get a quote', '/samples/': 'Watch the samples', '/services/': 'See services', '/how-it-works/': 'See the steps', '/local/book/': 'Book a call', '/privacy/': 'Read the privacy page' };
  const LOST = 'I don’t have an answer for that one. Call or text (630) 765-0559, or send it through the quote page and we’ll answer it ourselves.', OFF = 'I can only help with questions about our video ads.';

  const open = el('button', 'talk-open'); open.type = 'button'; open.setAttribute('aria-expanded', 'false'); open.setAttribute('aria-controls', 'talk'); open.append(icon('M4 5h16v11H11l-5 4v-4H4z'), el('span', '', 'Ask a question'));
  const box = el('section', 'talk'); box.id = 'talk'; box.hidden = true; box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Ask a question');
  const head = el('div', 'talk__head'), name = el('div'), shut = el('button', 'talk__shut'); shut.type = 'button'; shut.setAttribute('aria-label', 'Close the chat'); shut.append(icon('M6 6l12 12M18 6L6 18')); name.append(el('b', '', 'Ask a question'), el('span', '', 'Automatic answers. Text us for a person.')); head.append(name, shut);
  const log = el('div', 'talk__log'); log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite'); log.tabIndex = 0; log.setAttribute('aria-label', 'Messages');
  const chips = el('div', 'talk__chips'), form = el('form', 'talk__form'), field = el('input'), send = el('button', 'talk__send'); send.type = 'submit'; send.setAttribute('aria-label', 'Send'); send.append(icon('M5 12h14M13 6l6 6-6 6'));
  Object.assign(field, { type: 'text', maxLength: 300, placeholder: 'Type your question', autocomplete: 'off', enterKeyHint: 'send' }); field.setAttribute('aria-label', 'Your question'); form.append(field, send);
  box.append(head, log, chips, form); document.body.append(open, box);

  const touch = matchMedia('(pointer:coarse)').matches;
  let data = null, loading = null, talk = store() || [], busy = false, greeted = false;
  const load = () => loading ||= fetch('/chat/site.json?v=' + ver).then(r => r.ok ? r.json() : Promise.reject()).then(d => { data = d; }).catch(() => { loading = null; });
  const by = id => data?.answers.find(a => a.id === id);
  const bubble = (who, text, to) => { const b = el('div', 'talk__msg talk__msg--' + who); b.append(el('span', 'sr', who === 'you' ? 'You: ' : 'Answer: '), el('p', '', text)); if (to && LINKS[to]) { const a = el('a', '', LINKS[to]); a.href = to; b.append(a); } log.append(b); log.scrollTop = who === 'you' ? log.scrollHeight : Math.max(0, b.offsetTop - 12 - (b.previousElementSibling?.offsetHeight || 0)); return b; };
  const say = (q, a, to) => { bubble('us', a, to); talk = [...talk, { q, a, to }].slice(-20); store(talk); };

  /* the closest written answer, by the words in the question */
  const words = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(w => w.length > 1 && !'how get the an is are am do does did you your we our us it to of for in on and or can could will would me my if be with this that what'.split(' ').includes(w));
  const near = q => { const w = words(q); let best = null, top = 0; for (const a of data.answers) { const k = new Set(a.k.split(' ')), t = new Set(words(a.q)); let n = 0; for (const x of w) { if (k.has(x) || k.has(x + 's') || k.has(x.replace(/s$/, ''))) n += 2; if (t.has(x)) n += 1; } if (n > top) { top = n; best = a; } } return top >= 2 ? best : null; };

  const ask = async (q, id) => {
    if (busy || !(q = q.trim())) return; busy = true; send.disabled = true; chips.hidden = true; bubble('you', q); await load();
    const dots = el('div', 'talk__dots'); dots.append(el('i'), el('i'), el('i'), el('span', 'sr', 'Writing an answer')); log.append(dots); log.scrollTop = log.scrollHeight;
    let a = null;
    try {
      if (!data) a = { a: LOST, to: '/quote/' };
      else if (id) { await wait(root.classList.contains('motion') ? 380 : 0); a = by(id); }
      else {
        const r = await fetch(data.api + '/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q, last: talk.slice(-3).map(({ q, a }) => ({ q, a: a.slice(0, 200) })) }), signal: AbortSignal.timeout(30000) }).then(r => r.json()).catch(() => ({ off: 'net' }));
        a = r.say ? { a: String(r.say) } : r.id === 'off' ? { a: OFF } : r.id && r.id !== 'unknown' && by(r.id) || (r.off ? near(q) : null) || { a: LOST, to: '/quote/' };
      }
    } catch { a = { a: LOST, to: '/quote/' }; }
    dots.remove(); say(q, a.a, a.to); busy = false; send.disabled = false;
  };

  const show = async o => {
    box.hidden = !o; open.setAttribute('aria-expanded', o); root.classList.toggle('talking', o);
    if (!o) return open.focus({ preventScroll: true });
    (touch ? box : field).focus({ preventScroll: true }); /* on a phone the keyboard would hide the questions */
    if (!greeted) {
      greeted = true; bubble('us', 'Hi. Pick a question or type your own.'); for (const t of talk) { bubble('you', t.q); bubble('us', t.a, t.to); } await load();
      if (data && !talk.length) for (const id of data.chips) { const c = el('button', '', by(id).q); c.type = 'button'; c.addEventListener('click', () => { ask(by(id).q, id); (touch ? log : field).focus({ preventScroll: true }); }); chips.append(c); }
      if (data) fetch(data.api + '/hi', { method: 'POST' }).catch(() => {});
    }
  };
  /* the sheet stands on the phone's keyboard, not behind it */
  const vv = window.visualViewport; vv?.addEventListener('resize', () => { box.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - vv.height * vv.scale)) + 'px'); log.scrollTop = log.scrollHeight; });
  open.addEventListener('click', () => show(box.hidden)); shut.addEventListener('click', () => show(false));
  box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); show(false); } });
  form.addEventListener('submit', e => { e.preventDefault(); const q = field.value; if (busy || !q.trim()) return; field.value = ''; ask(q); });
})();
