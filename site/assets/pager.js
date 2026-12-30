/* One pager for every list in the workspace.
     var rows = DIPGOD_PAGER.cut("ins", all, { sizes: ROWS, sig: filters, paint: paintTable });
     list.innerHTML = ...rows...;  DIPGOD_PAGER.put(list, "ins");      // or + DIPGOD_PAGER.bar("ins") in a string
   `size` fixes the page length; `sizes` lets the reader choose it, and the choice is kept for all lists
   that offer the same ones. A new `sig` (another filter, another stock) goes back to the first page. */
(function () {
  "use strict";
  var KEY = "dipgod.pagesize", S = {}, kept = {};
  try { kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* private mode */ }
  var ROWS = [25, 50, 100], CARDS = [24, 48, 96];
  var T = function (k) { return window.DIPGOD_APP.t(k); };
  var n0 = function (n) { return window.DIPGOD_NUM(n.toLocaleString("en-US")); };

  function cut(key, list, o) {
    var s = S[key] || (S[key] = { at: 0 }), sig = String(o.sig == null ? "" : o.sig), picked = o.sizes && kept[o.sizes[0]];
    if (s.sig !== sig) s.at = 0;
    s.sig = sig; s.paint = o.paint; s.sizes = o.sizes; s.n = list.length;
    s.size = o.sizes ? (o.sizes.indexOf(picked) >= 0 ? picked : o.sizes[0]) : o.size;
    // two or three left over are not worth a page of their own
    s.pages = s.n <= s.size * 1.25 ? 1 : Math.ceil(s.n / s.size);
    s.at = Math.max(0, Math.min(s.at, s.pages - 1));
    return s.pages === 1 ? list : list.slice(s.at * s.size, (s.at + 1) * s.size);
  }

  /* 1 … 4 5 6 … 12 */
  function numbers(at, pages) {
    var out = [], last = -1;
    for (var i = 0; i < pages; i++) {
      if (i && i !== pages - 1 && Math.abs(i - at) > 1 && !(pages <= 6)) continue;
      if (i - last > 1) out.push(-1);
      out.push(i); last = i;
    }
    return out;
  }

  function bar(key) {
    var s = S[key];
    if (!s || (s.pages === 1 && !(s.sizes && s.n > s.sizes[0] * 1.25))) return "";
    var step = function (to, name, d) {
      return '<button type="button" class="pg-step" data-page="' + to + '" data-as="' + name + '" aria-label="' + T("page." + name) + '"' + (to < 0 || to >= s.pages ? " disabled" : "") +
        '><svg viewBox="0 0 18 18" aria-hidden="true"><path d="' + d + '"/></svg></button>';
    };
    var from = s.pages === 1 ? 1 : s.at * s.size + 1, to = s.pages === 1 ? s.n : Math.min(s.n, from + s.size - 1);
    return '<nav class="pager" data-key="' + key + '" aria-label="' + T("page.nav") + '"><span class="pg-n">' + n0(from) + "–" + n0(to) + " / " + n0(s.n) + "</span>" +
      (s.sizes ? '<label class="pg-size">' + T("page.size") + "<select>" + s.sizes.map(function (z) { return "<option" + (z === s.size ? " selected" : "") + ">" + z + "</option>"; }).join("") + "</select></label>" : "") +
      (s.pages === 1 ? "" : '<span class="pg-go">' + step(s.at - 1, "prev", "M11 4.5L6.5 9l4.5 4.5") +
        numbers(s.at, s.pages).map(function (i) {
          return i < 0 ? '<span class="pg-gap">…</span>' : '<button type="button" data-page="' + i + '" data-as="' + i + '"' + (i === s.at ? ' class="active" aria-current="page"' : "") + ">" + (i + 1) + "</button>";
        }).join("") + step(s.at + 1, "next", "M7 4.5L11.5 9 7 13.5") + "</span>") + "</nav>";
  }

  /* the pager right after a list, in place of the one from the last paint */
  function put(list, key) {
    var old = list.nextElementSibling;
    if (old && old.classList.contains("pager")) old.remove();
    list.insertAdjacentHTML("afterend", bar(key));
  }

  function turn(key, as) {
    S[key].paint();
    var nav = document.querySelector('.pager[data-key="' + key + '"]');
    if (!nav) return;
    var on = as === "size" ? nav.querySelector("select") : nav.querySelector('[data-as="' + as + '"]:not(:disabled)') || nav.querySelector(".active");
    if (on) on.focus({ preventScroll: true });
    // the next page is read from its top
    var list = nav.previousElementSibling;
    if (list && list.getBoundingClientRect().top < 60) { list.style.scrollMarginTop = "112px"; list.scrollIntoView({ block: "start" }); }
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".pager [data-page]");
    if (!b) return;
    var key = b.closest(".pager").dataset.key;
    S[key].at = +b.dataset.page;
    turn(key, b.dataset.as);
  });
  document.addEventListener("change", function (e) {
    var nav = e.target.closest(".pager"), s = nav && S[nav.dataset.key];
    if (!s) return;
    var first = s.at * s.size;                 // stay near the rows on show
    kept[s.sizes[0]] = +e.target.value;
    try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (err) { /* private mode */ }
    s.at = Math.floor(first / +e.target.value);
    turn(nav.dataset.key, "size");
  });

  window.DIPGOD_PAGER = { cut: cut, bar: bar, put: put, ROWS: ROWS, CARDS: CARDS };
})();
