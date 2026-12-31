/* Online Presence Co. says what is missing next to the field itself, in place of the browser's bubble.
   The browser still decides what is valid, so nothing about the form or what it sends changes. */
(() => {
  const MISSING = { website: 'Type your website or a social page.', email: 'Type your email address.', name: 'Type your name.', whatsapp: 'Type your phone number.', phone: 'Type the number we should call.',
    company: 'Type your business name.', requested_time: 'Type a day and time.', consent: 'Check this box so we can contact you.' };
  document.querySelectorAll('form.form').forEach(form => {
    const note = (el, text) => {
      const label = el.closest('label'); let n = label.querySelector('.fe');
      if (!text) { if (n) n.remove(); el.removeAttribute('aria-invalid'); return; }
      if (!n) { n = document.createElement('span'); n.className = 'fe'; label.append(n); }
      n.textContent = text; el.setAttribute('aria-invalid', 'true');
    };
    const words = el => el.validity.typeMismatch ? 'That email looks incomplete. It should look like you@yourbusiness.com' : MISSING[el.name] || el.validationMessage;
    const filled = el => el.toggleAttribute('data-filled', !!el.value.trim());
    const boxes = [...form.querySelectorAll('label input:not([type=radio],[type=checkbox]),label textarea')];
    boxes.forEach(filled); addEventListener('pageshow', () => boxes.forEach(filled));

    let first = null;
    form.addEventListener('invalid', e => {
      e.preventDefault(); note(e.target, words(e.target));
      if (first) return; first = e.target;
      queueMicrotask(() => setTimeout(() => {
        const slot = form.elements.slot, err = form.querySelector('[data-err]'), el = first; first = null;
        if (slot && !slot.value && form.closest('.bk-js')) { err.hidden = false; const d = form.querySelector('.bk-day[aria-pressed=true],.bk-day'); if (d) { d.focus({ preventScroll: true }); d.closest('fieldset').scrollIntoView({ block: 'center' }); return; } }
        el.focus({ preventScroll: true }); el.closest('label').scrollIntoView({ block: 'center' });
      }));
    }, true);
    const change = e => {
      const el = e.target; if (!el.closest('label') || el.type === 'radio') return;
      if (boxes.includes(el)) filled(el);
      if (el.getAttribute('aria-invalid') && el.validity.valid) {
        note(el, '');
        const ph = el.name === 'whatsapp' && document.getElementById('ph'); if (ph && ph.dataset.was) { ph.textContent = ph.dataset.was; ph.className = ''; }
      }
    };
    form.addEventListener('input', change); form.addEventListener('change', change);
    /* only a half-typed answer is pointed out early, never an empty one */
    form.addEventListener('focusout', e => { const el = e.target; if (el.matches('[type=email]') && el.value.trim() && !el.validity.valid) note(el, words(el)); });
    form.fieldNote = note;
  });
})();
