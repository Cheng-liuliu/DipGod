/* Lists the stocks on the current page; a click opens the stock's card. */
(function () {
  "use strict";
  const C = globalThis.DipGodCard, main = document.getElementById("main"), back = document.getElementById("back");
  document.adoptedStyleSheets = [C.sheet(`:root { ${C.LIGHT} } @media (prefers-color-scheme: dark) { :root { ${C.DARK} } }` + C.CSS)];

  function message(text) {
    const a = C.el("a", "", "See all signals on DipGod");
    a.href = "https://dipgod.com/app.html#/screener";
    a.target = "_blank";
    main.replaceChildren(C.el("p", "msg", text, a));
  }

  /* the page's script is there already on the listed sites; elsewhere this
     click is what lets it run, on this page only */
  async function found() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const ask = () => chrome.tabs.sendMessage(tab.id, { type: "found" });
    let r = await ask().catch(() => null);
    if (!r || r.error) {
      const target = { tabId: tab.id };
      try {
        await chrome.scripting.insertCSS({ target: target, files: ["content.css"] });
        await chrome.scripting.executeScript({ target: target, files: ["detect.js", "card.js", "content.js"] });
      } catch (e) { return null; }           // browser pages, the Web Store, PDF files
      r = await ask();
    }
    if (r.error) throw new Error(r.error);
    return r.data;
  }

  async function show(t, name) {
    const list = [...main.childNodes], top = main.scrollTop;
    let open = true;
    back.hidden = false;
    back.onclick = () => { open = false; back.hidden = true; main.replaceChildren(...list); main.scrollTop = top; };
    main.replaceChildren(C.note(t, name, "Loading…"));
    let box;
    try { box = C.card(await C.ask({ type: "stock", t: t }), name); }
    catch (e) { box = C.note(t, name, "Could not load this stock. Please try again later."); }
    if (open) main.replaceChildren(box);
  }

  async function start() {
    const [on, d] = await Promise.all([found(), C.ask({ type: "list" })]);
    if (!on) return message("This page cannot be read.");
    const tickers = on.tickers;
    if (!tickers.length) return message("No stocks found on this page.");
    // the stock the page is about, then those with a signal in the past month, newest first
    const day = (t) => (d.signals[t] || { day: "" }).day;
    tickers.sort((a, b) => (b === on.page) - (a === on.page) || day(b).localeCompare(day(a)));
    main.replaceChildren(...tickers.map((t) => {
      const s = d.signals[t], row = C.el("button", "row", C.el("b", "", t), C.el("span", "name", d.names[t]),
        s ? C.el("div", "last", C.el("b", s.side, C.LABEL[s.side]), C.el("span", "", C.date(s.day))) : null);
      row.onclick = () => show(t, d.names[t]);
      return row;
    }));
  }
  start().catch(() => message("Could not reach DipGod. Please try again later."));
})();
