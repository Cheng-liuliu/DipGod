/* My stocks: watchlist, hand-entered holdings, sign-in, email alerts and read-only broker holdings.
   The watchlist and holdings work without an account (they stay in this browser); signing in
   syncs them through api/. Loaded before app.js, which hands over its table
   helpers as window.DIPGOD_APP. */
(function () {
  var KEY = "dipgod.watch", HKEY = "dipgod.hold";
  var MAX = 200;
  var OK = /^[A-Z0-9][A-Z0-9.\-]{0,11}$/;
  var h = location.hostname;
  var API = h === "localhost" || h === "127.0.0.1" ? "http://" + h + ":8787" : h === "dipgod.com" ? "https://api.dipgod.com" : null;

  var store = load();             // { list: [ticker], owner: user id whose list this copies, or null }
  var own = loadOwn();           // [{ t, units, cost, d }]; d marks what the account does not have yet
  var editing = null;            // ticker in the holdings form, or null when adding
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
      features = r.features;
      user = r.user;
      if (!user) { if (store.owner) signedOut(); return paint(); }
      mergeOwn();
      if (store.owner === user.id) { store.list = user.watchlist; save(); return paint(); }
      var mine = store.owner ? [] : store.list.filter(function (x) { return user.watchlist.indexOf(x) < 0; });
      store = { list: mine.concat(user.watchlist).slice(0, MAX), owner: user.id };
      save();
      paint();
      if (mine.length) api("POST", "/watchlist", { add: mine }).then(function (x) { store.list = x.watchlist; save(); paint(); }).catch(fail);
    }).catch(function () { features = null; paint(); });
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
      list.map(function (r) {
        var s = r.s, sig = s ? a.passed(s) : [];
        return "<tr" + (s ? ' tabindex="0" data-t="' + esc(s.t) + '"' : "") + "><td>" + (s ? a.stockCell(s) : '<b class="scr-tick">' + esc(r.p.t) + "</b>") + "</td><td>" +
          (s ? sig.map(function (k) { return a.sigBadge(k.kind); }).join(" ") || dash : '<span class="muted">' + esc(t("mine.h.nodata")) + "</span>") + "</td><td>" + (r.val == null ? "—" : a.nf(r.val, 2)) +
          '</td><td class="' + a.clsOf(r.gain) + '">' + a.pctS(r.gain, 1) + '</td><td class="c-m">' + +r.p.units.toFixed(6) + '</td><td class="c-m">' + (s ? a.nf(s.px, 2) : "—") +
          '</td><td class="c-m">' + (r.p.cost == null ? "—" : a.nf(r.p.cost, 2)) + '</td><td><button type="button" class="star" data-do="hedit" data-id="' + esc(r.p.t) + '" aria-label="' + esc(t("mine.h.edit") + " " + r.p.t) + '" title="' + esc(t("mine.h.edit")) + '"><svg class="i"><use href="#i-pencil"></use></svg></button></td></tr>';
      }).join("") + "</tbody>" + (own.length > 1 && sum ? "<tfoot><tr><td>" + esc(t("mine.h.total")) + "</td><td></td><td>" + a.nf(sum, 2) + '</td><td class="' + a.clsOf(gain) + '">' + a.pctS(gain, 1) +
      '</td><td class="c-m"></td><td class="c-m"></td><td class="c-m"></td><td></td></tr></tfoot>' : "") + "</table>";
  }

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
    $("mine-own-table").innerHTML = ownTable(rows);
    $("mine-own-where").textContent = t(synced() ? "mine.h.synced" : "mine.h.local");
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
      api("POST", "/auth/logout", {}).then(function () { user = null; holdings = null; store = { list: [], owner: null }; save(); own = own.filter(function (p) { return p.d; }); saveOwn(); fillForm(null); paint(); }).catch(fail);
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
    if (!A()) return;
    paint();
    var l = document.documentElement.lang;
    if (user && user.alerts && sentLang !== l) { sentLang = l; api("PUT", "/settings", { lang: l }).catch(function () { /* next change retries */ }); }
  });
  window.addEventListener("storage", function (e) { if (e.key === KEY) { store = load(); paint(); } if (e.key === HKEY) { own = loadOwn(); paint(); } });

  window.DIPGOD_ACCOUNT = { star: starHTML, render: render, boot: boot };
})();
