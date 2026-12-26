/* Workspace shell: drawer, folding sidebar, settings page.
   Language and theme stay driven by the native <select> elements that app.js
   owns; the settings only mirror and dispatch, so there is one source of truth. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var LANG_KEY = "dipgod.lang";
  var THEME_KEY = "dipgod.theme";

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

  /* wide screens: the sidebar folds to icons and remembers it */
  function setupCollapse() {
    var btn = $("sbCollapse"), root = document.documentElement, KEY = "dipgod.sidebar";
    if (!btn) return;
    function set(on) {
      root.classList.toggle("sb-mini", on);
      btn.setAttribute("aria-expanded", String(!on));
      // charts redraw once the width has settled
      setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 280);
    }
    try { set(localStorage.getItem(KEY) === "mini"); } catch (e) {}
    btn.addEventListener("click", function () {
      var on = !root.classList.contains("sb-mini");
      set(on);
      try { localStorage.setItem(KEY, on ? "mini" : ""); } catch (e) {}
    });
    // folded items show their name on hover
    function names() {
      document.querySelectorAll(".sb-nav a, .sb-foot a").forEach(function (a) { a.title = a.textContent.trim(); });
    }
    document.addEventListener("dipgod:lang", names);
    names();
  }

  /* the logo goes to the homepage in the language of the workspace */
  function setupHome() {
    var HOME = { "zh-TW": "zh-tw/", ja: "ja/", ko: "ko/", de: "de/", fr: "fr/", nl: "nl/", es: "es/" };
    function set() {
      document.querySelectorAll('.sb-brand').forEach(function (a) { a.href = (HOME[document.documentElement.lang] || "") + "index.html"; });
    }
    document.addEventListener("dipgod:lang", set);
    set();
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

  /* settings: the buttons show and change the two hidden selects that app.js owns */
  function options(boxId, selId, icons) {
    var box = $(boxId), sel = $(selId);
    if (!box || !sel) return;
    function draw() {
      var had = box.contains(document.activeElement);
      box.innerHTML = Array.prototype.map.call(sel.options, function (o) {
        var name = icons && window.DIPGOD_T ? window.DIPGOD_T("theme." + o.value) : o.textContent, on = o.value === sel.value;
        return '<button type="button" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-v="' + o.value + '"' + (icons ? "" : ' lang="' + o.value + '"') + ">" +
          (icons ? '<svg class="i"><use href="#i-' + icons[o.value] + '"></use></svg>' : "") + "<span>" + name + '</span><svg class="i tick"><use href="#i-check"></use></svg></button>';
      }).join("");
      if (had) box.querySelector('[aria-checked="true"]').focus();
    }
    function pick(b) {
      sel.value = b.dataset.v;
      sel.dispatchEvent(new Event("change", { bubbles: true }));
      draw();
    }
    box.addEventListener("click", function (e) { var b = e.target.closest("[data-v]"); if (b) pick(b); });
    box.addEventListener("keydown", function (e) {
      var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      var all = Array.prototype.slice.call(box.children), at = all.indexOf(document.activeElement);
      all[(at + step + all.length) % all.length].focus();
      pick(document.activeElement);
    });
    draw();
    // names of the themes follow the language, which can also change with the account
    document.addEventListener("dipgod:lang", draw);
  }

  document.addEventListener("DOMContentLoaded", function () {
    setupDrawer();
    setupCollapse();
    setupHome();
    options("setLang", "lang");
    options("setTheme", "theme", { system: "monitor", light: "sun", dark: "moon" });
    // keep the theme icon honest when the system preference flips
    if (window.matchMedia) {
      try {
        matchMedia("(prefers-color-scheme: dark)").addEventListener("change", paintThemeBtn);
      } catch (e) { /* older engines */ }
    }
  });
})();
