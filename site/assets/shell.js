/* Workspace shell: drawer, language/theme menus, breadcrumb.
   Language and theme stay driven by the native <select> elements that app.js
   owns — the menus only mirror and dispatch, so there is one source of truth. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var LANG_KEY = "signalyst.lang";
  var THEME_KEY = "signalyst.theme";

  /* ------------------------------------------------------------------ drawer */
  function setupDrawer() {
    var sb = document.querySelector(".sidebar");
    var btn = $("sbToggle");
    if (!sb || !btn) return;
    var bd = document.createElement("div");
    bd.className = "sb-backdrop";
    document.body.appendChild(bd);

    function open(on) {
      sb.classList.toggle("open", on);
      bd.classList.toggle("show", on);
      document.body.style.overflow = on ? "hidden" : "";
    }
    btn.addEventListener("click", function () { open(!sb.classList.contains("open")); });
    bd.addEventListener("click", function () { open(false); });
    sb.addEventListener("click", function (e) {
      if (e.target.closest("a") && window.matchMedia("(max-width: 1100px)").matches) open(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") open(false);
    });
  }

  /* ------------------------------------------------------------------ menus */
  function closeAll() {
    document.querySelectorAll(".pop.open").forEach(function (p) { p.classList.remove("open"); });
    document.querySelectorAll("[aria-expanded='true']").forEach(function (b) {
      b.setAttribute("aria-expanded", "false");
    });
  }
  document.addEventListener("click", closeAll);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(); });

  function tick() { return '<svg class="i i-14 tick"><use href="#i-check"></use></svg>'; }

  function wire(btnId, menuId, build) {
    var btn = $(btnId), menu = $(menuId);
    if (!btn || !menu) return;
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var isOpen = menu.classList.contains("open");
      closeAll();
      if (!isOpen) {
        build();
        menu.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
    menu.addEventListener("click", function (e) { e.stopPropagation(); });
  }

  /* language: mirror the native select app.js fills */
  function buildLang() {
    var menu = $("langMenu"), sel = $("lang");
    if (!menu || !sel) return;
    menu.innerHTML = Array.prototype.map.call(sel.options, function (o) {
      return '<button class="pop-item" role="menuitemradio" aria-checked="' +
        (o.value === sel.value) + '" data-v="' + o.value + '">' +
        "<span>" + o.textContent + "</span>" + tick() + "</button>";
    }).join("");
    menu.querySelectorAll("[data-v]").forEach(function (b) {
      b.addEventListener("click", function () {
        sel.value = b.dataset.v;
        sel.dispatchEvent(new Event("change", { bubbles: true }));
        closeAll();
      });
    });
  }

  var THEME_ICON = { system: "monitor", light: "sun", dark: "moon" };
  var THEME_LABEL = { system: "System", light: "Light", dark: "Dark" };

  function paintThemeBtn() {
    var btn = $("themeBtn");
    if (!btn) return;
    var pref = "system";
    try { pref = localStorage.getItem(THEME_KEY) || "system"; } catch (e) {}
    var name = THEME_ICON[pref] || "monitor";
    btn.innerHTML = '<svg class="i"><use href="#i-' + name + '"></use></svg>';
  }

  function buildTheme() {
    var menu = $("themeMenu"), sel = $("theme");
    if (!menu || !sel) return;
    var cur = "system";
    try { cur = localStorage.getItem(THEME_KEY) || "system"; } catch (e) {}
    menu.innerHTML = ["system", "light", "dark"].map(function (v) {
      return '<button class="pop-item" role="menuitemradio" aria-checked="' + (v === cur) +
        '" data-v="' + v + '"><svg class="i i-14"><use href="#i-' + THEME_ICON[v] +
        '"></use></svg><span>' + THEME_LABEL[v] + "</span>" + tick() + "</button>";
    }).join("");
    menu.querySelectorAll("[data-v]").forEach(function (b) {
      b.addEventListener("click", function () {
        sel.value = b.dataset.v;
        sel.dispatchEvent(new Event("change", { bubbles: true }));
        paintThemeBtn();
        closeAll();
      });
    });
  }

  /* ------------------------------------------------------------------ chrome */
  function syncCrumb() {
    var el = $("crumb");
    if (!el) return;
    var a = document.querySelector(".sb-nav a.active") ||
      document.querySelector(".tabbar a.active");
    if (!a) return;
    var label = a.querySelector("span:not([class])");
    if (label && el.textContent !== label.textContent) el.textContent = label.textContent;
  }

  document.addEventListener("DOMContentLoaded", function () {
    setupDrawer();
    wire("langBtn", "langMenu", buildLang);
    wire("themeBtn", "themeMenu", buildTheme);
    paintThemeBtn();
    setInterval(syncCrumb, 350);
    // keep the theme icon honest when the system preference flips
    if (window.matchMedia) {
      try {
        matchMedia("(prefers-color-scheme: dark)").addEventListener("change", paintThemeBtn);
      } catch (e) { /* older engines */ }
    }
  });
})();
