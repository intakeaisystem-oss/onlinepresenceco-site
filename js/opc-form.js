/* Online Presence Co. contact form: sends without leaving the page, so a weak signal never wipes what was typed and a
   second tap while it is sending does nothing. If this file does not load, the plain form still posts to the same address. */
(function () {
  var form = document.querySelector('form[action$="/audit"]'), err = document.querySelector("[data-error]");
  if (!form || !err || !window.fetch || !window.AbortController) return;
  var btn = form.querySelector('button[type="submit"]'), why = err.querySelector("[data-why]"), label = btn.innerHTML, sending = false;
  var WHY = { "bad phone": "Please check your phone number.", "missing details": "Please fill in your name, phone and email.",
    "no consent": "Please tick the box so we can contact you.", "too many tries": "Too many tries from this connection.", "no answer": "We didn't get an answer, so we can't be sure it arrived." };
  function busy(on) {
    sending = on; btn.disabled = on; btn.innerHTML = on ? "Sending\u2026" : label;
    if (on) btn.setAttribute("aria-busy", "true"); else btn.removeAttribute("aria-busy");
  }
  function fail(code) {
    busy(false);
    try { sessionStorage.removeItem("opc_audit"); } catch (e) {}
    why.textContent = WHY[code] || "That did not go through.";
    err.classList.add("on"); err.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  window.addEventListener("pageshow", function (e) { if (e.persisted) busy(false); });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;
    var data = {}, stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 45000);
    new FormData(form).forEach(function (v, k) { data[k] = k in data ? [].concat(data[k], v) : v; });
    err.classList.remove("on"); busy(true);
    fetch(form.action, { method: "POST", signal: stop.signal, headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        clearTimeout(timer);
        if (!j.ok) { fail(j.error); return; }
        if (j.quiet) { try { sessionStorage.removeItem("opc_audit"); } catch (e2) {} }   // spam trap: no conversion counted
        location.href = location.pathname + "?sent=1#form";
      })
      .catch(function () { clearTimeout(timer); fail("no answer"); });
  });
})();
