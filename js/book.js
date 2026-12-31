/* Online Presence Co. booking pages: days fall under their weekday, and the clock shows the chosen quarter hour.
   Picking, checking and sending are opc-book.js. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* the clock: hands and red wedge turn to the time in the text, the short way round */
  const clock = $('[data-clock]'); let m = 0, h = 300;
  const near = (from, to) => from + ((to - from) % 360 + 540) % 360 - 180;
  const turn = text => {
    const t = /(\d{1,2}):(\d{2})\s*([AP]M)?/i.exec(text || ''); if (!clock || !t) return;
    m = near(m, t[2] * 6); h = near(h, t[1] % 12 * 30 + t[2] / 2);
    clock.style.setProperty('--m', m + 'deg'); clock.style.setProperty('--h', h + 'deg');
  };
  const when = $('[data-when]');
  if (when && !when.hidden) {
    turn(when.textContent);
    const t = /^(.+) at (.+?) \u00b7 (.+)$/.exec(when.textContent);
    if (t) { const s = document.createElement('span'); s.textContent = t[2] + ', ' + t[3]; when.textContent = t[1].replace(/ (\d+)$/, '\u00a0$1'); when.append(' ', s); }
    $$('h1,[data-say]').forEach(n => n.textContent = n.textContent.replace(/'/g, '\u2019'));
  }

  const root = $('#bk'), form = root && $('form', root); if (!form) return;
  const chosen = $('[data-chosen]'), days = $('[data-days]');
  new MutationObserver(() => turn(chosen.textContent)).observe(chosen, { childList: true });

  /* a message about the day or time stands above the days, which is where the page scrolls to */
  days.before($('[data-err]', form));

  /* a real week: Monday to Friday across, one row per week. The month stands beside the heading, and again where a new one starts */
  const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], all = $$('.bk-day', days), times = $('[data-times]');
  if (all.length) {
    const now = new Date(), dates = new Map(all.map(b => {
      const at = y => new Date(b.title.replace(/^\w+, /, '') + ', ' + y + ' 00:00 UTC'), d = at(now.getFullYear());
      return [b, now - d > 7 * 864e5 ? at(now.getFullYear() + 1) : d];
    }));
    const say = (d, month) => d.toLocaleDateString('en-US', { timeZone: 'UTC', month, year: 'numeric' });
    let month = dates.get(all[0]).getUTCMonth();
    all.forEach(b => {
      b.style.gridColumn = WEEK.indexOf($('small', b).textContent) + 1;
      const m = dates.get(b).getUTCMonth(); b.classList.toggle('is-month', m !== month); month = m;
    });
    const first = dates.get(all[0]), last = dates.get(all[all.length - 1]), name = document.createElement('span'); name.className = 'bk-month';
    if (first.getUTCMonth() === last.getUTCMonth()) name.innerHTML = say(first, 'long').replace(/^(...)(\w+)/, '$1<i>$2</i>'); /* narrow columns show Jan 2027 */
    else name.textContent = say(first, 'short') + ' to ' + say(last, 'short');
    $('legend', days.closest('fieldset')).append(' ', name);
    days.prepend(...WEEK.map(d => Object.assign(document.createElement('i'), { textContent: d, ariaHidden: 'true' })));
    days.classList.add('is-week');

    /* the day the times belong to, in words and in the visitor's own zone. Far from Chicago the times can run past midnight */
    const on = document.createElement('p'); on.className = 'bk-on'; times.before(on);
    const clockFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }), dayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    const label = () => {
      const b = $('.bk-day[aria-pressed=true]', days); if (!b) return;
      /* calls run 9:00 to 4:30 in Chicago, which is always inside these hours */
      const local = new Map(); for (let t = +dates.get(b) + 14 * 36e5, n = 0; n < 18; n++, t += 18e5) local.set(clockFmt.format(t), dayFmt.format(t));
      let day = '';
      $$('.bk-time', times).forEach(x => {
        const d = local.get(x.textContent); if (!d || d === day) return;
        if (!day) on.textContent = d === b.title ? d : d + ' where you are';
        else { const p = document.createElement('p'); p.className = 'bk-on'; p.textContent = d; x.before(p); }
        day = d;
      });
      if (!day) on.textContent = b.title;
    };
    const watch = new MutationObserver(() => { label(); watch.takeRecords(); });
    label(); watch.observe(times, { childList: true });
  }

  /* the worker's answer about a phone or email also marks that field */
  const err2 = $('[data-err2]');
  new MutationObserver(() => {
    if (err2.hidden) return;
    const n = /phone number/.test(err2.textContent) ? 'phone' : /email address/.test(err2.textContent) ? 'email' : '';
    if (n && form.fieldNote) { form.fieldNote(form.elements[n], n === 'phone' ? 'That number didn’t work. Please check it.' : 'That address didn’t work. Please check it.'); form.elements[n].focus({ preventScroll: true }); }
  }).observe(err2, { childList: true });
  form.addEventListener('input', () => { err2.hidden = true; });
})();
