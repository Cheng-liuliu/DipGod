/* Feature pages and Learn articles: read a value off a chart by pointing at it. */
(function () {
  function hover(fig) {
    var d = JSON.parse(fig.querySelector("script").textContent), xs = d[0], ys = d[1], box = fig.querySelector(".ct-in");
    var o = fig.dataset, lo = +o.lo, hi = +o.hi, from = new Date(o.from + "T12:00:00"), end = xs[xs.length - 1];
    var tip = document.createElement("div");
    tip.className = "ct-tip";
    tip.innerHTML = "<i></i><u></u><span><b></b> <small></small></span>";
    tip.hidden = true;
    box.appendChild(tip);
    function show(e) {
      var r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * end, a = 0, b = xs.length - 1;
      while (b - a > 1) { var m = (a + b) >> 1; if (xs[m] < x) a = m; else b = m; }
      var k = x - xs[a] < xs[b] - x ? a : b, day = new Date(from);
      day.setDate(day.getDate() + xs[k]);
      tip.hidden = false;
      tip.style.left = xs[k] / end * 100 + "%";
      tip.classList.toggle("left", xs[k] / end > .6);
      tip.children[1].style.top = (hi - ys[k]) / (hi - lo) * 100 + "%";
      tip.querySelector("b").textContent = window.DIPGOD_NUM(ys[k].toLocaleString("en-US", { minimumFractionDigits: +o.dec, maximumFractionDigits: +o.dec })).replace("-", "−") + o.unit;
      tip.querySelector("small").textContent = day.toLocaleDateString(document.documentElement.lang, { year: "numeric", month: "short", day: "numeric" });
    }
    box.addEventListener("pointermove", show);
    box.addEventListener("pointerdown", show);
    box.addEventListener("pointerleave", function () { tip.hidden = true; });
  }
  document.querySelectorAll(".ct-plot").forEach(hover);
  window.ctHover = hover;
})();
