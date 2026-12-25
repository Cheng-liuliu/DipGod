/* Language, theme and copy for the pages outside the workspace: landing, FAQ, About, 404. */
(function () {
  "use strict";
  var LANG_KEY = "dipgod.lang", THEME_KEY = "dipgod.theme";
  var PACK = window.DIPGOD_SITE;
  var LOCALES = [["en", "English"], ["ja", "日本語"], ["ko", "한국어"], ["de", "Deutsch"], ["fr", "Français"], ["nl", "Nederlands"], ["es", "Español"], ["zh-TW", "繁體中文"]]
    .map(function (l) { return { code: l[0], label: l[1] }; });
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (v) { return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
  var lang = "en", onPaint = null;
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
    }
  };

  function paint() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-l]").forEach(function (el) { el.textContent = Site.t(el.getAttribute("data-l")); });
    var h = document.querySelector(".lp-doc h1[data-l]");
    if (h) document.title = h.textContent + (h.textContent.indexOf("DipGod") < 0 ? " | DipGod" : "");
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
})();
