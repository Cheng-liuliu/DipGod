/* My stocks (watchlist, hand-entered and read-only broker holdings) and the account page (sign-in, email alerts).
   The watchlist and holdings work without an account (they stay in this browser); signing in
   syncs them through api/. Loaded before app.js, which hands over its table
   helpers as window.DIPGOD_APP. */
(function () {
  var KEY = "dipgod.watch", HKEY = "dipgod.hold";
  var MAX = 200;
  var OK = /^[A-Z0-9][A-Z0-9.\-]{0,11}$/;
  var h = location.hostname;
  var API = h === "localhost" || h === "127.0.0.1" ? "http://" + h + ":8787" : h === "dipgod.com" ? "https://api.dipgod.com" : null;

  /* visit statistics, sent by analytics.js: what was done and where, never which stock */
  function count(name, more) { (window.DIPGOD_EVENTS = window.DIPGOD_EVENTS || []).push([name, more || {}]); }

  var store = load();             // { list: [ticker], owner: user id whose list this copies, or null }
  var own = loadOwn();           // [{ t, units, cost, d }]; d marks what the account does not have yet
  var editing = null;            // ticker in the holdings form, or null when adding
  var user = null, features = null, waiting = !!API;      // waiting: the first answer about the account is still out
  var holdings = null, holdErr = null, holdBusy = false;
  var picking = null;            // whether My stocks offers popular stocks: decided on arrival, so they stay while picking
  var q = "", msg = null, askDelete = false, askCut = null;

  var A = function () { return window.DIPGOD_APP; };
  var t = function (k, v) { return A().t(k, v); };
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; });
  };

  /* Signing in leaves the site and returns to the account page. BACK keeps where the person was, and the
     stock whose alerts were asked for; it counts for the next page load only. */
  var BACK = "dipgod.back", back = takeBack();
  function takeBack() {
    try {
      var o = JSON.parse(sessionStorage.getItem(BACK));
      sessionStorage.removeItem(BACK);
      if (!o || location.hash !== "#/account") return null;
      if (o.to) history.replaceState(null, "", o.to);
      return o;
    } catch (e) { return null; }
  }
  function leave(x) {
    var here = location.hash || "#/";
    try { sessionStorage.setItem(BACK, JSON.stringify({ to: here === "#/account" ? null : here, t: x || null })); } catch (e) { /* private mode */ }
  }
  function returned() {
    var b = back;
    back = null;
    if (!b || !user) return;
    count(user.fresh ? "sign_up" : "login", { method: "Google" });
    if (!b.to && shown("account")) location.replace("#/mine");
    if (b.t && has(b.t)) alertsOn(b.t);
  }

  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY));
      if (o && Array.isArray(o.list)) return { list: o.list.filter(function (x) { return OK.test(x); }), owner: o.owner || null };
    } catch (e) { /* ignore */ }
    return { list: [], owner: null };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* ignore */ } }

  function api(method, path, body) {
    return fetch(API + path, {
      method: method, credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok) return j;
        if (r.status === 401) signedOut();
        throw new Error(j.error || "failed");
      });
    });
  }

  function loadOwn() {
    try {
      var o = JSON.parse(localStorage.getItem(HKEY));
      if (Array.isArray(o)) return o.filter(function (p) { return p && OK.test(p.t) && p.units > 0; });
    } catch (e) { /* ignore */ }
    return [];
  }
  function saveOwn() { try { localStorage.setItem(HKEY, JSON.stringify(own)); } catch (e) { /* ignore */ } }

  /* the list stays here when a session just runs out, and merges at the next sign-in */
  function signedOut() { user = null; holdings = null; store.owner = null; save(); }

  function boot() {
    if (!API) return;
    api("GET", "/me").then(function (r) {
      waiting = false;
      features = r.features;
      user = r.user;
      if (!user) { if (store.owner) signedOut(); return paint(); }
      syncLang();
      syncUp();
      mergeOwn();
      if (store.owner === user.id) { store.list = user.watchlist; save(); paint(); return returned(); }
      var mine = store.owner ? [] : store.list.filter(function (x) { return user.watchlist.indexOf(x) < 0; });
      store = { list: mine.concat(user.watchlist).slice(0, MAX), owner: user.id };
      save();
      paint();
      returned();
      if (mine.length) api("POST", "/watchlist", { add: mine }).then(function (x) { store.list = x.watchlist; save(); paint(); }).catch(fail);
    }).catch(function () { waiting = false; features = null; paint(); });
  }

  /* The language belongs to the account: the account's choice is applied here, and a choice made here
     goes to the account. NEW marks one that has not arrived there yet, so it is not undone. */
  var LANG = "dipgod.lang", NEW = "dipgod.lang.new";
  function item(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) { /* private mode */ }
    return null;
  }
  function sendLang(l) {
    api("PUT", "/settings", { lang: l }).then(function () { if (item(LANG) === l) item(NEW, null); }).catch(function () { /* the next visit sends it */ });
  }
  function syncLang() {
    var l = item(LANG);
    if (item(NEW) || !user.lang) { if (l) sendLang(l); } else if (user.lang !== A().lang()) A().setLang(user.lang);
  }
  function language(l) {
    item("dipgod.lang.tip", "off");
    if (!store.owner) return;
    item(NEW, "1");
    if (user) sendLang(l);
  }

  /* which colour means up goes the same way: the emails use it too */
  var UP = "dipgod.up", UPNEW = "dipgod.up.new";
  function sendUp(v) {
    api("PUT", "/settings", { up: v }).then(function () { if (item(UP) === v) item(UPNEW, null); }).catch(function () { /* the next visit sends it */ });
  }
  function syncUp() {
    var v = item(UP);
    if (item(UPNEW) || !user.up) { if (v) sendUp(v); } else if (user.up !== v) A().setUp(user.up);
  }
  function upColor(v) {
    if (!store.owner) return;
    item(UPNEW, "1");
    if (user) sendUp(v);
  }

  function fail(e) { msg = t(e && e.message === "broker_full" ? "mine.e.full" : e && e.message === "broker_busy" ? "mine.e.busy" : "mine.e.any"); paint(); }

  /* ------------------------------------------------- hand-entered holdings */
  var synced = function () { return !!(user && user.holdings); };
  var plain = function (p) { return { t: p.t, units: p.units, cost: p.cost }; };
  var without = function (list, x) { return list.filter(function (p) { return p.t !== x; }); };
  var ownOf = function (x) { return own.filter(function (p) { return p.t === x; })[0]; };

  /* what was typed in while signed out wins; everything else comes from the account */
  function mergeOwn() {
    if (!synced()) return;
    var fresh = own.filter(function (p) { return p.d; });
    own = fresh.concat(user.holdings.filter(function (p) { return !fresh.some(function (f) { return f.t === p.t; }); }));
    saveOwn();
    if (!fresh.length) return;
    api("POST", "/holdings", { set: fresh.map(plain) }).then(function (r) {
      var left = fresh.filter(function (f) { return !r.holdings.some(function (p) { return p.t === f.t; }); });
      own = left.concat(r.holdings);
      if (left.length) msg = t("mine.h.max", { n: MAX });
      saveOwn();
      paint();
    }).catch(fail);
  }
  function changeOwn(x, next) {
    var before = ownOf(x);
    own = next ? (before ? own.map(function (p) { return p.t === x ? next : p; }) : [next].concat(own)) : without(own, x);
    if (next && !synced()) next.d = 1;
    saveOwn();
    paint();
    if (!synced()) return;
    api("POST", "/holdings", next ? { set: [plain(next)] } : { remove: [x] }).catch(function (e) {
      if (user) own = before ? [before].concat(without(own, x)) : without(own, x);
      else if (next) next.d = 1;           // the session ran out: keep it for the next sign-in
      saveOwn();
      fail(e);
    });
  }
  function fillForm(p) {
    editing = p ? p.t : null;
    $("mine-ht").value = p ? p.t : "";
    $("mine-ht").readOnly = !!p;
    $("mine-hu").value = p ? p.units : "";
    $("mine-hc").value = p && p.cost != null ? p.cost : "";
    $("mine-hx").hidden = $("mine-hd").hidden = !p;
    $("mine-hl").innerHTML = "";
  }
  function submitOwn() {
    var rows = byTicker(), x = $("mine-ht").value.trim().toUpperCase(), c = $("mine-hc");
    if (!rows[x] && rows[x.replace(/\./g, "-")]) x = x.replace(/\./g, "-");     // BRK.B
    var units = parseFloat($("mine-hu").value), cost = c.value === "" ? null : parseFloat(c.value);
    msg = null;
    if (!OK.test(x) || !(units > 0 && units <= 1e12) || c.validity.badInput || (cost != null && !(cost > 0 && cost <= 1e12))) { msg = t("mine.h.bad"); return paint(); }
    if (!editing && ownOf(x)) { fillForm(ownOf(x)); msg = t("mine.h.dup", { t: x }); $("mine-hu").focus(); return paint(); }
    if (!editing && own.length >= MAX) { msg = t("mine.h.max", { n: MAX }); return paint(); }
    fillForm(null);
    changeOwn(x, { t: x, units: units, cost: cost });
    $("mine-ht").focus({ preventScroll: true });
  }
  function ownTable(rows) {
    var PG = window.DIPGOD_PAGER;
    var a = A(), sum = 0, base = 0, paid = 0;
    if (!own.length) return '<p class="note">' + esc(t("mine.h.empty")) + "</p>";
    var list = own.map(function (p) {
      var s = rows[p.t], val = s && s.px != null ? s.px * p.units : null;
      if (val != null) { sum += val; if (p.cost) { base += val; paid += p.cost * p.units; } }
      return { p: p, s: s, val: val, gain: val != null && p.cost ? (s.px / p.cost - 1) * 100 : null };
    }).sort(function (x, y) { return (y.val == null ? -1 : y.val) - (x.val == null ? -1 : x.val); });
    var gain = paid ? (base / paid - 1) * 100 : null;
    var dash = '<span class="muted">—</span>';
    return '<table class="scr scr-main"><thead><tr><th>' + t("scr.col.stock") + "</th><th>" + t("scr.col.signal") + "</th><th>" + esc(t("mine.b.value")) + "</th><th>" + esc(t("mine.b.gain")) +
      '</th><th class="c-m">' + esc(t("mine.b.units")) + '</th><th class="c-m">' + t("scr.col.price") + '</th><th class="c-m">' + esc(t("mine.b.cost")) + "</th><th></th></tr></thead><tbody>" +
      PG.cut("own", list, { sizes: PG.ROWS, paint: paint }).map(function (r) {
        var s = r.s, sig = s && a.last(s);
        return "<tr" + (s ? ' tabindex="0" data-t="' + esc(s.t) + '"' : "") + "><td>" + (s ? a.stockCell(s) : '<span class="scr-id">' + a.logo(r.p.t) + '<b class="scr-tick">' + esc(r.p.t) + "</b></span>") + "</td><td>" +
          (s ? (sig ? a.sigCell(sig) : dash) : '<span class="muted">' + esc(t("mine.h.nodata")) + "</span>") + "</td><td>" + (r.val == null ? "—" : a.nf(r.val, 2)) +
          '</td><td class="' + a.clsOf(r.gain) + '">' + a.pctS(r.gain, 1) + '</td><td class="c-m">' + window.DIPGOD_NUM(+r.p.units.toFixed(6)) + '</td><td class="c-m">' + (s ? a.nf(s.px, 2) : "—") +
          '</td><td class="c-m">' + (r.p.cost == null ? "—" : a.nf(r.p.cost, 2)) + '</td><td><button type="button" class="star" data-do="hedit" data-id="' + esc(r.p.t) + '" aria-label="' + esc(t("mine.h.edit") + " " + r.p.t) + '" title="' + esc(t("mine.h.edit")) + '"><svg class="i"><use href="#i-pencil"></use></svg></button></td></tr>';
      }).join("") + "</tbody>" + (own.length > 1 && sum ? "<tfoot><tr><td>" + esc(t("mine.h.total")) + "</td><td></td><td>" + a.nf(sum, 2) + '</td><td class="' + a.clsOf(gain) + '">' + a.pctS(gain, 1) +
      '</td><td class="c-m"></td><td class="c-m"></td><td class="c-m"></td><td></td></tr></tfoot>' : "") + "</table>" + PG.bar("own");
  }

  /* ---------------------------------------------------------------- stars */
  var has = function (x) { return store.list.indexOf(x) >= 0; };
  function starHTML(x) {
    var on = has(x), label = t(on ? "mine.unwatch" : "mine.watch", { t: x });
    return '<button type="button" class="star' + (on ? " on" : "") + '" data-star="' + esc(x) + '" aria-pressed="' + on +
      '" aria-label="' + esc(label) + '" title="' + esc(label) + '"><svg class="i"><use href="#i-star' + (on ? "" : "-off") + '"></use></svg></button>';
  }
  function paintStars() {
    document.querySelectorAll("[data-star]").forEach(function (b) {
      var x = b.dataset.star, on = has(x), label = t(on ? "mine.unwatch" : "mine.watch", { t: x });
      var ico = b.querySelector("use[href^='#i-star']");
      if (ico) ico.setAttribute("href", on ? "#i-star" : "#i-star-off");
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", label);
      b.title = label;
    });
  }
  function toggle(x) {
    if (!OK.test(x)) return;
    var on = has(x);
    if (!on && store.list.length >= MAX) { msg = t("mine.e.max", { n: MAX }); return paint(); }
    msg = null;
    if (!on) count("star_add", { member: user ? "yes" : "no" });
    store.list = on ? store.list.filter(function (y) { return y !== x; }) : [x].concat(store.list);
    save();
    paint();
    if (!user) return;
    api("POST", "/watchlist", on ? { remove: [x] } : { add: [x] }).catch(function (e) {
      if (user) {        // put this one change back; later clicks on other stocks stand
        store.list = store.list.filter(function (y) { return y !== x; });
        if (on) store.list.unshift(x);
        save();
      }
      fail(e);
    });
  }

  /* visitors see "Sign in" where members see "Account"; until the answer is in, the last visit decides */
  function paintGuest() {
    var guest = waiting ? !store.owner : !!(features && features.signin && !user), key = guest ? "mine.signin" : "nav.account";
    document.querySelectorAll('a[data-route="account"]').forEach(function (a) {
      var s = a.querySelector("span");
      s.dataset.i18n = key;
      s.textContent = t(key);
      if (a.title) a.title = s.textContent;
    });
    $("tbIn").hidden = !guest || shown("account");
  }

  /* ---------------------------------------------------------------- alerts for one stock */
  var ASKED = "dipgod.asked";
  var canAlert = function () { return !!(features && features.signin && features.alerts); };
  var alerted = function (x) { return !!(user && user.alerts && has(x)); };
  function paintAlert() {
    var box = $("sheetAlert"), star = document.querySelector("#sheetStar [data-star]"), x = star && star.dataset.star;
    var state = !x || !canAlert() ? "" : x + (alerted(x) ? "+" : "-") + document.documentElement.lang;
    if (box.dataset.state === state) return;          // leaves the focus on the button alone
    var held = box.contains(document.activeElement), on = state && alerted(x);
    box.dataset.state = state;
    box.classList.toggle("on", !!on);
    box.innerHTML = state ? '<button type="button" class="btn' + (on ? "" : " btn-primary") + '" data-do="alert" data-id="' + esc(x) + '" aria-pressed="' + !!on + '"><svg class="i"><use href="#i-' +
      (on ? "check" : "bell") + '"></use></svg>' + esc(t(on ? "mine.al.on" : "mine.al.get")) + "</button>" : "";
    if (held && box.firstChild) box.firstChild.focus({ preventScroll: true });
  }
  function alertsOn(x) {
    var done = function () { msg = t("mine.al.ok", { t: x }); paint(); };
    if (user.alerts) return done();
    api("PUT", "/settings", { alerts: true }).then(function (r) { user.alerts = r.alerts; done(); }).catch(fail);
  }
  function alertFor(x) {
    if (alerted(x)) return toggle(x);
    if (!has(x)) toggle(x);
    if (!has(x)) return;           // the list is full
    if (user) alertsOn(x); else ask(x, "alert_button");
  }
  var signIn = function (cls, place, x) {
    return '<a class="btn btn-primary' + cls + '" href="' + API + '/auth/google" data-do="google" data-place="' + place + '"' + (x ? ' data-id="' + esc(x) + '"' : "") + ">" + esc(t("mine.google")) + "</a>";
  };
  var legal = function () {
    return '<p class="note"><a href="privacy.html">' + esc(t("mine.privacy")) + '</a> · <a href="terms.html">' + esc(t("mine.terms")) + "</a></p>";
  };
  function ask(x, place) {
    count("signin_prompt", { place: place });
    var from = document.activeElement, box = document.createElement("dialog");
    item(ASKED, "1");
    box.className = "share ask";
    box.setAttribute("aria-labelledby", "askTitle");
    box.innerHTML = '<button type="button" class="icon-btn" data-x aria-label="' + esc(t("mine.al.close")) + '"><svg class="i"><use href="#i-x"></use></svg></button>' + A().logo(x) +
      '<h2 id="askTitle">' + esc(t("mine.al.ask", { t: x })) + "</h2>" + signIn(" btn-lg", place, x) + legal();
    document.body.appendChild(box);
    box.addEventListener("click", function (e) { if (e.target === box || e.target.closest("[data-x]")) box.close(); });
    box.addEventListener("keydown", function (e) { e.stopPropagation(); });          // Escape closes this window, not the panel under it
    box.addEventListener("close", function () { box.remove(); if (from && document.contains(from)) from.focus({ preventScroll: true }); });
    box.showModal();
    box.querySelector(".btn").focus();
  }

  /* ---------------------------------------------------------------- page */
  function shown(name) { var v = $("view-" + name); return v && !v.hidden; }
  function paint() {
    if (!A()) return;
    paintStars();
    paintAlert();
    paintGuest();
    if (shown("mine")) render();
    if (shown("account")) renderAccount();
    say();
  }

  /* errors and notices show on every page, above an open chart too, and leave by themselves */
  var saying = null, sayTimer = null;
  function say() {
    var el = $("mine-msg");
    if (msg === saying) return;
    saying = msg;
    el.textContent = msg || "";
    el.hidden = !msg;
    clearTimeout(sayTimer);
    if (msg) sayTimer = setTimeout(function () { msg = null; say(); }, 8000);
  }

  function byTicker() {
    var m = {};
    A().rows().forEach(function (r) { m[r.t] = r; });
    return m;
  }

  function watchTable(rows) {
    var a = A(), PG = window.DIPGOD_PAGER;
    if (!store.list.length) return '<p class="note">' + esc(t("mine.empty")) + "</p>";
    var list = store.list.map(function (x) { return { x: x, s: rows[x], sig: rows[x] ? a.last(rows[x]) : null }; });
    // latest signals first, then the order they were added
    list.sort(function (x, y) { return (y.sig ? y.sig.d : "").localeCompare(x.sig ? x.sig.d : ""); });
    return '<table class="scr scr-main"><thead><tr><th>' + t("scr.col.stock") + "</th><th>" + t("scr.col.signal") + "</th><th>" +
      t("scr.col.price") + "</th><th>" + t("scr.col.chg") + '</th><th class="c-m">1M</th><th class="c-m">1Y</th><th class="c-m"></th></tr></thead><tbody>' +
      PG.cut("watch", list, { sizes: PG.ROWS, paint: paint }).map(function (r) {
        var s = r.s;
        if (!s) return '<tr><td><span class="starred">' + starHTML(r.x) + '<b class="scr-tick">' + esc(r.x) + '</b></span></td><td colspan="6" class="muted">' + esc(t("mine.nodata")) + "</td></tr>";
        var pct = function (v, d, c) { return '<td class="' + (c || "") + " " + a.clsOf(v) + '">' + a.pctS(v, d) + "</td>"; };
        return '<tr tabindex="0" data-t="' + esc(s.t) + '"><td><span class="starred">' + starHTML(s.t) + a.stockCell(s) + "</span></td><td>" +
          a.sigCell(r.sig) + "</td><td>" + a.nf(s.px, 2) + "</td>" +
          pct(s.chg, 2) + pct(s.r1m, 1, "c-m") + pct(s.r12m, 0, "c-m") +
          '<td class="scr-spark c-m">' + a.spark(s) + "</td></tr>";
      }).join("") + "</tbody></table>" + PG.bar("watch");
  }

  var popular = function () {
    var rows = byTicker();
    return ["AAPL", "NVDA", "TSLA", "MSFT", "AMZN", "GOOGL", "META", "PLTR", "AMD", "NFLX", "SPY", "QQQ"].filter(function (x) { return rows[x]; });
  };
  var hitsHTML = function () {
    if (!q) return picking ? '<div class="mine-picks">' + popular().map(function (x) {
      return '<button type="button" class="btn" data-star="' + x + '">' + A().logo(x) + x + '<svg class="i"><use href="#i-star-off"></use></svg></button>';
    }).join("") + "</div>" : "";
    var hits = A().hits(q);
    return hits.map(function (s) {
      return '<button type="button" class="mine-hit" data-star="' + esc(s.t) + '">' + A().logo(s.t) + "<b>" + esc(s.t) + "</b><span>" + esc(s.n) + "</span></button>";
    }).join("") || '<p class="note">' + esc(t("empty.q", { q: q })) + "</p>";
  };

  function holdingsHTML(rows) {
    var a = A(), PG = window.DIPGOD_PAGER;
    if (!user) return '<p class="note">' + esc(t("mine.b.signin")) + "</p>";
    var connect = '<button type="button" class="btn btn-sm" data-do="connect"' + (holdBusy ? " disabled" : "") + ">" + esc(t("mine.b.connect")) + "</button>";
    var note = '<p class="note">' + esc(t("mine.b.note")) + "</p>";
    if (!holdings) return holdErr ? '<p class="note">' + esc(t("mine.e.any")) + '</p><button type="button" class="btn btn-sm" data-do="reload">' + esc(t("mine.retry")) + "</button>"
      : '<p class="note">' + esc(t("modal.loading")) + "</p>";
    if (!holdings.connections.length) return note + '<p>' + connect + "</p>";
    var signal = function (p) {
      // brokers write BRK.B, the signal data BRK-B; other currencies are other listings
      var s = p.cur === "USD" && ["stock", "etf", "adr", "preferred_stock", "cef"].indexOf(p.kind) >= 0 ? rows[p.t.replace(/[. ]/g, "-")] : null;
      return { s: s, sig: s ? a.last(s) : null };
    };
    var body = holdings.connections.map(function (c) {
      var accts = holdings.accounts.filter(function (x) { return x.connection === c.id; });
      return '<div class="mine-conn"><h3>' + esc(c.name) + '</h3><span class="mine-acts">' +
        (c.disabled ? '<button type="button" class="ghost-btn" data-do="reconnect" data-id="' + esc(c.id) + '">' + esc(t("mine.b.reconnect")) + "</button>" : "") +
        '<button type="button" class="ghost-btn" data-do="cut" data-id="' + esc(c.id) + '">' + esc(t(askCut === c.id ? "mine.b.cutSure" : "mine.b.cut")) + "</button></span></div>" +
        (c.disabled ? '<p class="note">' + esc(t("mine.b.broken")) + "</p>" : "") +
        accts.map(function (x, i) {
          var key = "broker-" + c.id + "-" + i;
          var head = '<p class="muted mine-acct">' + esc([x.name, x.number].filter(Boolean).join(" · ")) + "</p>";
          if (x.failed) return head + '<p class="note">' + esc(t("mine.b.failed")) + "</p>";
          if (!x.positions.length) return head + '<p class="note">' + esc(t("mine.b.none")) + "</p>";
          return head + '<div class="table-wrap"><table class="scr scr-main"><thead><tr><th>' + t("scr.col.stock") + "</th><th>" + t("scr.col.signal") + "</th><th>" + esc(t("mine.b.value")) +
            "</th><th>" + esc(t("mine.b.gain")) + '</th><th class="c-m">' + esc(t("mine.b.units")) + '</th><th class="c-m">' + esc(t("scr.col.price")) + '</th><th class="c-m">' + esc(t("mine.b.cost")) + "</th></tr></thead><tbody>" +
            PG.cut(key, x.positions, { sizes: PG.ROWS, paint: paint }).map(function (p) {
              var k = signal(p), val = p.units != null && p.px != null ? p.units * p.px : null;
              var gain = p.cost > 0 && p.px != null ? (p.px / p.cost - 1) * 100 * (p.units < 0 ? -1 : 1) : null;
              return "<tr" + (k.s ? ' tabindex="0" data-t="' + esc(k.s.t) + '"' : "") + '><td><span class="scr-id">' + a.logo(p.t) + '<b class="scr-tick">' + esc(p.t) + '</b><span class="scr-name">' + esc(p.n) + "</span></span></td><td>" +
                a.sigCell(k.sig) + "</td><td>" + (val == null ? "—" : a.nf(val, 2) + (p.cur && p.cur !== "USD" ? " " + esc(p.cur) : "")) +
                '</td><td class="' + a.clsOf(gain) + '">' + a.pctS(gain, 1) + '</td><td class="c-m">' + (p.units == null ? "—" : window.DIPGOD_NUM(+p.units.toFixed(4))) + '</td><td class="c-m">' + (p.px == null ? "—" : a.nf(p.px, 2)) + '</td><td class="c-m">' + (p.cost == null ? "—" : a.nf(p.cost, 2)) + "</td></tr>";
            }).join("") + "</tbody></table></div>" + PG.bar(key);
        }).join("");
    }).join("");
    return body + "<p>" + connect + "</p>" + note;
  }

  /* the account page: sign-in, alerts, and at the very end the way out */
  function renderAccount() {
    var on = !!(user && features);
    $("acc-google").hidden = features ? !features.signin : !waiting;
    $("acc-mail").hidden = !(on && features.alerts);
    $("acc-end").hidden = !on;
    if (!features) $("acc-in").innerHTML = '<p class="muted">' + esc(t("modal.loading")) + "</p>";
    else if (!user) $("acc-in").innerHTML = "<p>" + esc(t(features.alerts ? "mine.a.why" : "mine.a.sync")) + '</p><p>' + signIn("", "account") + "</p>" + legal();
    if (!on) return;
    $("acc-in").innerHTML = '<div class="acc-line"><b>' + esc(user.email) + '</b><button type="button" class="btn btn-sm" data-do="logout">' + esc(t("mine.a.out")) + "</button></div>";
    $("acc-alerts").innerHTML = '<label class="mine-check"><input type="checkbox" role="switch" id="mineAlerts"' + (user.alerts ? " checked" : "") + "> <span>" + esc(t("mine.a.alerts")) + "</span></label>";
    $("acc-del").innerHTML = '<button type="button" class="btn btn-sm acc-gone" data-do="delete">' + esc(t(askDelete ? "mine.a.delSure" : "mine.a.del")) + "</button>";
  }

  function render() {
    var rows = byTicker(), can = !!(features && features.signin);
    $("mine-count").textContent = store.list.length + " / " + MAX;
    if (picking === null && !waiting) picking = !store.list.length;
    $("mine-in").hidden = !can || !!user;
    $("mine-in").innerHTML = can && !user ? "<p>" + esc(t(features.alerts ? "mine.a.why" : "mine.a.sync")) + "</p>" + signIn("", "my_stocks") : "";
    var held = $("mine-hits").contains(document.activeElement) && document.activeElement.dataset.star;
    $("mine-hits").innerHTML = hitsHTML();
    paintStars();
    if (held && (held = $("mine-hits").querySelector('[data-star="' + held + '"]'))) held.focus({ preventScroll: true });
    $("mine-table").innerHTML = watchTable(rows);
    $("mine-own-table").innerHTML = ownTable(rows);
    $("mine-broker").hidden = !(can && features.broker);
    if (can && features.broker) {
      if (user && !holdings && !holdErr && !holdBusy) loadHoldings();
      $("mine-holdings").innerHTML = holdingsHTML(rows);
    }
  }

  function loadHoldings() {
    holdBusy = true;
    api("GET", "/portfolio").then(function (r) { holdings = r; }, function () { holdErr = true; })
      .then(function () { holdBusy = false; paint(); });
  }
  function connect(id) {
    holdBusy = true;
    paint();
    api("POST", "/portfolio/connect", id ? { reconnect: id } : {}).then(function (r) { location.href = r.url; })
      .catch(function (e) { holdBusy = false; fail(e); });
  }

  var acts = {
    google: function (x, el) { count("signin_click", { place: el.dataset.place }); leave(x); },
    alert: function (x) { count("alert_click", { member: user ? "yes" : "no" }); alertFor(x); },
    hedit: function (x) { fillForm(ownOf(x)); paint(); $("mine-form").scrollIntoView({ block: "center" }); $("mine-hu").focus({ preventScroll: true }); },
    hcancel: function () { fillForm(null); paint(); },
    hdel: function () { var x = editing; fillForm(null); changeOwn(x, null); },
    connect: function () { connect(); },
    reconnect: function (id) { connect(id); },
    reload: function () { holdErr = null; paint(); },
    cut: function (id) {
      if (askCut !== id) { askCut = id; return paint(); }
      askCut = null;
      api("POST", "/portfolio/disconnect", { id: id }).then(function () {
        // SnapTrade finishes the removal later, so hide it here rather than reload
        holdings.connections = holdings.connections.filter(function (c) { return c.id !== id; });
        paint();
      }).catch(fail);
    },
    logout: function () {
      api("POST", "/auth/logout", {}).then(function () { user = null; holdings = null; store = { list: [], owner: null }; save(); item(NEW, null); own = own.filter(function (p) { return p.d; }); saveOwn(); fillForm(null); paint(); }).catch(fail);
    },
    delete: function () {
      if (!askDelete) { askDelete = true; return paint(); }
      askDelete = false;
      api("DELETE", "/me").then(function () { user = null; holdings = null; store.owner = null; save(); own.forEach(function (p) { p.d = 1; }); saveOwn(); msg = t("mine.a.gone"); paint(); }).catch(fail);
    }
  };

  document.addEventListener("click", function (e) {
    var star = e.target.closest("[data-star]");
    if (star) {
      e.stopPropagation();           // the row behind it opens the chart
      e.preventDefault();
      if (star.classList.contains("mine-hit")) { q = ""; $("mine-q").value = ""; if (!has(star.dataset.star)) toggle(star.dataset.star); else paint(); $("mine-q").focus(); }
      else {
        var where = star.closest("#mine-table") ? "mine" : null;
        var x = star.dataset.star, page = star.closest("#view-mine");        // toggling redraws the page: look first
        toggle(x);
        if (has(x) && !user && canAlert() && !page && !item(ASKED)) ask(x, "star");
        if (where) $("mine-q").focus({ preventScroll: true });   // the pressed star is gone
      }
      return;
    }
    var act = e.target.closest("[data-do]");
    if (act) { msg = null; acts[act.dataset.do](act.dataset.id, act); return; }
    var row = e.target.closest("#view-mine tr[data-t]");
    if (row) A().open(row.dataset.t);
  }, true);
  document.addEventListener("keydown", function (e) {
    // Enter on a star must not also open its row
    if (e.key === "Enter" && e.target.closest && e.target.closest("[data-star]")) e.stopPropagation();
  }, true);
  document.addEventListener("input", function (e) {
    if (e.target.id === "mine-q") { q = e.target.value.trim(); $("mine-hits").innerHTML = hitsHTML(); paintStars(); }
    if (e.target.id === "mine-ht") {
      var x = e.target.value.trim();
      $("mine-hl").innerHTML = (x ? A().hits(x) : []).map(function (s) { return '<option value="' + esc(s.t) + '">' + esc(s.n) + "</option>"; }).join("");
    }
  });
  document.addEventListener("submit", function (e) {
    if (e.target.id === "mine-form") { e.preventDefault(); submitOwn(); }
  });
  document.addEventListener("change", function (e) {
    if (e.target.id !== "mineAlerts") return;
    var on = e.target.checked;
    msg = null;
    api("PUT", "/settings", { alerts: on, lang: document.documentElement.lang })
      .then(function (r) { user.alerts = r.alerts; paint(); }, fail);
  });
  document.addEventListener("dipgod:lang", function () {
    if (A()) paint();
  });
  window.addEventListener("pageshow", function (e) { if (e.persisted) takeBack(); });     // back from Google without signing in
  window.addEventListener("storage", function (e) { if (e.key === KEY) { store = load(); paint(); } if (e.key === HKEY) { own = loadOwn(); paint(); } });

  window.DIPGOD_ACCOUNT = { star: starHTML, show: function () { msg = null; picking = null; if (!shown("account")) askDelete = false; paint(); }, onSheet: paintAlert, boot: boot, language: language, upColor: upColor };
})();
