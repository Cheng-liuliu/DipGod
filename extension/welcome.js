/* The page that opens once after installing: how to pin and use the extension.
   The example post is live: content.js marks it like any other page. */
(function () {
  "use strict";
  const C = globalThis.DipGodCard, $ = (id) => document.getElementById(id);
  document.adoptedStyleSheets = [C.sheet(`:root { ${C.LIGHT} } @media (prefers-color-scheme: dark) { :root { ${C.DARK} } }` + C.CSS)];

  /* pinned or not, as it happens */
  async function pin() {
    const on = (await chrome.action.getUserSettings()).isOnToolbar;
    $("hint").hidden = on;
    $("pin").classList.toggle("done", on);
    const text = on ? "Pinned. You're all set." : "Not pinned yet", el = $("pin").lastElementChild;
    if (el.textContent !== text) el.textContent = text;
  }
  pin();
  setInterval(pin, 1000);

  /* clicked straight away: Chrome opens the panel only in direct answer to a click */
  let windowId = 0;
  chrome.windows.getCurrent().then((w) => { windowId = w.id; });
  $("open").onclick = () => chrome.sidePanel.open({ windowId: windowId });

  /* the examples are stocks people know; without a recent signal among them, any other */
  const KNOWN = ("NVDA TSLA AAPL AMZN META GOOGL MSFT AMD NFLX PLTR AVGO MU INTC COIN HOOD ADBE CRM ORCL UBER DIS NKE SBUX COST WMT TGT JPM BAC V MA PYPL " +
    "BA F GM T VZ KO PEP MCD LLY PFE UNH JNJ XOM CVX CAT DE HD LOW QCOM TXN SHOP ABNB SNOW CRWD PANW FTNT NOW IBM CSCO DELL SMCI ARM SOFI RIVN GME").split(" ");
  C.ask({ type: "list" }).then((d) => {
    const all = KNOWN.concat(Object.keys(d.names)).filter((t) => d.names[t]), hot = (side) => all.find((t) => d.signals[t] && d.signals[t].hot && d.signals[t].side === side);
    const buy = hot("buy"), sell = hot("sell"), none = all.find((t) => !(d.signals[t] && d.signals[t].hot));
    $("demo").textContent = [buy && `Is $${buy} a buy after this dip?`, sell && `$${sell} looks stretched to me.`, `Also watching $${none}.`].filter(Boolean).join(" ");
    $("side").append(...[buy, sell, none].filter((t) => t && d.signals[t]).map((t) => C.el("div", "", C.logo(t), C.el("b", "", t), C.signal(d.signals[t]))));
  }, () => { $("demo").textContent = "Is $NVDA a buy after this dip? Also watching $AAPL."; }).finally(() => {
    document.body.append(Object.assign(document.createElement("script"), { src: "content.js" }));
  });
})();
