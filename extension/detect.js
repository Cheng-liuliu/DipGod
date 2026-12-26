/* Finds stock tickers in text. No page access and no network, so it is tested
   on its own: node extension/test/detect.test.js

   names   {ticker: company name} of every stock DipGod follows
   find()  [{t, start, end}] for one piece of text */
(function (root) {
  "use strict";

  /* Listed tickers that are far more often a word or an abbreviation. They need
     a $, an exchange or their company name in front to count. One and two letter
     tickers always do. */
  const WORDS = new Set((
    // English
    "ACT AIR ALL ALLY ALTO ANY APP ARE BALL BAND BILL BOOT BOX BROS BULL CAKE CALM CAR CARE CARS CART CASH CENT " +
    "CLOV COLD COKE COMP CON COST CUBE CURB DASH DAVE DAN DAY DOC DOCS DOLE DOW EAT ECHO EDIT EVER FAST FIG FIGS FIVE FIX FLEX FLOC " +
    "FLOW FLY FOR FORM FOUR FOX FROG FUN GAIN GAP GEN GOLD GOLF GRAB HAS HEI HELP HIPO HOG HON HOPE HUT ICE IRON " +
    "JOE JOUT KEY KEYS KIDS LAC LAD LAND LEVI LINE LION LOVE LOW LUCK MAIN MAN MAR MAT MAX MET MOD NANO NEXT NICE NOV " +
    "NOW ONE ONTO OPEN OUST OUT PATH PAY PAYS PEN PLAY PLOW PLUS POET PONY POOL POST PUMP PURR QUAL QUIT RACE RARE REAL " +
    "RIOT ROAD ROCK ROOT RUN RUM SAFE SAIL SAM SAN SHOO SHOP SITE SKY SNAP SON SPOT STEM STEP SUI SUN TALK TAN TAP TARS TASK TEAM " +
    "TEN TILE TIP TOP TOWN TREE TRIP TRUE TWO UNIT VERA VIA WASH WAT WAY WELL WEST WING WOLF WOOF WOR YALA YOU ZIP DEC JAN SEP " +
    // finance, technology, places, measures
    "ADC AIG AIN AIP AME AMP API APR ASIC ATR ATS AUB BST CAC CBC CBOE CBT CCC CCI CDP CGC CIB CIX CME CMS CON COO COP CPA CPAC CPB CRC CRM " +
    "CSR CTO CTS CVE DAC DAO DAR DBA DBD DCF DEA DEI DLC DNA DOS DOV DSP DTE EDU EMA EMB EME EPC EPD ERO ESS EST EVO EXE FBI FCF FDS " +
    "FET FIS FMS FOR FTI GAM GAP GDS GEO GIB GIC GIL GIS GMT HAL HAS HCI HOS HOV HRB HST IAG IBEX IDA ING INN INR ION IPAR IRS ITB ITT " +
    "KRW LEA LIF LNG LTC LTH MAC MAS MBC MCP MCS MSA MSCI MSM MTD MTG NBN NBR NCAA NEO NET NIC NOC NPC NRC NSC NYT OBE OII OPT ORI OSS " +
    "PAC PAG PAM PAR PAX PBF PBT PCG PDS PEG PGR PHD PLC PMT PPC PPI PRI PSA PSO PST PTC RAL RES REX RIG RNA ROI ROK ROL RPC RPM RSI RTO " +
    "SEB SEI SEM SHO SIM SLA SLM SLS SMA SMS SMP SPB SPH SRE SSD SSL STC STD TAC TAL TBN TDS TEL TEX TIC TLS TNT TPC TPG TPL " +
    "TTC UCB UFC UHS UMC UNF USB UTI UTL VAC VAN VET VOR VPU VSAT WAY WEN WGS WOR WTI WWW XXI XXX YOU YUM"
  ).split(" "));

  const EXCHANGE = "NASDAQ(?:GS|GM|CM)?|NYSE(?:\\s?(?:American|Arca|MKT))?|AMEX|NYSEARCA|NYSEAMERICAN|BATS|CBOE";
  const SYMBOL = "([A-Za-z]{1,5}(?:[.\\-/][A-Za-z])?)";
  const END = "(?![\\w@&]|[.\\-/][A-Z0-9])";
  const CASH = new RegExp("(^|[^\\w$])\\$" + SYMBOL + END, "g");
  const LISTED = new RegExp("\\b(?:" + EXCHANGE + ")\\s?:\\s?\\$?" + SYMBOL + END, "gi");
  const PAREN = new RegExp("[(（]" + SYMBOL + "[)）]", "g");
  const BARE = /(^|[^\w$@.&\-'’])([A-Z]{3,5}(?:[.\-/][A-Z])?)(?![\w@&]|[.\-][A-Za-z0-9])/g;

  /* BRK.B and BRK/B are BRK-B here; null when DipGod does not follow it */
  function resolve(raw, names) {
    const t = raw.toUpperCase().replace(/[./]/, "-");
    return Object.prototype.hasOwnProperty.call(names, t) ? t : null;
  }

  /* "Visa (V)": the company's name stands right before the bracket */
  function named(text, name) {
    const first = (/[a-z0-9&]+/i.exec(name.replace(/^the /i, "")) || [""])[0].toLowerCase();
    return first.length > 1 && text.toLowerCase().split(/[^a-z0-9&]+/).includes(first);
  }

  /* in a shouted sentence capitals say nothing */
  function shouted(text, names) {
    const words = (text.match(/[A-Za-z]{2,}(?:[.\-/][A-Z]\b)?/g) || []).filter((w) => !resolve(w, names) || WORDS.has(w));
    const caps = words.filter((w) => w === w.toUpperCase()).length;
    return caps >= 3 && caps > words.length / 2;
  }

  function find(text, names) {
    const hits = [];
    const add = (raw, start, len) => {
      const t = resolve(raw, names), end = start + len;
      if (t && !hits.some((h) => start < h.end && end > h.start)) hits.push({ t: t, start: start, end: end });
    };
    let m;
    if (text.includes("$")) {
      CASH.lastIndex = 0;
      while ((m = CASH.exec(text))) add(m[2], m.index + m[1].length, m[2].length + 1);
    }
    if (text.includes(":")) {
      LISTED.lastIndex = 0;
      while ((m = LISTED.exec(text))) {
        // lower case after "NYSE:" is a sentence, not a ticker
        if (m[1] === m[1].toUpperCase()) add(m[1], m.index + m[0].length - m[1].length, m[1].length);
      }
    }
    if (/[(（]/.test(text)) {
      PAREN.lastIndex = 0;
      while ((m = PAREN.exec(text))) {
        const t = m[1] === m[1].toUpperCase() && resolve(m[1], names);
        if (t && named(text.slice(Math.max(0, m.index - 60), m.index), names[t])) add(m[1], m.index + 1, m[1].length);
      }
    }
    BARE.lastIndex = 0;
    let loud = null;
    while ((m = BARE.exec(text))) {
      if (WORDS.has(m[2]) || !resolve(m[2], names)) continue;
      if (loud === null) loud = shouted(text, names);
      if (loud) break;
      add(m[2], m.index + m[1].length, m[2].length);
    }
    return hits.sort((a, b) => a.start - b.start);
  }

  /* the stock a link or the page itself is about */
  const PATHS = [
    [/(^|\.)finance\.yahoo\.com$/, /^\/quote\/([^/]+)/],
    [/(^|\.)stocktwits\.com$/, /^\/symbol\/([^/]+)/],
    [/(^|\.)seekingalpha\.com$/, /^\/symbol\/([^/]+)/],
    [/(^|\.)tradingview\.com$/, /^\/symbols\/(?:NASDAQ|NYSE|AMEX)-([^/]+)/],
    [/(^|\.)finviz\.com$/, /^\/quote(?:\.ashx)?$/, "t"],
    [/(^|\.)fidelity\.com$/, /\/quote\//, "symbol"],
    [/(^|\.)stockanalysis\.com$/, /^\/(?:stocks|etf)\/([^/]+)/],
    [/(^|\.)nasdaq\.com$/, /^\/market-activity\/(?:stocks|etf)\/([^/]+)/],
    [/(^|\.)barchart\.com$/, /^\/(?:stocks|etfs-funds)\/quotes\/([^/]+)/],
    [/(^|\.)morningstar\.com$/, /^\/stocks\/(?:xnas|xnys)\/([^/]+)/],
    [/(^|\.)tipranks\.com$/, /^\/(?:stocks|etf)\/([^/]+)/],
    [/(^|\.)benzinga\.com$/, /^\/quote\/([^/]+)/],
    [/(^|\.)zacks\.com$/, /^\/stock\/quote\/([^/]+)/],
    [/(^|\.)marketbeat\.com$/, /^\/stocks\/(?:NASDAQ|NYSE|NYSEARCA)\/([^/]+)/i],
    [/(^|\.)fool\.com$/, /^\/quote\/(?:nasdaq|nyse|nysemkt)\/([^/]+)/],
    [/(^|\.)bloomberg\.com$/, /^\/quote\/([^/:]+):US/],
    [/(^|\.)wsj\.com$/, /^\/market-data\/quotes\/(?:etf\/)?([^/]+)/],
    [/(^|\.)barrons\.com$/, /^\/market-data\/(?:stocks|funds)\/([^/]+)/],
    [/(^|\.)webull\.com$/, /^\/quote\/(?:nasdaq|nyse|nysearca|amex)-([^/]+)/],
    [/(^|\.)(?:moomoo|futunn)\.com$/, /^\/(?:[a-z-]+\/)?stock\/([A-Za-z.]+)-US/],
    [/(^|\.)public\.com$/, /^\/stocks\/([^/]+)/],
    [/(^|\.)google\.com$/, /^\/finance\/(?:beta\/)?quote\/([^/:]+):(?:NASDAQ|NYSE|NYSEARCA|NYSEAMERICAN)/],
    [/(^|\.)marketwatch\.com$/, /^\/investing\/(?:stock|fund)\/([^/]+)/],
    [/(^|\.)cnbc\.com$/, /^\/quotes\/([^/]+)/],
    [/(^|\.)robinhood\.com$/, /^\/(?:us\/en\/)?stocks\/([^/]+)/]
  ];
  function fromUrl(href, names) {
    let u;
    try { u = new URL(href); } catch (e) { return null; }
    for (const [host, path, param] of PATHS) {
      const m = host.test(u.hostname) && path.exec(u.pathname), raw = m && (param ? u.searchParams.get(param) : m[1]);
      if (raw && /^[A-Za-z]{1,5}([.\-][A-Za-z])?$/.test(raw)) return resolve(raw, names);
    }
    return null;
  }

  const api = { find: find, named: named, fromUrl: fromUrl, resolve: resolve };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.DipGodDetect = api;
})(globalThis);
