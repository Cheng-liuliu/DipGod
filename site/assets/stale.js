/* Stale-data banner, shared by the landing page and the workspace.
 *
 * The daily pipeline once stopped for four weeks and nothing on the site said
 * so. This shows a banner when the newest market date is more than
 * STALE_WEEKDAYS weekdays old (weekends never count; holidays are not
 * modelled, so a long weekend can add one day of slack at most).
 * Reads window.SIGNALYST_STATS.as_of (site_stats.js), falling back to the
 * catalog's generated_at, so it works on any page that loads either.
 */
(function () {
  var STALE_WEEKDAYS = 3;

  var stats = window.SIGNALYST_STATS || {};
  var cat = window.SIGNALYST_CATALOG || {};
  var asOf = stats.as_of || (cat.generated_at ? String(cat.generated_at).slice(0, 10) : null);
  if (!asOf || !/^\d{4}-\d{2}-\d{2}$/.test(asOf)) return;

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

  var lag = weekdaysBetween(asOf, new Date());
  if (lag <= STALE_WEEKDAYS) return;

  var lang = "en";
  try { lang = localStorage.getItem("signalyst.lang") || "en"; } catch (e) {}
  var MSG = {
    "en": "Data is out of date: the latest market data is from {d} ({n} trading days ago). The daily update has not run since.",
    "zh-CN": "数据已过期：最新行情截止 {d}（已落后 {n} 个交易日），每日更新此后未成功运行。",
    "zh-TW": "資料已過期：最新行情截至 {d}（已落後 {n} 個交易日），每日更新此後未成功執行。"
  };
  var text = (MSG[lang] || MSG.en).replace("{d}", asOf).replace("{n}", lag);

  function mount() {
    if (document.getElementById("staleBanner")) return;
    var bar = document.createElement("div");
    bar.id = "staleBanner";
    bar.className = "stale-banner";
    bar.setAttribute("role", "status");
    bar.textContent = text;
    document.body.insertBefore(bar, document.body.firstChild);
  }
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();
