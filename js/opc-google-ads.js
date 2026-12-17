/* Google Ads measurement. Leave blank until the account and privacy review are complete.
   The ID and label are public tag identifiers, never account credentials. */
(function () {
  var config = { tagId: "", bookingLabel: "" };
  if (!/^AW-\d{6,15}$/.test(config.tagId) || !/^[A-Za-z0-9_-]{5,100}$/.test(config.bookingLabel)) return;
  var seen = Object.create(null);
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", config.tagId, { send_page_view: false });
  var script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(config.tagId);
  document.head.appendChild(script);
  // Called only after the booking worker accepts a reservation. A direct visit to the
  // confirmation page does not call this function. The same attempt keeps the same ID.
  window.opcGoogleBooked = function (eventId, next) {
    if (typeof eventId !== "string" || !/^bk-\d{10,15}-[a-f0-9]{16}$/.test(eventId) || seen[eventId]) return false;
    seen[eventId] = true;
    var finished = false, timer;
    function done() {
      if (finished) return;
      finished = true; window.clearTimeout(timer);
      if (typeof next === "function") next();
    }
    timer = window.setTimeout(done, 1000);
    try {
      window.gtag("event", "conversion", { send_to: config.tagId + "/" + config.bookingLabel,
        transaction_id: eventId, event_callback: done, event_timeout: 800 });
    } catch (e) { window.clearTimeout(timer); return false; }
    return true;
  };
})();
