/* My stocks: watchlist, sign-in, email alerts and read-only broker holdings.
   The watchlist works without an account (it stays in this browser); signing in
   syncs it through api/. Loaded before app.js, which hands over its table
   helpers as window.DIPGOD_APP. */
(function () {
  var KEY = "dipgod.watch";
  var MAX = 200;
  var OK = /^[A-Z0-9][A-Z0-9.\-]{0,11}$/;
  var h = location.hostname;
  var API = h === "localhost" || h === "127.0.0.1" ? "http://" + h + ":8787" : h === "dipgod.com" ? "https://api.dipgod.com" : null;

  var store = load();             // { list: [ticker], owner: user id whose list this copies, or null }
  var user = null, features = null;
  var holdings = null, holdErr = null, holdBusy = false;
  var q = "", msg = null, askDelete = false, askCut = null, sentLang = null;

  var A = function () { return window.DIPGOD_APP; };
  var t = function (k, v) { return A().t(k, v); };
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; });
  };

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

  /* the list stays here when a session just runs out, and merges at the next sign-in */
  function signedOut() { user = null; holdings = null; store.owner = null; save(); }

  function boot() {
    if (!API) return;
    api("GET", "/me").then(function (r) {
      features = r.features;
      user = r.user;
      if (!user) { if (store.owner) signedOut(); return paint(); }
      if (store.owner === user.id) { store.list = user.watchlist; save(); return paint(); }
      var mine = store.owner ? [] : store.list.filter(function (x) { return user.watchlist.indexOf(x) < 0; });
      store = { list: mine.concat(user.watchlist).slice(0, MAX), owner: user.id };
      save();
      paint();
      if (mine.length) api("POST", "/watchlist", { add: mine }).then(function (x) { store.list = x.watchlist; save(); paint(); }).catch(fail);
    }).catch(function () { features = null; paint(); });
  }

  function fail(e) { msg = t(e && e.message === "broker_full" ? "mine.e.full" : e && e.message === "broker_busy" ? "mine.e.busy" : "mine.e.any"); paint(); }

  /* ---------------------------------------------------------------- stars */
  var has = function (x) { return store.list.indexOf(x) >= 0; };
  function starHTML(x) {
    var on = has(x), label = t(on ? "mine.unwatch" : "mine.watch", { t: x });
    return '<button type="button" class="star' + (on ? " on" : "") + '" data-star="' + esc(x) + '" aria-pressed="' + on +
      '" aria-label="' + esc(label) + '" title="' + esc(label) + '"><svg class="i"><use href="#i-star"></use></svg></button>';
  }
  function paintStars() {
    document.querySelectorAll("[data-star]").forEach(function (b) {
      var x = b.dataset.star, on = has(x), label = t(on ? "mine.unwatch" : "mine.watch", { t: x });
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

  /* ---------------------------------------------------------------- page */
  function shown() { var v = $("view-mine"); return v && !v.hidden; }
  function paint() {
    if (!A()) return;
    paintStars();
    paintButton();
    if (shown()) render();
  }

  function paintButton() {
    var b = $("acctBtn");
    if (!b) return;
    var can = !!(features && features.signin);
    b.hidden = !can;
    b.className = "btn btn-sm" + (user ? " btn-ghost acct-in" : "");
    b.textContent = user ? user.email.charAt(0).toUpperCase() : t("mine.signin");
    b.setAttribute("aria-label", user ? user.email : t("mine.signin"));
  }

  function byTicker() {
    var m = {};
    A().rows().forEach(function (r) { m[r.t] = r; });
    return m;
  }

  function watchTable(rows) {
    var a = A();
    if (!store.list.length) return '<p class="note">' + esc(t("mine.empty")) + "</p>";
    var list = store.list.map(function (x) { return { x: x, s: rows[x], sig: rows[x] ? a.passed(rows[x]) : [] }; });
    // new signals first, then the order they were added
    list = list.filter(function (r) { return r.sig.length; }).concat(list.filter(function (r) { return !r.sig.length; }));
    return '<table class="scr scr-main"><thead><tr><th>' + t("scr.col.stock") + "</th><th>" + t("scr.col.signal") + "</th><th>" +
      t("scr.col.price") + "</th><th>" + t("scr.col.chg") + '</th><th class="c-m">1M</th><th class="c-m">1Y</th><th class="c-m">RSI</th><th class="c-m">200D</th><th class="c-m"></th></tr></thead><tbody>' +
      list.map(function (r) {
        var s = r.s;
        if (!s) return '<tr><td><span class="starred">' + starHTML(r.x) + '<b class="scr-tick">' + esc(r.x) + '</b></span></td><td colspan="8" class="muted">' + esc(t("mine.nodata")) + "</td></tr>";
        var pct = function (v, d, c) { return '<td class="' + (c || "") + " " + a.clsOf(v) + '">' + a.pctS(v, d) + "</td>"; };
        return '<tr tabindex="0" data-t="' + esc(s.t) + '"><td><span class="starred">' + starHTML(s.t) + a.stockCell(s) + "</span></td><td>" +
          (r.sig.map(function (k) { return a.sigBadge(k.kind); }).join(" ") || '<span class="muted">—</span>') + "</td><td>" + a.nf(s.px, 2) + "</td>" +
          pct(s.chg, 2) + pct(s.r1m, 1, "c-m") + pct(s.r12m, 0, "c-m") + '<td class="c-m">' + a.nf(s.rsi, 0) + "</td>" + pct(s.d200, 0, "c-m") +
          '<td class="scr-spark c-m">' + a.spark(s) + "</td></tr>";
      }).join("") + "</tbody></table>";
  }

  var hitsHTML = function () {
    var hits = q ? A().hits(q) : [];
    return hits.map(function (s) {
      return '<button type="button" class="mine-hit" data-star="' + esc(s.t) + '"><b>' + esc(s.t) + "</b><span>" + esc(s.n) + "</span></button>";
    }).join("") || (q ? '<p class="note">' + esc(t("empty.q", { q: q })) + "</p>" : "");
  };

  function holdingsHTML(rows) {
    var a = A();
    if (!user) return '<p class="note">' + esc(t("mine.b.signin")) + "</p>";
    var connect = '<button type="button" class="btn btn-sm" data-do="connect"' + (holdBusy ? " disabled" : "") + ">" + esc(t("mine.b.connect")) + "</button>";
    var note = '<p class="note">' + esc(t("mine.b.note")) + "</p>";
    if (!holdings) return holdErr ? '<p class="note">' + esc(t("mine.e.any")) + '</p><button type="button" class="btn btn-sm" data-do="reload">' + esc(t("mine.retry")) + "</button>"
      : '<p class="note">' + esc(t("modal.loading")) + "</p>";
    if (!holdings.connections.length) return note + '<p>' + connect + "</p>";
    var signal = function (p) {
      // brokers write BRK.B, the signal data BRK-B; other currencies are other listings
      var s = p.cur === "USD" && ["stock", "etf", "adr", "preferred_stock", "cef"].indexOf(p.kind) >= 0 ? rows[p.t.replace(/[. ]/g, "-")] : null;
      return { s: s, sig: s ? a.passed(s) : [] };
    };
    var body = holdings.connections.map(function (c) {
      var accts = holdings.accounts.filter(function (x) { return x.connection === c.id; });
      return '<div class="mine-conn"><h3>' + esc(c.name) + '</h3><span class="mine-acts">' +
        (c.disabled ? '<button type="button" class="ghost-btn" data-do="reconnect" data-id="' + esc(c.id) + '">' + esc(t("mine.b.reconnect")) + "</button>" : "") +
        '<button type="button" class="ghost-btn" data-do="cut" data-id="' + esc(c.id) + '">' + esc(t(askCut === c.id ? "mine.b.cutSure" : "mine.b.cut")) + "</button></span></div>" +
        (c.disabled ? '<p class="note">' + esc(t("mine.b.broken")) + "</p>" : "") +
        accts.map(function (x) {
          var head = '<p class="muted mine-acct">' + esc([x.name, x.number].filter(Boolean).join(" · ")) + "</p>";
          if (x.failed) return head + '<p class="note">' + esc(t("mine.b.failed")) + "</p>";
          if (!x.positions.length) return head + '<p class="note">' + esc(t("mine.b.none")) + "</p>";
          return head + '<div class="table-wrap"><table class="scr scr-main"><thead><tr><th>' + t("scr.col.stock") + "</th><th>" + t("scr.col.signal") + "</th><th>" + esc(t("mine.b.value")) +
            "</th><th>" + esc(t("mine.b.gain")) + '</th><th class="c-m">' + esc(t("mine.b.units")) + '</th><th class="c-m">' + esc(t("scr.col.price")) + '</th><th class="c-m">' + esc(t("mine.b.cost")) + "</th></tr></thead><tbody>" +
            x.positions.map(function (p) {
              var k = signal(p), val = p.units != null && p.px != null ? p.units * p.px : null;
              var gain = p.cost > 0 && p.px != null ? (p.px / p.cost - 1) * 100 * (p.units < 0 ? -1 : 1) : null;
              return "<tr" + (k.s ? ' tabindex="0" data-t="' + esc(k.s.t) + '"' : "") + '><td><span class="scr-id"><b class="scr-tick">' + esc(p.t) + '</b><span class="scr-name">' + esc(p.n) + "</span></span></td><td>" +
                (k.sig.map(function (r) { return a.sigBadge(r.kind); }).join(" ") || '<span class="muted">—</span>') + "</td><td>" + (val == null ? "—" : a.nf(val, 2) + (p.cur && p.cur !== "USD" ? " " + esc(p.cur) : "")) +
                '</td><td class="' + a.clsOf(gain) + '">' + a.pctS(gain, 1) + '</td><td class="c-m">' + (p.units == null ? "—" : +p.units.toFixed(4)) + '</td><td class="c-m">' + (p.px == null ? "—" : a.nf(p.px, 2)) + '</td><td class="c-m">' + (p.cost == null ? "—" : a.nf(p.cost, 2)) + "</td></tr>";
            }).join("") + "</tbody></table></div>";
        }).join("");
    }).join("");
    return body + "<p>" + connect + "</p>" + note;
  }

  function accountHTML() {
    if (!user) return '<p class="note">' + esc(t(features.alerts ? "mine.a.why" : "mine.a.sync")) + '</p><p><a class="btn btn-primary" href="' + API + '/auth/google">' + esc(t("mine.google")) + "</a></p>" +
      '<p class="note"><a href="privacy.html">' + esc(t("mine.privacy")) + '</a> · <a href="terms.html">' + esc(t("mine.terms")) + "</a></p>";
    return "<p>" + esc(user.email) + "</p>" +
      (features.alerts ? '<label class="mine-check"><input type="checkbox" id="mineAlerts"' + (user.alerts ? " checked" : "") + "> <span>" + esc(t("mine.a.alerts")) + "</span></label>" : "") +
      '<p class="mine-acts"><button type="button" class="btn btn-sm" data-do="logout">' + esc(t("mine.a.out")) + '</button> <button type="button" class="ghost-btn" data-do="delete">' +
      esc(t(askDelete ? "mine.a.delSure" : "mine.a.del")) + "</button></p>" +
      '<p class="note"><a href="privacy.html">' + esc(t("mine.privacy")) + '</a> · <a href="terms.html">' + esc(t("mine.terms")) + "</a></p>";
  }

  function render() {
    var rows = byTicker(), can = !!(features && features.signin);
    $("mine-msg").textContent = msg || "";
    $("mine-msg").hidden = !msg;
    $("mine-count").textContent = store.list.length + " / " + MAX;
    $("mine-where").textContent = t(user ? "mine.synced" : "mine.local");
    $("mine-hits").innerHTML = hitsHTML();
    $("mine-table").innerHTML = watchTable(rows);
    $("mine-broker").hidden = !(can && features.broker);
    if (can && features.broker) {
      if (user && !holdings && !holdErr && !holdBusy) loadHoldings();
      $("mine-holdings").innerHTML = holdingsHTML(rows);
    }
    $("mine-account").hidden = !can;
    if (can) $("mine-acct").innerHTML = accountHTML();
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
      api("POST", "/auth/logout", {}).then(function () { user = null; holdings = null; store = { list: [], owner: null }; save(); paint(); }).catch(fail);
    },
    delete: function () {
      if (!askDelete) { askDelete = true; return paint(); }
      askDelete = false;
      api("DELETE", "/me").then(function () { user = null; holdings = null; store.owner = null; save(); msg = t("mine.a.gone"); paint(); }).catch(fail);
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
        toggle(star.dataset.star);
        if (where) $("mine-q").focus({ preventScroll: true });   // the pressed star is gone
      }
      return;
    }
    var act = e.target.closest("[data-do]");
    if (act) { msg = null; acts[act.dataset.do](act.dataset.id); return; }
    var row = e.target.closest("#view-mine tr[data-t]");
    if (row) A().open(row.dataset.t);
  }, true);
  document.addEventListener("keydown", function (e) {
    // Enter on a star must not also open its row
    if (e.key === "Enter" && e.target.closest && e.target.closest("[data-star]")) e.stopPropagation();
  }, true);
  document.addEventListener("input", function (e) {
    if (e.target.id === "mine-q") { q = e.target.value.trim(); $("mine-hits").innerHTML = hitsHTML(); }
  });
  document.addEventListener("change", function (e) {
    if (e.target.id !== "mineAlerts") return;
    var on = e.target.checked;
    msg = null;
    api("PUT", "/settings", { alerts: on, lang: document.documentElement.lang })
      .then(function (r) { user.alerts = r.alerts; paint(); }, fail);
  });
  document.addEventListener("dipgod:lang", function () {
    if (!A()) return;
    paint();
    var l = document.documentElement.lang;
    if (user && user.alerts && sentLang !== l) { sentLang = l; api("PUT", "/settings", { lang: l }).catch(function () { /* next change retries */ }); }
  });
  window.addEventListener("storage", function (e) { if (e.key === KEY) { store = load(); paint(); } });

  window.DIPGOD_ACCOUNT = { star: starHTML, render: render, boot: boot };
})();
