/* Online Presence Co.: sample players, and the hero ad with its timeline. Everything still reads without this file. */
(function () {
  var players = [].slice.call(document.querySelectorAll("[data-player]"));
  var hero = document.querySelector("[data-hero]"), sound = document.querySelector("[data-sound]");
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function go(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function setSound(on) {
    if (!hero) return;
    hero.muted = !on;
    sound.textContent = on ? "Turn sound off" : "Turn sound on";
    sound.setAttribute("aria-pressed", on ? "true" : "false");
  }
  players.forEach(function (box) {
    var v = box.querySelector("video"), b = box.querySelector("[data-play]");
    b.addEventListener("click", function () {
      players.forEach(function (o) { if (o !== box) o.querySelector("video").pause(); });
      setSound(false);
      b.hidden = true; v.controls = true; go(v); v.focus();
    });
    v.addEventListener("ended", function () { b.hidden = false; v.controls = false; });
  });
  // On a phone the model only needs the part of the section its picture stands in, not the whole of it.
  function fit() {
    var small = window.innerWidth <= 900;
    [].forEach.call(document.querySelectorAll(".model"), function (m) {
      var s = m.parentNode.querySelector("[data-stage]");
      m.style.height = small && s ? Math.round(s.getBoundingClientRect().bottom - m.parentNode.getBoundingClientRect().top + 24) + "px" : "";
    });
  }
  fit(); addEventListener("resize", fit); if (document.fonts) document.fonts.ready.then(fit);
  // The phone menu closes with Escape and keeps the keyboard inside while it is open.
  var menu = document.querySelector("[data-mnav]"), burger = document.querySelector("[data-burger]");
  if (menu && burger) {
    var rest = [].slice.call(document.querySelectorAll("header,main,footer")), shut = menu.querySelector("[data-close]"), was = false;
    new MutationObserver(function () {
      var on = menu.classList.contains("on"); if (on === was) return; was = on;
      rest.forEach(function (n) { n.inert = on; });
      (on ? shut : burger).focus();
    }).observe(menu, { attributes: true, attributeFilter: ["class"] });
    addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("on")) shut.click(); });
  }
  if (!hero) return;
  var hold = document.querySelector("[data-hold]"), held = still;
  function setHold(on) { held = on; hold.setAttribute("aria-label", on ? "Play the video" : "Pause the video"); hold.classList.toggle("off", on); if (on) hero.pause(); else go(hero); }
  hold.addEventListener("click", function () { setHold(!held); });
  if (still) setHold(true);
  if (still) { hero.removeAttribute("autoplay"); hero.pause(); }
  sound.addEventListener("click", function () {
    var on = hero.muted;
    if (on) { players.forEach(function (o) { o.querySelector("video").pause(); }); hero.currentTime = 0; }
    setSound(on); if (on || !still) setHold(false); else setHold(true);
  });
  var parts = [].slice.call(document.querySelectorAll("[data-cut] button"));
  parts.forEach(function (b) {
    b.addEventListener("click", function () { hero.currentTime = +b.getAttribute("data-from") + 0.05; setHold(false);
      var r = phone.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) phone.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    });
  });
  var last = -1, phone = hero.parentNode;
  function tick() {
    var t = hero.currentTime, now = -1;
    parts.forEach(function (b, i) {
      var a = +b.getAttribute("data-from"), z = +b.getAttribute("data-to"), p = Math.max(0, Math.min(1, (t - a) / (z - a)));
      b.style.setProperty("--p", p);
      if (t >= a && t < z) now = i;
      b.parentNode.classList.toggle("now", now === i);
    });
    if (now !== last && now >= 0) { last = now; hero.dataset.part = now; document.dispatchEvent(new CustomEvent("ad-part", { detail: { part: now, from: phone } })); }
  }
  hero.addEventListener("timeupdate", tick);
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) hero.pause(); else if (!held) go(hero);
  }).observe(hero);
})();
