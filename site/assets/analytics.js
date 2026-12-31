/* Google Analytics and Microsoft Clarity. Both run only on the live site, so local previews are not counted.
   The workspace is one page with hash routes: each module counts as its own page, by module name only,
   never the stock or holding that is open. History-based page views are off in the GA4 stream settings. */
(function () {
  "use strict";
  if (location.hostname !== "dipgod.com") return;
  var ID = "G-P0ZBKBYGCQ", last = null, app = /^\/app(\.html)?$/.test(location.pathname);
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  function view() {
    var route = app ? (/^#\/([a-z]+)/.exec(location.hash) || [0, "overview"])[1] : "";
    if (route === last) return;
    var first = last === null;
    last = route;
    gtag("set", app
      ? { page_location: location.origin + "/app/" + route + (first ? location.search : ""), page_title: "Workspace: " + route }
      : { page_location: location.origin + location.pathname + location.search });
    gtag("event", "page_view");
  }

  /* Google's script starts itself at "js" and ignores options given to "config": they only count when set first */
  gtag("set", { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  gtag("js", new Date());
  gtag("config", ID, { send_page_view: false });
  view();
  if (app) window.addEventListener("hashchange", view);

  /* what account.js counts: stars, alert and sign-in clicks, finished sign-ins; no stock names */
  var send = function (e) { gtag("event", e[0], e[1]); };
  (window.DIPGOD_EVENTS || []).forEach(send);
  window.DIPGOD_EVENTS = { push: send };

  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
  document.head.appendChild(s);

  /* Clarity records clicks and scrolling. Never in the workspace: its masking hides text, but the logos, links and
     star buttons there would still name the stocks someone watches or holds, which the privacy policy rules out. */
  if (app) return;
  window.clarity = function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
  var c = document.createElement("script");
  c.async = true;
  c.src = "https://www.clarity.ms/tag/10116c65kgo";
  document.head.appendChild(c);
})();
