/* Online Presence Co. quote page: free line or quote, the sheet beside the form that fills in as you type, and the thank-you.
   The form posts without this file. Sending is opc-form.js, messages beside a field are fields.js. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) { return null; } };
  const root = $('#form'), job = $('[data-job]'); if (!root || !job) return;
  const form = $('form', root), q = $('[data-quote]'), send = $('[data-send]'), side = $('.q__side'), more = $('[data-more]'), extra = $('[data-extra]');
  const who = $$('[data-who]'), consent = $('.consent'), brief = $('[data-brief]'), panel = $('[data-side]');
  const f = form.elements, p = new URLSearchParams(location.search), byAddress = p.get('website'), site = byAddress || store('opc_site');
  /* the forms worker asks everybody for a name, phone and consent, so the free line does too */
  let open = false, need = true;

  /* the sheet repeats what was typed, so a wrong email address is easy to spot */
  const echo = {
    website: () => f.website.value.trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''),
    email: () => f.email.value.trim(),
    job: () => $$('input:checked', job).map((i, n) => { const t = i.nextElementSibling.textContent; return n ? t[0].toLowerCase() + t.slice(1) : t; }).join(', '),
    count: () => $('select', job).selectedOptions[0].textContent
  };
  const spots = $$('[data-echo]').map(n => ({ n, get: echo[n.dataset.echo], empty: n.textContent }));
  const fill = () => {
    spots.forEach(s => { const v = s.get(); s.n.classList.toggle('is-in', !!v); const t = v || s.empty; if (s.n.textContent !== t) s.n.textContent = t; });
    $('[data-fee]').hidden = !$('[value="Running ads"]', job).checked;
    /* phones: the sheet lies under the form, so what was chosen is repeated in one line above the button */
    const on = v => $(`[value="${v}"]`, job).checked, site = echo.website(), n = $('select', job).value;
    const videos = { 'Videos: 1': 'one video', 'Videos: every month': 'videos every month' }[n] || (/not sure/.test(n) ? on('UGC videos') && 'videos' : echo.count() + ' videos');
    const parts = [videos, on('Editing our footage') && 'editing', on('Posting') && 'posting', on('Running ads') && 'running ads'].filter(Boolean).join(', ');
    brief.hidden = !q.checked || !(site || parts);
    brief.textContent = site && parts ? `For ${site}: ${parts}` : site ? 'Quote for ' + site : 'Quote for ' + parts;
    /* calls and texts need a yes, so the question comes with the phone number */
    const ask = q.checked || need || !!f.whatsapp.value.trim();
    consent.hidden = !ask; f.consent.disabled = !ask; f.consent.required = ask; f.consent_version.disabled = !ask;
  };

  const sync = () => {
    const quote = q.checked;
    job.hidden = job.disabled = !quote;
    if (!send.disabled) send.textContent = quote ? 'Get my quote' : 'Send me my line';
    $$('[data-for]').forEach(d => d.hidden = (d.dataset.for === 'quote') !== quote);
    side.dataset.tone = quote ? 'sky' : 'red';
    /* for the free line, the business name and the note wait behind a button and are sent empty */
    const must = quote || need, all = quote || open || !!(f.company.value || f.message.value);
    who.forEach(l => { const i = $('input', l); i.required = must; $('[data-opt]', l).hidden = must; l.hidden = !(must || open || f.name.value || f.whatsapp.value); if (!must && !i.value && form.fieldNote) form.fieldNote(i, ''); });
    extra.hidden = !all; more.hidden = all; if (need) more.textContent = 'Add a business name or note'; more.setAttribute('aria-expanded', all);
    fill();
  };

  if (site && !f.website.value) f.website.value = site.slice(0, 200);
  const sent = /[?&]sent=1/.test(location.search), want = p.get('for') || (byAddress ? 'line' : '');
  /* the home page form opens ?for=line, or ?website= when its script did not run: both were promised a free line */
  (((sent ? store('opc_want') : want) === 'line') ? $('[value="Free opening line"]', form) : q).checked = true;
  $$('.want input').forEach(r => r.addEventListener('change', () => { root.classList.add('is-moving'); sync(); }));
  more.addEventListener('click', () => { open = true; sync(); f.company.focus(); });
  form.addEventListener('input', fill); form.addEventListener('change', fill);
  sync(); addEventListener('pageshow', sync);
  form.addEventListener('submit', () => store('opc_want', q.checked ? 'quote' : 'line'));

  if (sent) { $('[data-line]').hidden = store('opc_want') !== 'line'; store('opc_site', null); $('[data-done]').hidden = false; }
  else if (!q.checked && f.website.value && !f.email.value && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    /* the jump to #form drops the focus, so wait until it has happened. On a phone the keyboard would cover the page, so no focus there */
    const go = () => setTimeout(() => { if (document.activeElement === document.body) f.email.focus({ preventScroll: true }); }, 60);
    document.readyState === 'complete' ? go() : addEventListener('load', go);
  }
  /* the panel follows the form down. When it is taller than the screen, it stops at its own bottom edge */
  const stick = () => { panel.style.top = `min(var(--nav), calc(100svh - ${panel.offsetHeight}px))`; };
  stick(); new ResizeObserver(stick).observe(panel);

  /* came back from a plain post that failed: the message belongs at the top, above the empty form */
  if (/[?&]error=1/.test(location.search)) form.before($('[data-error]'));
})();
