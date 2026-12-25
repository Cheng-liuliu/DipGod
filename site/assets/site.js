/* Language, theme and copy for the pages outside the workspace: landing, FAQ, About, 404. */
(function () {
  "use strict";
  var LANG_KEY = "dipgod.lang", THEME_KEY = "dipgod.theme";
  var PACK = window.DIPGOD_SITE;
  var LOCALES = [["en", "English"], ["ja", "日本語"], ["ko", "한국어"], ["de", "Deutsch"], ["fr", "Français"], ["nl", "Nederlands"], ["es", "Español"], ["zh-TW", "繁體中文"]]
    .map(function (l) { return { code: l[0], label: l[1] }; });
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (v) { return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
  var lang = "en", onPaint = null, app = new URL("../app.html", document.currentScript.src).href;
  try { lang = localStorage.getItem(LANG_KEY) || "en"; } catch (e) {}
  if (!PACK[lang]) lang = "en";

  /* a page with more copy than the shared pack sets Site.copy(key, lang) */
  var Site = window.Site = {
    copy: null,
    lang: function () { return lang; },
    t: function (key) {
      var find = function (l) { return (Site.copy && Site.copy(key, l)) || PACK[l][key]; };
      return find(lang) || find("en") || key;
    },
    start: function (fn) {
      onPaint = fn;
      wireMenu("lpLangBtn", "lpLangMenu", buildLangMenu);
      wireMenu("lpThemeBtn", "lpThemeMenu", buildThemeMenu);
      applyTheme(themePref());
      if (window.matchMedia) {
        try {
          matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
            if (themePref() === "system") applyTheme("system");
          });
        } catch (e) { /* older engines */ }
      }
      paint();
      document.querySelectorAll(".lp-wave").forEach(wave);
    }
  };

  function paint() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-l]").forEach(function (el) { el.textContent = Site.t(el.getAttribute("data-l")); });
    var h = document.querySelector(".lp-doc h1[data-l]");
    if (h) document.title = h.textContent + (h.textContent.indexOf("DipGod") < 0 ? " | DipGod" : "");
    document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
    document.querySelectorAll("[data-wins]").forEach(tape);
    buildLangMenu();
    buildThemeMenu();
    if (onPaint) onPaint();
  }

  function applyLang(code) {
    lang = PACK[code] ? code : "en";
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    paint();
  }

  function closeAll() {
    document.querySelectorAll(".pop.open").forEach(function (p) { p.classList.remove("open"); });
    document.querySelectorAll("[aria-expanded='true']").forEach(function (b) {
      b.setAttribute("aria-expanded", "false");
    });
  }

  function wireMenu(btnId, menuId, build) {
    var btn = $(btnId), menu = $(menuId);
    if (!btn || !menu) return;
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = menu.classList.contains("open");
      closeAll();
      if (!open) {
        build();
        menu.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
    menu.addEventListener("click", function (e) { e.stopPropagation(); });
  }

  document.addEventListener("click", closeAll);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(); });

  function tick() { return '<svg class="i i-14 tick"><use href="#i-check"></use></svg>'; }

  function buildLangMenu() {
    var menu = $("lpLangMenu");
    if (!menu) return;
    menu.innerHTML = LOCALES.map(function (l) {
      return '<button class="pop-item" role="menuitemradio" aria-checked="' +
        (l.code === lang) + '" data-code="' + l.code + '">' +
        "<span>" + esc(l.label) + "</span>" + tick() + "</button>";
    }).join("");
    menu.querySelectorAll("[data-code]").forEach(function (b) {
      b.addEventListener("click", function () { applyLang(b.dataset.code); closeAll(); });
    });
  }

  function themePref() {
    try { return localStorage.getItem(THEME_KEY) || "system"; } catch (e) { return "system"; }
  }
  function resolved(pref) {
    if (pref === "light" || pref === "dark") return pref;
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function applyTheme(pref) {
    document.documentElement.dataset.theme = resolved(pref);
    try { localStorage.setItem(THEME_KEY, pref); } catch (e) {}
    var btn = $("lpThemeBtn");
    if (btn) {
      var ico = pref === "light" ? "sun" : pref === "dark" ? "moon" : "monitor";
      btn.innerHTML = '<svg class="i"><use href="#i-' + ico + '"></use></svg>';
    }
  }
  function buildThemeMenu() {
    var menu = $("lpThemeMenu");
    if (!menu) return;
    var cur = themePref();
    var opts = [["system", Site.t("theme.system"), "monitor"], ["light", Site.t("theme.light"), "sun"], ["dark", Site.t("theme.dark"), "moon"]];
    menu.innerHTML = opts.map(function (o) {
      return '<button class="pop-item" role="menuitemradio" aria-checked="' + (o[0] === cur) +
        '" data-theme-pref="' + o[0] + '"><svg class="i i-14"><use href="#i-' + o[2] +
        '"></use></svg><span>' + o[1] + "</span>" + tick() + "</button>";
    }).join("");
    menu.querySelectorAll("[data-theme-pref]").forEach(function (b) {
      b.addEventListener("click", function () {
        applyTheme(b.dataset.themePref);
        buildThemeMenu();
        closeAll();
      });
    });
  }

  /* the running line of past signals: ticker and the move from the signal to the next opposite one.
     The row is there twice, so the loop has no seam; the copy is hidden from readers and the keyboard. */
  function tape(el) {
    var rows = window.DIPGOD_WINS || [];
    if (!rows.length) { el.hidden = true; return; }
    var row = function (copy) {
      return '<div' + (copy ? ' aria-hidden="true"' : "") + ">" + rows.map(function (r) {
        return '<a href="' + app + "#/overview?s=" + encodeURIComponent(r[0]) + '" title="' + r[3] + " → " + r[4] + '"' + (copy ? ' tabindex="-1"' : "") + "><b>" + esc(r[0]) + '</b><i class="' + (r[2] > 0 ? "up" : "down") + '">' + (r[2] > 0 ? "+" : "−") + Math.abs(r[2]) + "%</i><span>" +
          esc(Site.t("w." + r[1])) + "</span></a>";
      }).join("") + "</div>";
    };
    el.innerHTML = row(false) + row(true);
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
