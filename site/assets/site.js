/* Menu and moving parts of the pages outside the workspace. Every language has its own pages
   (pipeline/localize.py), so the text is in the HTML; T() gives the few words that scripts write. */
(function () {
  "use strict";
  var LANG_KEY = "dipgod.lang", THEME_KEY = "dipgod.theme";
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (v) { return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
  var lang = document.documentElement.lang, app = new URL("../app.html", document.currentScript.src).href;
  var WORDS = window.DIPGOD_WORDS || {};

  /* the English text, or its translation on a page in another language; {0} is the first figure */
  window.T = function (text) {
    var a = arguments;
    return (WORDS[text] || text).replace(/\{(\d)\}/g, function (m, i) { return a[+i + 1]; });
  };

  window.Site = {
    start: function (fn) {
      menu();
      language();
      applyTheme(themePref());
      if (window.matchMedia) {
        try {
          matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
            if (themePref() === "system") applyTheme("system");
          });
        } catch (e) { /* older engines */ }
      }
      document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
      document.querySelectorAll("[data-wins]").forEach(tape);
      if (window.DIPGOD_MODULES) window.DIPGOD_MODULES.paint();
      if (fn) fn();
      document.querySelectorAll(".lp-wave").forEach(wave);
      document.querySelectorAll(".lp-badges").forEach(badges);
    }
  };

  /* The workspace opens in the language chosen here. Someone who has never chosen gets the
     language of the page they came in on; nobody is sent to another page. */
  function language() {
    var box = document.querySelector(".lp-lang");
    var save = function (l) { try { localStorage.setItem(LANG_KEY, l); } catch (e) { /* private mode */ } };
    try { if (lang !== "en" && !localStorage.getItem(LANG_KEY)) save(lang); } catch (e) { /* private mode */ }
    if (!box) return;
    box.addEventListener("click", function (e) { var a = e.target.closest("a"); if (a) save(a.lang); });
    document.addEventListener("click", function (e) { if (!box.contains(e.target)) box.open = false; });
    box.addEventListener("keydown", function (e) { if (e.key === "Escape") { box.open = false; box.firstElementChild.focus(); } });
  }

  /* Features opens a full-width panel under the bar: on hover with a short delay before it closes, on
     click and by keyboard. On phones the same panel is a full-screen menu behind the menu button. */
  function menu() {
    var bar = document.querySelector(".lp-nav"), btn = $("navFeat"), burger = $("navBurger"), acc = $("navAcc");
    if (!bar || !btn) return;
    var phone = matchMedia("(max-width: 940px)"), timer = 0, opened = 0;
    var scrim = document.createElement("div");
    scrim.className = "nav-scrim";
    bar.after(scrim);
    function set(on) {
      clearTimeout(timer);
      if (on && !bar.classList.contains("open")) opened = Date.now();
      bar.classList.toggle("open", on);
      btn.setAttribute("aria-expanded", String(on));
      burger.setAttribute("aria-expanded", String(on));
      document.body.style.overflow = on && phone.matches ? "hidden" : "";
      // on the homepage a strip runs above the bar: the menu starts where the bar is now
      if (on) bar.style.setProperty("--nav-top", Math.round(bar.getBoundingClientRect().top + bar.firstElementChild.offsetHeight) + "px");
    }
    var hover = function (el, type, fn) {
      el.addEventListener(type, function (e) { if (e.pointerType === "mouse" && !phone.matches) fn(); });
    };
    var later = function () { clearTimeout(timer); timer = setTimeout(function () { set(false); }, 140); };
    hover(btn, "pointerenter", function () { set(true); });
    hover($("navPanel"), "pointerenter", function () { clearTimeout(timer); });
    hover(bar, "pointerleave", later);
    bar.querySelectorAll(".lp-links a, .lp-brand, .lp-nav-right").forEach(function (a) { hover(a, "pointerenter", later); });
    // the click that follows a hover must not close what the hover has just opened
    btn.addEventListener("click", function () { set(!bar.classList.contains("open") || Date.now() - opened < 500); });
    burger.addEventListener("click", function () { set(!bar.classList.contains("open")); });
    acc.addEventListener("click", function () { acc.setAttribute("aria-expanded", String(acc.getAttribute("aria-expanded") !== "true")); });
    scrim.addEventListener("click", function () { set(false); });
    $("navPanel").addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
    bar.addEventListener("focusout", function (e) { if (e.relatedTarget && !bar.contains(e.relatedTarget)) set(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !bar.classList.contains("open")) return;
      set(false);
      (phone.matches ? burger : btn).focus();
    });
    phone.addEventListener("change", function () { set(false); });
  }

  function themePref() {
    try { return localStorage.getItem(THEME_KEY) || "system"; } catch (e) { return "system"; }
  }
  function resolved(pref) {
    if (pref === "light" || pref === "dark") return pref;
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function applyTheme(pref) { document.documentElement.dataset.theme = resolved(pref); }

  /* the running line of past signals: ticker and the move from the signal to the next opposite one.
     The row is there twice, so the loop has no seam; the copy is hidden from readers and the keyboard. */
  function tape(el) {
    var rows = window.DIPGOD_WINS || [];
    if (!rows.length) { el.hidden = true; return; }
    var row = function (copy) {
      return '<div' + (copy ? ' aria-hidden="true"' : "") + ">" + rows.map(function (r) {
        return '<a href="' + app + "#/overview?s=" + encodeURIComponent(r[0]) + '" title="' + r[3] + " → " + r[4] + '"' + (copy ? ' tabindex="-1"' : "") + "><b>" + esc(r[0]) + '</b><i class="' + (r[2] > 0 ? "up" : "down") + '">' + (r[2] > 0 ? "+" : "−") + Math.abs(r[2]) + "%</i><span>" +
          esc(T("after " + r[1] + " signal")) + "</span></a>";
      }).join("") + "</div>";
    };
    el.innerHTML = row(false) + row(true);
  }

  /* the footer's badges take turns; the one being pointed at or focused stays */
  function badges(el) {
    var all = el.children, i = 0;
    if (all.length < 2) return;
    setInterval(function () {
      if (document.hidden || el.matches(":hover, :focus-within")) return;
      all[i].classList.remove("on");
      i = (i + 1) % all.length;
      all[i].classList.add("on");
    }, 5000);
  }

  /* A slow sea of dots behind the first screen, the closing band and the footer: green in the dips,
     orange on the peaks. Still for people who ask for less motion, stopped when out of sight. */
  function wave(cv) {
    var c = cv.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)"), W = 0, H = 0, on = false, last = 0, GAP = 22;
    var css = function (n) { return getComputedStyle(cv).getPropertyValue(n).trim(); };
    function draw(ms) {
      var T = ms / 5200, ink = getComputedStyle(cv).color, up = css("--bull-fill"), down = css("--bear-fill"), rows = Math.ceil(H / GAP) + 2;
      c.clearRect(0, 0, W, H);
      for (var y = -1; y < rows; y++) for (var x = 0; x <= W / GAP + 1; x++) {
        var a = x * .19 + y * .11, v = (Math.sin(a + T) + Math.sin(x * .075 - y * .21 - T * .7) + Math.sin(y * .33 + T * .45)) / 3;
        var far = Math.max(0, Math.abs(v) - .45) / .55;
        c.fillStyle = far ? (v < 0 ? up : down) : ink;
        c.globalAlpha = .16 + far * .74;
        c.beginPath();
        c.arc(x * GAP, y * GAP - v * 12, 1.1 + far * 1.5, 0, 6.3);
        c.fill();
      }
    }
    function tick(ms) {
      if (!on || still.matches) return;
      if (ms - last > 40) { last = ms; draw(ms); }
      requestAnimationFrame(tick);
    }
    function size() {
      var r = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * r; cv.height = H * r;
      c.scale(r, r);
      draw(last || 4000);
    }
    new ResizeObserver(size).observe(cv);
    new MutationObserver(function () { draw(last || 4000); }).observe(document.documentElement, { attributeFilter: ["data-theme"] });
    new IntersectionObserver(function (e) { var was = on; on = e[e.length - 1].isIntersecting; if (on && !was) requestAnimationFrame(tick); }).observe(cv);
  }
})();
