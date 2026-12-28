/* The search box for one stock or ETF, on the tools and under the homepage's chart. The names
   (data/tool_names.js) load when the box is first used; the tools also load prices, one ticker at a time. */
(function () {
  "use strict";
  var root = new URL("../", document.currentScript.src).href, names;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function script(src, day) {
    return new Promise(function (ok, no) {
      var s = document.createElement("script");
      s.src = root + src + "?d=" + day;
      s.onload = ok;
      s.onerror = function () { s.remove(); no(new Error(src)); };
      document.head.appendChild(s);
    });
  }
  function need(day) {
    if (!names) {
      names = script("data/tool_names.js", day).then(function () { return window.DIPGOD_NAMES; });
      names.catch(function () { names = null; });
    }
    return names;
  }
  function search(list, q) {
    q = q.trim().toUpperCase().replace(/^\$/, "");
    var t = q.replace(/\./g, "-"), tiers = [[], [], [], []];
    if (!q) return [];
    list.forEach(function (r) {
      var n = r[1].toUpperCase();
      if (r[0] === t) tiers[0].push(r);
      else if (n.indexOf(q) === 0) tiers[1].push(r);
      else if (r[0].indexOf(t) === 0) tiers[2].push(r);
      else if (n.indexOf(" " + q) >= 0) tiers[3].push(r);
    });
    return [].concat.apply([], tiers);
  }

  /* form: an input and a list; day: the date of the data; pick(ticker) when one is chosen */
  window.DIPGOD_FIND = function (form, day, pick) {
    var input = form.querySelector("input"), hits = form.querySelector("ul"), found = [], at = -1;
    function close() { hits.hidden = true; at = -1; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); }
    /* above the box when there is no room below, as with a phone's keyboard open */
    function show() {
      hits.hidden = false;
      hits.classList.remove("over");
      var v = window.visualViewport, h = hits.offsetHeight + 8, y = form.getBoundingClientRect();
      hits.classList.toggle("over", y.bottom + h > (v ? v.offsetTop + v.height : innerHeight) && y.top - h > 90);
    }
    function mark(k) {
      at = k;
      [].forEach.call(hits.children, function (li, i) { li.setAttribute("aria-selected", i === k); });
      if (k >= 0) input.setAttribute("aria-activedescendant", hits.id + k);
      else input.removeAttribute("aria-activedescendant");
    }
    function choose(t) { close(); input.value = t; input.blur(); pick(t); }
    function say(text) { close(); found = []; hits.innerHTML = '<li class="none" role="presentation">' + text + "</li>"; show(); }
    function failed() { say(T("Could not load the prices. Please try again.")); }
    function suggest() {
      var q = input.value;
      if (!q.trim()) return close();
      need(day).then(function (list) {
        if (input.value !== q || document.activeElement !== input) return;
        found = search(list, q).slice(0, 6);
        if (!found.length) return say(T("Nothing found for “{0}”.", esc(q.trim())));
        hits.innerHTML = found.map(function (r, i) { return '<li role="option" id="' + hits.id + i + '" aria-selected="false" data-t="' + esc(r[0]) + '"><b>' + esc(r[0]) + "</b> " + esc(r[1]) + "</li>"; }).join("");
        show();
        input.setAttribute("aria-expanded", "true");
        mark(-1);
      }, failed);
    }
    input.addEventListener("focus", function () { need(day).catch(function () {}); if (input.value) { input.select(); suggest(); } });
    input.addEventListener("input", suggest);
    input.addEventListener("blur", close);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
      if (hits.hidden || !found.length || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
      e.preventDefault();
      mark((at + (e.key === "ArrowDown" ? 1 : found.length + (at < 0 ? 0 : -1))) % found.length);
    });
    hits.addEventListener("pointerdown", function (e) { e.preventDefault(); });     // the box keeps the focus until the click
    hits.addEventListener("click", function (e) { var li = e.target.closest("[data-t]"); if (li) choose(li.dataset.t); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (at >= 0) return choose(found[at][0]);
      var q = input.value;
      if (!q.trim()) return input.focus();
      need(day).then(function (list) {
        var r = search(list, q)[0];
        if (r) choose(r[0]); else say(T("Nothing found for “{0}”.", esc(q.trim())));
      }, failed);
    });
    return {
      failed: failed, input: input,
      /* the name and prices of one ticker; no name when it is not covered */
      load: function (t) {
        return need(day).then(function (list) {
          var row = list.filter(function (x) { return x[0] === t; })[0], done = function () { return { t: t, n: row[1], px: window.DIPGOD_PX[t] }; };
          if (!row) return { t: t };
          return (window.DIPGOD_PX || {})[t] ? done() : script("data/px/" + encodeURIComponent(t) + ".js", day).then(done);
        });
      }
    };
  };
})();
