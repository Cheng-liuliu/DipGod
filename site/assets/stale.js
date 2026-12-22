/* Stale-data banner, shared by the landing page and the workspace.
 *
 * The daily pipeline once stopped for four weeks and nothing on the site said
 * so. This shows a banner when the newest market date is more than
 * STALE_WEEKDAYS weekdays old (weekends never count; holidays are not
 * modelled, so a long weekend can add one day of slack at most).
 * FRED can also stop answering while prices keep updating, so macro_as_of (the
 * typical date of its daily series) gets its own notice. Those normally lag up
 * to 3 weekdays, 4 around a holiday, hence the higher limit. Only one notice
 * shows at a time: if market data is old too, that is the one to read.
 * Reads window.SIGNALREGIME_STATS.as_of (site_stats.js), falling back to the
 * catalog's generated_at, so it works on any page that loads either.
 */
(function () {
  var STALE_WEEKDAYS = 3;
  var MACRO_WEEKDAYS = 4;

  var stats = window.SIGNALREGIME_STATS || {};
  var cat = window.SIGNALREGIME_CATALOG || {};
  var asOf = stats.as_of || (cat.generated_at ? String(cat.generated_at).slice(0, 10) : null);
  var macro = stats.macro_as_of;

  function isDay(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || ""); }

  function weekdaysBetween(fromIso, to) {
    var d = new Date(fromIso + "T00:00:00Z");
    var end = Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate());
    var n = 0;
    while (true) {
      d.setUTCDate(d.getUTCDate() + 1);
      if (d.getTime() > end) break;
      var w = d.getUTCDay();
      if (w !== 0 && w !== 6) n++;
    }
    return n;
  }

  var now = new Date();
  var kind = null, day = null, lag = 0;
  if (isDay(asOf) && (lag = weekdaysBetween(asOf, now)) > STALE_WEEKDAYS) {
    kind = "market"; day = asOf;
  } else if (isDay(macro) && (lag = weekdaysBetween(macro, now)) > MACRO_WEEKDAYS) {
    kind = "macro"; day = macro;
  }
  if (!kind) return;

  /* wording lives in i18n-ui.js; the page announces a language change */
  function text() {
    var key = "stale." + kind, I = window.I18N, lang = document.documentElement.lang || "en";
    if (!I) return "";
    var find = function (l) { return ((I.ui || {})[l] || {})[key] || ((I.extra || {})[l] || {})[key]; };
    return (find(lang) || find("en") || "").replace("{d}", day);
  }

  function render() {
    var msg = text(), bar = document.getElementById("staleBanner");
    if (!msg) return;
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "staleBanner";
      bar.className = "stale-banner";
      bar.setAttribute("role", "status");
      var host = document.querySelector(".shell-main") || document.body;
      host.insertBefore(bar, host.firstChild);
    }
    bar.textContent = msg;
  }
  document.addEventListener("signalregime:lang", render);
})();
