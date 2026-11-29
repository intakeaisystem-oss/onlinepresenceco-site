/* Online Presence Co. booking picker.
   Shows open call times (Mon-Fri, 9:00-4:30 Central, every 30 min) in the visitor's own time zone,
   then sends the chosen time with the form to info@onlinepresenceco.com. A request, confirmed by text. */
(function () {
  var root = document.getElementById("bk");
  if (!root) return;
  var form = root.querySelector("form");
  var TZ = "America/Chicago", FIRST = 9 * 60, LAST = 16 * 60 + 30, STEP = 30, DAYS = 10, LEAD_MS = 3 * 3600e3;
  var CLOSED = ["12-24", "12-25", "12-31", "01-01", "07-04"];
  var userTZ = (Intl.DateTimeFormat().resolvedOptions().timeZone) || TZ;
  var daysEl = root.querySelector("[data-days]"), timesEl = root.querySelector("[data-times]");
  var tzEl = root.querySelector("[data-tz]"), chosenEl = root.querySelector("[data-chosen]");
  var errEl = root.querySelector("[data-err]"), fallback = root.querySelector(".bk-fallback");
  var reqInput = form.querySelector('[name="requested_time"]'), localInput = form.querySelector('[name="local_time"]');
  var zoneInput = form.querySelector('[name="timezone"]'), subjInput = form.querySelector('[name="_subject"]');
  var pick = null;

  function parts(ms, tz) {
    var o = {};
    new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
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
  function fmt(ms, tz, opts) { return new Intl.DateTimeFormat("en-US", Object.assign({ timeZone: tz }, opts)).format(new Date(ms)); }
  function zoneName(ms, tz) {
    var n = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "long" }).formatToParts(new Date(ms))
      .filter(function (p) { return p.type === "timeZoneName"; })[0];
    return n ? n.value : tz;
  }

  // Build the next DAYS business days that still have a time at least LEAD_MS away.
  var now = Date.now(), t = parts(now, TZ), base = Date.UTC(+t.year, +t.month - 1, +t.day), days = [];
  for (var i = 0; days.length < DAYS && i < 40; i++) {
    var dt = new Date(base + i * 864e5), wd = dt.getUTCDay();
    var y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate();
    var md = ("0" + m).slice(-2) + "-" + ("0" + d).slice(-2);
    if (wd === 0 || wd === 6 || CLOSED.indexOf(md) >= 0) continue;
    var slots = [];
    for (var mins = FIRST; mins <= LAST; mins += STEP) {
      var ms = centralToMs(y, m, d, mins);
      if (ms >= now + LEAD_MS) slots.push(ms);
    }
    if (slots.length) days.push({ ms: centralToMs(y, m, d, 12 * 60), slots: slots });
  }

  fallback.hidden = true;
  tzEl.textContent = "Times are shown in your time zone (" + zoneName(now, userTZ) + ").";

  function press(list, btn) {
    list.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
  }
  function showTimes(day, btn) {
    press(daysEl, btn);
    timesEl.innerHTML = "";
    day.slots.forEach(function (ms) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "bk-time"; b.setAttribute("aria-pressed", "false");
      b.textContent = fmt(ms, userTZ, { hour: "numeric", minute: "2-digit" });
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
    localInput.value = mine + " (" + zoneName(ms, userTZ) + ")";
    zoneInput.value = userTZ;
    chosenEl.textContent = mine + " · 15-minute call";
    errEl.hidden = true;
    try { sessionStorage.setItem("opc_booking", mine); } catch (e) {}
  }

  if (!days.length) {
    daysEl.innerHTML = '<p class="muted">No times are open right now. Call or text us instead.</p>';
  }
  days.forEach(function (day, idx) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "bk-day"; b.setAttribute("aria-pressed", "false");
    b.setAttribute("aria-label", fmt(day.ms, TZ, { weekday: "long", month: "long", day: "numeric" }));
    b.innerHTML = "<small>" + fmt(day.ms, TZ, { weekday: "short" }) + "</small><b>" + fmt(day.ms, TZ, { day: "numeric" }) +
      "</b><span>" + fmt(day.ms, TZ, { month: "short" }) + "</span>";
    b.addEventListener("click", function () { showTimes(day, b); });
    daysEl.appendChild(b);
    if (idx === 0) showTimes(day, b);
  });

  form.addEventListener("submit", function (e) {
    if (!pick) {
      e.preventDefault();
      errEl.hidden = false;
      daysEl.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    var name = (form.querySelector('[name="name"]').value || "").trim();
    subjInput.value = "Call booked: " + reqInput.value + (name ? " - " + name : "");
  });
})();
