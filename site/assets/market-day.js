/* Where the US market stands against the day of our data. New data follows each close, so between two
   closes the page can say what it waits for. Days are "YYYY-MM-DD" in New York. */
(function (root) {
  "use strict";
  var iso = function (t) { return new Date(t).toISOString().slice(0, 10); }, DAY = 864e5;
  var utc = function (d) { return Date.parse(d + "T00:00:00Z"); }, weekday = function (d) { return new Date(utc(d)).getUTCDay(); };
  // the nth (or last, n = 0) weekday w of month m
  function nth(y, m, w, n) {
    if (!n) { var end = Date.UTC(y, m, 0); return iso(end - (new Date(end).getUTCDay() - w + 7) % 7 * DAY); }
    var first = Date.UTC(y, m - 1, 1);
    return iso(first + ((w - new Date(first).getUTCDay() + 7) % 7 + (n - 1) * 7) * DAY);
  }
  function goodFriday(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    var l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), s = h + l - 7 * m + 114;
    return iso(Date.UTC(y, Math.floor(s / 31) - 1, s % 31 + 1) - 2 * DAY);
  }
  /* NYSE holidays; one on a Sunday moves to Monday, on a Saturday to Friday, except New Year's Day */
  function holidays(y) {
    var fixed = ["-01-01", "-06-19", "-07-04", "-12-25"].map(function (x) {
      var d = y + x, w = weekday(d);
      return w === 0 ? iso(utc(d) + DAY) : w === 6 && x !== "-01-01" ? iso(utc(d) - DAY) : d;
    });
    return fixed.concat(nth(y, 1, 1, 3), nth(y, 2, 1, 3), goodFriday(y), nth(y, 5, 1, 0), nth(y, 9, 1, 1), nth(y, 11, 4, 4));
  }
  function open(d) { var w = weekday(d); return w > 0 && w < 6 && holidays(+d.slice(0, 4)).indexOf(d) < 0; }
  function next(d) { do d = iso(utc(d) + DAY); while (!open(d)); return d; }
  // 13:00 on the day after Thanksgiving, on Christmas Eve and on July 3
  function close(d) { return /-(12-24|07-03)$/.test(d) || d === iso(utc(nth(+d.slice(0, 4), 11, 4, 4)) + DAY) ? "13:00" : "16:00"; }

  /* "wait" from the morning of the next trading day, here or in New York, until its close; "soon" until
     its data is in; "" when the data is the newest there is */
  function state(day, now) {
    var ny = {}, two = function (n) { return (n < 10 ? "0" : "") + n; }, n = next(day), after = next(n);
    new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(now).forEach(function (p) { ny[p.type] = p.value; });
    var here = now.getFullYear() + "-" + two(now.getMonth() + 1) + "-" + two(now.getDate()), there = ny.year + "-" + ny.month + "-" + ny.day, at = there + " " + ny.hour + ":" + ny.minute;
    if (at >= after + " " + close(after)) return "";      // more than a day late: nothing true to promise
    return at >= n + " " + close(n) ? "soon" : (here > there ? here : there) >= n ? "wait" : "";
  }
  root.DIPGOD_MARKET_DAY = { state: state, open: open };
})(typeof window === "undefined" ? globalThis : window);
