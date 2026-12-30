/* The free tools (pipeline/build_tools.py): tabs, folded tables and the check of a single stock. */
(function () {
  var main = document.getElementById("main"), day = main.dataset.day, root = new URL("../", document.currentScript.src).href;
  function $(s, el) { return (el || main).querySelector(s); }
  function all(s, el) { return [].slice.call((el || main).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // ---- tabs: each group keeps its choice, then the page redraws
  var pick = {}, draw = function () {};
  all("[data-tabs]").forEach(function (box) {
    pick[box.dataset.tabs] = $(".active", box).dataset.v;
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      all("button", box).forEach(function (x) { x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", x === b); });
      pick[box.dataset.tabs] = b.dataset.v;
      draw();
    });
  });
  all(".tl-fold .tl-more").forEach(function (b) {
    b.addEventListener("click", function () { all("tr[hidden]", b.parentNode).forEach(function (r) { r.hidden = false; }); b.remove(); });
  });

  if ($(".tl-dip")) draw = function () {
    all("[data-pane]").forEach(function (p) { p.hidden = p.dataset.pane !== pick.ix + "-" + pick.fall; });
  };

  // ---- the list of oversold and overbought stocks
  var list = $(".tl-list");
  if (!list) return;
  var body = $("tbody", list), rows = all("tr", body), size = +list.dataset.show, open = false, btn = $(".tl-more", list);
  rows.forEach(function (r, i) { r.at = i; });
  function show() {
    var n = 0, sign = pick.side === "low" ? 1 : -1;
    rows.sort(function (a, b) { return pick.sort === "rsi" ? sign * (a.dataset.r - b.dataset.r) : a.at - b.at; }).forEach(function (r) {
      var ok = r.dataset.side === pick.side && (" " + r.dataset.g + " ").indexOf(" " + pick.group + " ") >= 0;
      if (ok) n++;
      r.hidden = !ok || (!open && n > size);
      body.appendChild(r);
    });
    $(".tl-none", list).hidden = n > 0;
    $(".ct-table", list).hidden = !n;
    btn.hidden = open || n <= size;
    btn.textContent = T("Show all {0}", n);
  }
  draw = function () { open = false; show(); };
  btn.addEventListener("click", function () { open = true; show(); });
  show();

  // ---- check one stock
  var res = $("#tlRes"), asked = 0, find = window.DIPGOD_FIND($(".tl-find"), day, go);
  $(".tl-quick").addEventListener("click", function (e) { if (e.target.dataset.t) go(e.target.dataset.t); });
  function say(html) { asked++; res.hidden = false; res.innerHTML = '<p class="tl-none">' + html + "</p>"; }
  function failed() { say(T("Could not load the prices. Please try again.")); }

  // Wilder's RSI over 14 days, as in pipeline/backtest_screener.py
  function rsi(c) {
    var n = 14, out = [], g = 0, l = 0, i, d;
    for (i = 1; i < c.length; i++) {
      d = c[i] - c[i - 1];
      if (i <= n) { g += Math.max(d, 0) / n; l += Math.max(-d, 0) / n; }
      else { g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n; }
      if (i >= n) out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
    }
    return out;
  }
  function pct(v) { return '<span class="' + (v > 0 ? "up" : v < 0 ? "down" : "") + '">' + (v > 0 ? "+" : v < 0 ? "−" : "") + window.DIPGOD_NUM(Math.abs(v).toFixed(1)) + "%</span>"; }

  function go(t) {
    var mine = ++asked;
    find.input.value = t;
    find.load(t).then(function (r) {
      if (mine !== asked) return;
      if (!r.n) return say(T("Nothing found for “{0}”.", esc(t)));
      result(t, r.n, r.px);
      history.replaceState(null, "", "?s=" + encodeURIComponent(t));
    }).catch(function () { if (mine === asked) failed(); });
  }

  function result(t, name, px) {
    var c = px.c, r = rsi(c), last = c.length - 1, v = r[last], start = new Date(px.b + "T12:00:00");
    if (v === undefined) return say(T("{0} has not traded long enough to have an RSI.", esc(t)));
    function date(i) { var d = new Date(start); d.setDate(d.getDate() + px.d[i]); return d; }
    function text(i) { return date(i).toLocaleDateString(document.documentElement.lang, { year: "numeric", month: "short", day: "numeric" }); }
    function price(i) { return window.DIPGOD_NUM(c[i].toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })); }
    // an RSI of 29.96 is oversold, so it must not read as 30.0
    var word = v < 30 ? "oversold" : v > 70 ? "overbought" : "", num = (v < 30 ? Math.min(v, 29.9) : v > 70 ? Math.max(v, 70.1) : v).toFixed(1);
    var side = v > 50 ? "high" : "low", hot = side === "high", turns = [];
    for (var i = 15; i <= last; i++) if (hot ? r[i] > 70 && r[i - 1] <= 70 : r[i] < 30 && r[i - 1] >= 30) turns.push(i);
    var from = Math.max(14, last - 251), xs = [], ys = [], path = "", k;
    for (k = from; k <= last; k++) { xs.push(px.d[k] - px.d[from]); ys.push(+r[k].toFixed(2)); }
    path = "M" + xs.map(function (x, j) { return (x / (xs[xs.length - 1] || 1) * 1000).toFixed(1) + "," + ((100 - ys[j]) * 3).toFixed(1); }).join("L");
    function band(cls, y, h) {
      return ['<rect class="z ' + cls + '" x="0" y="' + y + '" width="1000" height="' + h + '"/>',
        '<clipPath id="tl' + cls + '"><rect x="0" y="' + y + '" width="1000" height="' + h + '"/></clipPath><path class="ln ' + cls + '" clip-path="url(#tl' + cls + ')" d="' + path + '"/>'];
    }
    var a = band("hot", 0, 90), b = band("cold", 210, 90), labels = [30, 50, 70], f = date(from), iso = f.toISOString().slice(0, 10);
    var plot = '<figure class="ct-plot" data-from="' + iso + '" data-unit="" data-dec="1" data-lo="0" data-hi="100"><div class="ct-in"><svg viewBox="0 0 1000 300" preserveAspectRatio="none" role="img" aria-label="' + esc(T("{0} RSI, past year", t)) + '">' +
      labels.map(function (y) { return '<line x1="0" x2="1000" y1="' + (100 - y) * 3 + '" y2="' + (100 - y) * 3 + '"/>'; }).join("") + a[0] + b[0] + '<path class="ln" d="' + path + '"/>' + a[1] + b[1] +
      '</svg><div class="ct-y">' + labels.map(function (y) { return '<span style="top:' + (100 - y) + '%">' + y + "</span>"; }).join("") + '</div></div><script type="application/json">' + JSON.stringify([xs, ys]) + "<\/script></figure>";
    var past = turns.slice(-6).reverse().map(function (i) {
      function after(n) { return i + n <= last ? pct((c[i + n] / c[i] - 1) * 100) : "–"; }
      return '<tr><th scope="row">' + text(i) + '</th><td class="opt">' + price(i) + "</td><td>" + after(21) + "</td><td>" + after(63) + '</td><td class="opt-s">' + after(252) + "</td></tr>";
    }).join("");
    var ans = T(word ? "Yes, {0} is " + word : "{0} is not " + (hot ? "overbought" : "oversold"), t);
    res.hidden = false;
    res.innerHTML = '<div class="ct-win"><div class="ct-h"><strong>' + esc(name) + "</strong><span>" + text(last) + '</span></div><div class="tl-ans"><div><h2>' + esc(ans) + '</h2><p>' +
      price(last) + " " + (last ? pct((c[last] / c[last - 1] - 1) * 100) : "") + '</p></div><div class="tl-rsi ' + (v < 30 ? "cold" : v > 70 ? "hot" : "") + '"><b>' + window.DIPGOD_NUM(num) + "</b><small>RSI</small></div></div>" + plot +
      (past ? '<h3>' + T("After it last turned " + (hot ? "overbought" : "oversold")) + '</h3><div class="ct-table"><table><thead><tr><th scope="col">' + T("Date") + '</th><th scope="col" class="opt">' + T("Price") + '</th><th scope="col">' + T("1 month") + '</th><th scope="col">' + T("3 months") + '</th><th scope="col" class="opt-s">' + T("12 months") + '</th></tr></thead><tbody>' + past + "</tbody></table></div>" : "") +
      '<p class="tl-go"><a class="btn btn-primary btn-lg" href="' + root + 'app.html#/overview?s=' + encodeURIComponent(t) + '">' + T("See buy and sell signals for {0}", esc(t)) + "</a></p></div>";
    window.ctHover($(".ct-plot", res));
    var box = res.getBoundingClientRect();
    if (box.top < 60 || box.top > innerHeight * .6) res.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  var q = new URLSearchParams(location.search).get("s");
  if (q && /^[A-Za-z0-9.\-]{1,10}$/.test(q)) go(q.toUpperCase().replace(/\./g, "-"));
})();
