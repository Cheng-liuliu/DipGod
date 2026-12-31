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
      document.querySelectorAll(".lp-bg").forEach(moving);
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

  /* The moving background. Still for people who ask for less motion, stopped when out of sight. */
  function moving(cv) {
    var c = cv.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)"), on = false, last = 0, draw = null;
    var dark = !!cv.closest(".lp-end"), make = cv.dataset.bg === "board" ? board : glass;
    function build() {
      var W = cv.clientWidth, H = cv.clientHeight, r = Math.min(2, window.devicePixelRatio || 1), cs = getComputedStyle(cv);
      if (!W || !H) return;
      cv.width = W * r; cv.height = H * r;
      c.setTransform(r, 0, 0, r, 0, 0);
      var v = function (n) { return cs.getPropertyValue(n).trim(); };
      draw = make(c, W, H, { up: v("--bull-fill"), down: v("--bear-fill"), ink: cs.color, bg: dark ? "#0b0b0b" : v("--bg"), dark: dark });
      draw(performance.now() / 1000, true);
    }
    function tick(ms) {
      if (!on || still.matches) return;
      if (draw && ms - last > 28) { last = ms; draw(ms / 1000, false); }
      requestAnimationFrame(tick);
    }
    new ResizeObserver(build).observe(cv);
    new MutationObserver(build).observe(document.documentElement, { attributeFilter: ["data-theme", "data-up"] });
    new IntersectionObserver(function (e) { var was = on; on = e[e.length - 1].isIntersecting; if (on && !was) requestAnimationFrame(tick); }).observe(cv);
    if (make === board && document.fonts) document.fonts.ready.then(build);
  }

  /* An exchange board of large companies with their move at the last close (data/landing.js).
     Now and then a tile lights up and turns over to another company. */
  function board(c, W, H, k) {
    var all = (window.DIPGOD_LANDING || {}).board || [], num = window.DIPGOD_NUM, small = W < 700;
    var gap = small ? 5 : 6, n = Math.max(3, Math.round(W / (small ? 104 : 140))), w = (W + gap) / n - gap, h = small ? 50 : 62;
    var cells = [], next = 0, pool = all.slice(), i, j, x;
    if (!pool.length) return function () {};
    for (i = pool.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); x = pool[i]; pool[i] = pool[j]; pool[j] = x; }
    for (i = 0; i < n * Math.ceil(H / (h + gap)); i++) cells.push({ x: i % n * (w + gap), y: Math.floor(i / n) * (h + gap), s: pool[i % pool.length], t0: -9 });
    function tile(o, age) {
      var up = o.s[1] >= 0, col = up ? k.up : k.down, heat = Math.min(1, Math.abs(o.s[1]) / 3);
      var glow = age > 2.4 ? 0 : age < .3 ? age / .3 : Math.pow(1 - (age - .3) / 2.1, 2), flip = Math.min(1, age / .3);
      c.clearRect(o.x - 1, o.y - 1, w + 2, h + 2);
      c.fillStyle = col;
      c.globalAlpha = (.035 + heat * .06) * (k.dark ? 1.7 : 1) + glow * .17;
      c.beginPath();
      if (c.roundRect) c.roundRect(o.x, o.y, w, h, 3); else c.rect(o.x, o.y, w, h);
      c.fill();
      c.save();
      c.clip();
      c.translate(0, (1 - flip) * 10);
      c.fillStyle = k.ink;
      c.globalAlpha = (.24 + glow * .46) * flip;
      c.font = "650 " + (small ? 12 : 14) + "px Inter, sans-serif";
      c.fillText(o.s[0], o.x + 11, o.y + h * .42);
      c.fillStyle = col;
      c.globalAlpha = (.42 + glow * .5) * flip;
      c.font = "600 " + (small ? 11 : 13) + "px Inter, sans-serif";
      c.fillText(num((up ? "+" : "−") + Math.abs(o.s[1]).toFixed(2) + "%"), o.x + 11, o.y + h * .76);
      c.restore();
    }
    return function (t, all) {
      if (!all && t > next) {
        next = t + 14 / Math.max(40, cells.length);
        var o = cells[Math.floor(Math.random() * cells.length)];
        if (t - o.t0 > 4) {
          var free = pool.filter(function (s) { return !cells.some(function (q) { return q.s === s; }); });
          if (free.length) o.s = free[Math.floor(Math.random() * free.length)];
          o.t0 = t;
        }
      }
      cells.forEach(function (o) { var age = t - o.t0; if (all || age < 2.6) tile(o, all ? 9 : age); });
    };
  }

  /* Soft light drifting behind ribbed glass: buy colour on the left, sell colour on the right. */
  function glass(c, W, H, k) {
    var s = document.createElement("canvas"), w = s.width = 240, h = s.height = 100, g = s.getContext("2d");
    var rib = W < 700 ? 26 : 44, n = Math.ceil(W / rib), sw = w / n, a = k.dark ? [.42, .16] : [.34, .13];
    // colour, place, size, pace, phase
    var spots = [[k.up, .03, .22, .30, .13, 0], [k.up, .20, .66, .22, .09, 4], [k.down, .98, .18, .32, .11, 2], [k.down, .80, .62, .20, .10, 1], ["#ffb300", .70, 0, .18, .12, 5]];
    var mix = function (col, part) { var v = parseInt((col.length < 5 ? col.replace(/\w/g, "$&$&") : col).slice(1), 16); return "rgba(" + [v >> 16, v >> 8 & 255, v & 255, part] + ")"; };
    var shade = document.createElement("canvas"), e = shade.getContext("2d"), ink = k.bg === "#ffffff" ? "#16171a" : "#ffffff", i;
    shade.width = rib; shade.height = 1;
    var edge = e.createLinearGradient(0, 0, rib, 0);
    [[0, k.bg, .5], [.16, k.bg, 0], [.8, ink, 0], [1, ink, .045]].forEach(function (q) { edge.addColorStop(q[0], mix(q[1], q[2])); });
    e.fillStyle = edge;
    e.fillRect(0, 0, rib, 1);
    spots = spots.map(function (b) { return b.concat([[mix(b[0], a[0]), mix(b[0], a[1]), mix(b[0], 0)]]); });
    c.imageSmoothingQuality = "high";
    return function (t) {
      g.clearRect(0, 0, w, h);
      spots.forEach(function (b) {
        var x = (b[1] + Math.sin(t * b[4] * 2.2 + b[5]) * .13) * w, y = (b[2] + Math.cos(t * b[4] * 1.7 + b[5]) * .16) * h, r = b[3] * w * (1 + .15 * Math.sin(t * b[4] + b[5]));
        var q = g.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, b[6][0]); q.addColorStop(.5, b[6][1]); q.addColorStop(1, b[6][2]);
        g.fillStyle = q;
        g.fillRect(0, 0, w, h);
      });
      c.clearRect(0, 0, W, H);
      for (i = 0; i < n; i++) {
        c.drawImage(s, Math.max(0, Math.min(w - sw * 5, (i - 2) * sw)), 0, sw * 5, h, i * rib, 0, rib, H);
        c.drawImage(shade, i * rib, 0, rib, H);
      }
    };
  }
})();
