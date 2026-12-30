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

  /* The workspace opens in the language chosen here; someone who has never chosen gets the language of
     the page they came in on. Signed-in people see every page in their account's language. Everyone
     else stays where they are, with a tip by the globe when the browser speaks another language. */
  var API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "http://" + location.hostname + ":8787" : location.hostname === "dipgod.com" ? "https://api.dipgod.com" : null;
  var NEW_KEY = "dipgod.lang.new", TIP_KEY = "dipgod.lang.tip";
  function item(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) { /* private mode */ }
    return null;
  }
  /* the list stays for the next sign-in, as in account.js */
  function signedOut() {
    try { var w = JSON.parse(item("dipgod.watch")); w.owner = null; item("dipgod.watch", JSON.stringify(w)); } catch (e) { /* no list here */ }
    mark();
  }
  function mark() { document.documentElement.toggleAttribute("data-member", /"owner":"/.test(item("dipgod.watch") || "")); }
  // signed in or out in another tab, or before coming back here
  window.addEventListener("storage", function (e) { if (e.key === "dipgod.watch") mark(); });
  window.addEventListener("pageshow", mark);

  function language() {
    var box = document.querySelector(".lp-lang"), member = false;
    try { member = !!JSON.parse(item("dipgod.watch")).owner; } catch (e) { /* no list here */ }
    if (lang !== "en" && !item(LANG_KEY)) item(LANG_KEY, lang);
    if (!box) return;
    // this page in language l, or null where there is only an English one: the menu of such a page leads to the homepages
    var all = document.querySelector('link[rel="alternate"][hreflang]');
    var twin = function (l) {
      return all && [].filter.call(box.querySelectorAll("div a"), function (a) { return a.lang === l; })[0] || null;
    };
    var go = function (l) { var a = l && l !== lang && twin(l); if (a) location.replace(a.href + location.search + location.hash); return !!a; };
    var send = function (l) {
      fetch(API + "/settings", { method: "PUT", credentials: "include", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang: l }) })
        .then(function (r) { if (r.ok && item(LANG_KEY) === l) item(NEW_KEY, null); }).catch(function () { /* the next page sends it */ });
    };
    box.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (!a) return;
      item(LANG_KEY, a.lang);
      item(TIP_KEY, "off");
      if (member && API) { item(NEW_KEY, "1"); send(a.lang); }
    });
    document.addEventListener("click", function (e) { if (!box.contains(e.target)) box.open = false; });
    box.addEventListener("keydown", function (e) { if (e.key === "Escape") { box.open = false; box.firstElementChild.focus(); } });
    if (!member || !API) return tip(box, twin);
    if (item(NEW_KEY)) send(item(LANG_KEY));
    else {
      // session over, or language changed on another device? asked once a visit
      var asked = null;
      try { asked = sessionStorage.getItem("dipgod.me"); } catch (e) { /* private mode */ }
      if (!asked) fetch(API + "/me", { credentials: "include" }).then(function (r) { if (!r.ok) throw r; return r.json(); }).then(function (r) {
        try { sessionStorage.setItem("dipgod.me", "1"); } catch (e) { /* private mode */ }
        if (!r.user) return signedOut();
        if (!r.user.lang || item(NEW_KEY)) return;
        item(LANG_KEY, r.user.lang);
        go(r.user.lang);
      }).catch(function () { /* offline */ });
    }
    go(item(LANG_KEY));
  }

  /* in the browser's language, as the visitor may not read this page's */
  var TIP = {
    en: ["DipGod is available in English", "View in English", "Close"], "zh-TW": ["DipGod 有繁體中文版", "切換為繁體中文", "關閉"],
    ja: ["DipGod は日本語でも見られます", "日本語で見る", "閉じる"], ko: ["DipGod을 한국어로도 볼 수 있습니다", "한국어로 보기", "닫기"],
    de: ["DipGod gibt es auch auf Deutsch", "Auf Deutsch ansehen", "Schließen"], fr: ["DipGod existe aussi en français", "Voir en français", "Fermer"],
    nl: ["DipGod is er ook in het Nederlands", "In het Nederlands bekijken", "Sluiten"], es: ["DipGod también está en español", "Ver en español", "Cerrar"]
  };
  function tip(box, twin) {
    if (item(TIP_KEY)) return;
    var want = (navigator.languages || [navigator.language || ""]).map(function (l) {
      l = l.toLowerCase().split("-")[0];
      return l === "zh" ? "zh-TW" : l;
    }).filter(function (l) { return TIP[l]; })[0], a = want && want !== lang && twin(want);
    if (!a) return;
    var el = document.createElement("div"), w = TIP[want];
    el.className = "lang-tip";
    el.lang = want;
    el.innerHTML = "<p>" + w[0] + '</p><a class="btn btn-primary btn-sm" href="' + a.getAttribute("href") + '">' + w[1] + '</a><button type="button" class="btn btn-icon btn-ghost" aria-label="' + w[2] + '"><svg class="i"><use href="#i-x"></use></svg></button>';
    box.after(el);
    var place = function () {
      // the pointer stays under the globe wherever the bar puts it
      var g = box.getBoundingClientRect(), r = el.getBoundingClientRect();
      el.style.setProperty("--at", Math.round(r.right - g.left - g.width / 2) + "px");
    };
    var close = function () { el.remove(); removeEventListener("resize", place); };
    place();
    addEventListener("resize", place);
    el.addEventListener("click", function (e) {
      if (e.target.closest("button")) { item(TIP_KEY, "off"); close(); }
      else if (e.target.closest("a")) { item(TIP_KEY, "off"); item(LANG_KEY, want); }
    });
    box.addEventListener("toggle", function () { if (box.open) close(); });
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
      // on phones the menu starts under the strip and the bar
      if (on) bar.style.setProperty("--nav-top", Math.round(bar.querySelector(".lp-nav-in").getBoundingClientRect().bottom) + "px");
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
        return '<a href="' + app + "#/overview?s=" + encodeURIComponent(r[0]) + '" title="' + r[3] + " → " + r[4] + '"' + (copy ? ' tabindex="-1"' : "") + '><em class="' + r[1] + '" aria-hidden="true">' + (r[1] === "buy" ? "B" : "S") + "</em><b>" + esc(r[0]) + '</b><i class="' + (r[2] > 0 ? "up" : "down") + '">' + (r[2] > 0 ? "+" : "−") + window.DIPGOD_NUM(Math.abs(r[2])) + "%</i><span>" +
          esc(T("after " + r[1] + " signal")) + "</span></a>";
      }).join("") + "</div>";
    };
    el.innerHTML = '<b class="tape-tag">' + esc(T("Backtest")) + "</b>" + row(false) + row(true);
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
    new MutationObserver(function () { draw(last || 4000); }).observe(document.documentElement, { attributeFilter: ["data-theme", "data-up"] });
    new IntersectionObserver(function (e) { var was = on; on = e[e.length - 1].isIntersecting; if (on && !was) requestAnimationFrame(tick); }).observe(cv);
  }
})();
