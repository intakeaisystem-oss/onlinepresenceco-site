/* Online Presence Co. booking picker.
   Shows open call times (Mon-Fri, 9:00-4:30 Central, every 30 min) in the visitor's own time zone,
   hides times already booked, and books through the forms worker (confirmation + reminder emails). */
(function () {
  var root = document.getElementById("bk");
  if (!root) return;
  var form = root.querySelector("form");
  var TZ = "America/Chicago", FIRST = 9 * 60, LAST = 16 * 60 + 30, STEP = 30, DAYS = 20, LEAD_MS = 3 * 3600e3;
  var CLOSED = ["12-24", "12-25", "12-31", "01-01", "07-04"];
  var userTZ = (Intl.DateTimeFormat().resolvedOptions().timeZone) || TZ;
  var daysEl = root.querySelector("[data-days]"), timesEl = root.querySelector("[data-times]");
  var tzEl = root.querySelector("[data-tz]"), chosenEl = root.querySelector("[data-chosen]");
  var errEl = root.querySelector("[data-err]"), fallback = root.querySelector(".bk-fallback");
  var reqInput = form.querySelector('[name="requested_time"]'), localInput = form.querySelector('[name="local_time"]');
  var zoneInput = form.querySelector('[name="timezone"]'), subjInput = form.querySelector('[name="_subject"]');
  var API = root.getAttribute("data-api"), slotInput = form.querySelector('[name="slot"]');
  var pick = null, booked = {}, current = null;

  // One formatter per option set, reused: building one costs about 0.5 ms and the picker used to build several hundred.
  var dtfs = {};
  function dtf(opts) { var k = JSON.stringify(opts); return dtfs[k] || (dtfs[k] = new Intl.DateTimeFormat("en-US", opts)); }
  function parts(ms, tz) {
    var o = {};
    dtf({ timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms))
      .forEach(function (p) { o[p.type] = p.value; });
    return o;
  }
  function centralToMs(y, m, d, mins) {            // wall-clock time in Chicago -> UTC milliseconds
    var want = Date.UTC(y, m - 1, d, 0, mins), g = want;
    for (var i = 0; i < 3; i++) {
      var p = parts(g, TZ);
      g += want - Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
    }
    return g;
  }
  function fmt(ms, tz, opts) { return dtf(Object.assign({ timeZone: tz }, opts)).format(new Date(ms)); }
  function zoneName(ms, tz) {
    var n = dtf({ timeZone: tz, timeZoneName: "long" }).formatToParts(new Date(ms))
      .filter(function (p) { return p.type === "timeZoneName"; })[0];
    return n ? n.value : tz;
  }

  // Only some times are offered each day (same rule as the worker's offeredMins in lib.js; a test checks they match).
  function offeredMins(dateKey) {
    var h = function (str) { var x = 2166136261; for (var i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; } return x; };
    var all = []; for (var m = 540; m <= 990; m += 30) all.push(m);
    var k = 10 + (h(dateKey) % 5);
    return all.map(function (m) { return [h(dateKey + "#" + m), m]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, k).map(function (x) { return x[1]; }).sort(function (a, b) { return a - b; });
  }

  // Build the next DAYS business days that still have an offered time at least LEAD_MS away.
  var now = Date.now(), t = parts(now, TZ), base = Date.UTC(+t.year, +t.month - 1, +t.day), days = [];
  for (var i = 0; days.length < DAYS && i < 50; i++) {
    var dt = new Date(base + i * 864e5), wd = dt.getUTCDay();
    var y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate();
    var md = ("0" + m).slice(-2) + "-" + ("0" + d).slice(-2);
    if (wd === 0 || wd === 6 || CLOSED.indexOf(md) >= 0) continue;
    var slots = [], offer = offeredMins(y + "-" + md), anyOpen = false;
    for (var mins = FIRST; mins <= LAST; mins += STEP) {
      var ms = centralToMs(y, m, d, mins), ok = offer.indexOf(mins) >= 0;
      if (ms >= now + LEAD_MS) { slots.push({ ms: ms, ok: ok }); anyOpen = anyOpen || ok; }
    }
    if (anyOpen) days.push({ ms: centralToMs(y, m, d, 12 * 60), slots: slots });
  }

  // Validate the picker in the submit handler. A hidden required field blocks it.
  reqInput.required = false;
  fallback.hidden = true;
  tzEl.textContent = "Times are shown in your time zone (" + zoneName(now, userTZ) + ").";

  function press(list, btn) {
    list.querySelectorAll("button:not([disabled])").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
  }
  function showTimes(day, btn) {
    press(daysEl, btn);
    timesEl.innerHTML = "";
    current = { day: day, btn: btn };
    var open = day.slots.filter(function (s) { return s.ok && !booked[s.ms]; });
    if (!open.length) { timesEl.innerHTML = '<p class="muted">This day is full. Pick another day.</p>'; return; }
    // Only open times are drawn. Crossed-off times read as other people's bookings, which they are not.
    open.forEach(function (s) {
      var ms = s.ms, b = document.createElement("button");
      b.type = "button"; b.className = "bk-time"; b.textContent = fmt(ms, userTZ, { hour: "numeric", minute: "2-digit" });
      b.setAttribute("aria-pressed", ms === pick ? "true" : "false");
      b.addEventListener("click", function () { choose(ms, b); });
      timesEl.appendChild(b);
    });
  }
  function choose(ms, btn) {
    press(timesEl, btn);
    pick = ms;
    var central = fmt(ms, TZ, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " Central";
    var mine = fmt(ms, userTZ, { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
    reqInput.value = central;
    slotInput.value = String(ms);
    localInput.value = mine + " (" + zoneName(ms, userTZ) + ")";
    zoneInput.value = userTZ;
    chosenEl.textContent = mine + " · 15-minute call";
    errEl.hidden = true; if (root.querySelector("[data-err2]")) root.querySelector("[data-err2]").hidden = true;
    try { sessionStorage.setItem("opc_booking", mine); } catch (e) {}
  }

  if (!days.length) {
    daysEl.innerHTML = '<p class="muted">No times are open right now. Call or text us instead.</p>';
  }
  days.forEach(function (day, idx) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "bk-day"; b.setAttribute("aria-pressed", "false");
    b.title = fmt(day.ms, TZ, { weekday: "long", month: "long", day: "numeric" });
    b.innerHTML = "<small>" + fmt(day.ms, TZ, { weekday: "short" }) + "</small><b>" + fmt(day.ms, TZ, { day: "numeric" }) +
      "</b><span>" + fmt(day.ms, TZ, { month: "short" }) + "</span>";
    b.addEventListener("click", function () { showTimes(day, b); });
    daysEl.appendChild(b);
    if (idx === 0) showTimes(day, b);
  });

  var errEl2 = root.querySelector("[data-err2]");
  function say(msg) {
    errEl.textContent = msg; errEl.hidden = false;
    if (errEl2) { errEl2.textContent = msg; errEl2.hidden = false; try { errEl2.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {} }
  }
  function busy(on) {
    if (on) { sendBtn.setAttribute("data-label", sendBtn.innerHTML); sendBtn.disabled = true; sendBtn.setAttribute("aria-busy", "true"); sendBtn.textContent = "Booking\u2026"; }
    else { sendBtn.disabled = false; sendBtn.removeAttribute("aria-busy"); if (sendBtn.getAttribute("data-label")) sendBtn.innerHTML = sendBtn.getAttribute("data-label"); }
  }
  var WHY = { "bad phone": "Please check your phone number.", "bad email": "Please check your email address.",
    "missing details": "Please fill in your name, business, phone and email.", "no consent": "Please tick the box so we can contact you about the call.",
    "too soon": "That time is too close now. Please pick a later one.", "too far ahead": "That time is not open yet. Please pick an earlier one.",
    "too many tries": "Too many tries from this connection.", "unavailable": "That time is no longer open. Please pick another." };
  function loadBooked() {
    if (!API) return;
    fetch(API + "/slots", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
      booked = {}; (j.booked || []).forEach(function (ms) { booked[ms] = 1; });
      if (current) showTimes(current.day, current.btn);
    }).catch(function () {});
  }
  loadBooked();
  var sendBtn = form.querySelector('button[type="submit"]');
  window.addEventListener("pageshow", function (ev) { if (ev.persisted) busy(false); });   // back button: the button must not stay on "Booking..."
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!pick) { say("Pick a day and a time first."); daysEl.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    if (!form.reportValidity()) return;
    var name = (form.querySelector('[name="name"]').value || "").trim();
    subjInput.value = "Call booked: " + reqInput.value + (name ? " - " + name : "");
    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    var eid = "bk-" + pick + "-" + Math.random().toString(36).slice(2, 8);   // ties this booking to the Meta events fired on the thanks page
    data.event_id = eid;
    try { sessionStorage.setItem("opc_eid", eid); } catch (e2) {}
    busy(true);
    fetch(API + "/book", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); })
      .then(function (res) {
        if (res.j.ok) {
          // Only a booking the worker accepted counts as a conversion on the thanks page (not a picked-but-unsent time, not the spam trap).
          try { if (res.j.quiet) sessionStorage.removeItem("opc_booking"); else sessionStorage.setItem("opc_booked", sessionStorage.getItem("opc_booking") || String(pick)); } catch (e3) {}
          location.href = "/local/book/thanks/" + (res.j.confirmed === false ? "?c=0" : ""); return;
        }
        busy(false);
        if (res.status === 409) { pick = null; chosenEl.textContent = ""; say("Someone just booked that time. Please pick another."); loadBooked(); daysEl.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
        if (res.status === 429) { say("Too many tries from this connection. Please call or text (630) 765-0559 and we'll book you in."); return; }
        say((WHY[res.j.error] || "That didn't go through.") + " Or call or text (630) 765-0559 and we'll book you in.");
      })
      .catch(function () {
        busy(false);
        say("We couldn't reach the booking system. Please call or text (630) 765-0559.");
      });
  });
})();
