/* Signalyst dashboard — vanilla JS, no dependencies */
(function () {
  "use strict";

  const CAT = window.SIGNALYST_CATALOG;
  const I18N = window.I18N || { locales: [{ code: "en", label: "English", dir: "ltr" }], ui: { en: {} }, cats: {} };
  const NAMES = window.I18N_NAMES || {};
  const TEXT = window.I18N_TEXT || {};
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };

  if (!CAT) {
    document.body.innerHTML =
      '<div style="padding:60px;font-family:sans-serif">数据文件缺失：请先运行 <code>python3 pipeline/build.py</code>。</div>';
    return;
  }

  const IND = CAT.indicators;
  const BY_ID = Object.fromEntries(IND.map((i) => [i.id, i]));
  const LOCALES = I18N.locales;
  const STORE = "signalyst.lang";

  /* ---------------------------------------------------------------- i18n */
  let loc = detectLocale();

  function detectLocale() {
    try {
      const saved = localStorage.getItem(STORE);
      if (saved && LOCALES.some((l) => l.code === saved)) return saved;
    } catch (e) { /* private mode */ }
    // English is the product default; the browser locale is not used so that
    // every visitor sees the same first-run experience.
    return "en";
  }

  function t(key, vars) {
    const pack = I18N.ui[loc] || I18N.ui.en || {};
    const extra = I18N.extra || {};
    let s = pack[key];
    if (s == null && extra[loc]) s = extra[loc][key];
    if (s == null && loc === "zh-TW" && extra["zh-CN"] && extra["zh-CN"][key]) {
      s = toTW(extra["zh-CN"][key]);
    }
    if (s == null) s = (I18N.ui.en || {})[key];
    if (s == null && extra.en) s = extra.en[key];
    if (s == null) return key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        s = s.replace(new RegExp("\\{" + k + "\\}", "g"), vars[k]);
      });
    }
    return s;
  }

  function catMeta(id) {
    const c = (I18N.cats[loc] || I18N.cats.en || {})[id] || (I18N.cats.en || {})[id] || ["", ""];
    return { name: c[0], desc: c[1] };
  }

  function indName(ind) {
    if (loc === "zh-CN") return ind.name;
    return (NAMES[loc] && NAMES[loc][ind.id]) || (NAMES.en && NAMES.en[ind.id]) || ind.name;
  }

  // conservative simplified → traditional map (unambiguous characters only)
  const TW = ("与與为為这這个個数數据據时時間間发發关關键鍵经經济濟长長债債险險风風币幣货貨场場宽寬标標" +
    "势勢动動观觀测測预預变變图圖线線红紅绿綠涨漲买買卖賣资資产產负負汇匯银銀联聯储儲备備准準机機构構" +
    "权權报報财財务務营營业業员員贸貿进進顺順胀脹缩縮温溫贷貸评評级級优優违違约約监監紧緊松鬆净淨压壓" +
    "撑撐溃潰复復苏蘇条條扩擴张張转轉点點离離价價仓倉减減结結额額头頭极極历歷样樣订訂滞滯领領频頻统統" +
    "计計显顯页頁网網语語选選择擇缓緩对對来來说說读讀详詳闭閉开開暂暫无無错錯误誤请請试試设設组組综綜" +
    "盘盤绪緒贪貪挂掛亏虧实實际際职職劳勞国國内內总總销銷费費购購账賬户戶应應广廣义義黄黃铜銅参參于於" +
    "从從众眾会會传傳体體侧側倾傾偿償兴興养養军軍农農决決况況几幾划劃则則刚剛创創别別剧劇办辦医醫华華" +
    "协協单單卫衛厂廠县縣双雙号號响響启啟问問声聲处處够夠夺奪奋奮妇婦妈媽娱娛孙孫学學宁寧宝寶审審宾賓" +
    "宪憲岁歲岛島峡峽师師帅帥帐帳带帶帮幫库庫庙廟庆慶异異弃棄弥彌弯彎弹彈强強归歸当當录錄征徵径徑忆憶" +
    "态態怀懷怜憐恋戀恶惡恼惱悬懸惊驚惧懼惨慘惩懲愤憤愿願杀殺毕畢气氣汉漢汤湯沟溝没沒浅淺浆漿浑渾浓濃" +
    "湿濕满滿灭滅灯燈灵靈灾災炉爐炼煉烂爛烟煙热熱爱愛爷爺牵牽状狀犹猶独獨狱獄猎獵猪豬猫貓献獻环環现現" +
    "疗療皱皺盐鹽码碼础礎硕碩确確礼禮积積称稱稳穩穷窮竞競笔筆筑築简簡类類织織终終绕繞绘繪给給络絡绝絕" +
    "继繼绩績续續维維缀綴罗羅罚罰聪聰肤膚肾腎胁脅胆膽胜勝脉脈脑腦脚腳脸臉艺藝节節苹蘋范範荣榮药藥获獲" +
    "蓝藍虑慮虚虛虫蟲虽雖见見规規视視览覽觉覺誉譽讨討让讓训訓议議讯訊记記讲講论論访訪证證识識诉訴词詞" +
    "译譯诗詩诚誠话話诸諸课課谁誰调調谈談谢謝谱譜贝貝贡貢质質贩販贫貧贯貫贱賤贴貼贵貴贺賀贼賊赋賦赌賭" +
    "赏賞赔賠赖賴赚賺赛賽赞讚赠贈赢贏践踐车車轨軌轮輪软軟轰轰轴軸轻輕载載较較辅輔辆輛输輸辞辭边邊达達" +
    "迁遷过過迈邁运運还還远遠适適递遞逻邏遗遺遥遙邮郵邻鄰酱醬释釋钉釘针針钟鐘钢鋼钥鑰钱錢铁鐵铃鈴铺鋪" +
    "链鏈锁鎖锅鍋锻鍛镜鏡门門闻聞阀閥阅閱阔闊队隊阶階阳陽阴陰陆陸陈陳随隨难難项項须須顾顧顿頓颗顆题題" +
    "颜顏飞飛饭飯饮飲饰飾饱飽饿餓马馬驱驅驾駕验驗骑騎鱼魚鲜鮮鸟鳥鸡雞鸣鳴鸭鴨鹰鷹齐齊齿齒龙龍龟龜");
  const TW_MAP = {};
  for (let i = 0; i + 1 < TW.length; i += 2) TW_MAP[TW[i]] = TW[i + 1];
  function toTW(s) {
    if (!s) return s;
    let out = "";
    for (const ch of s) out += TW_MAP[ch] || ch;
    return out;
  }

  function longText(ind) {
    const L = window.I18N_LONG || {};
    const zh = (L.zh && L.zh[ind.id]) || {};
    const en = (L.en && L.en[ind.id]) || {};
    return { zh: zh, en: en };
  }
  function indDesc(ind) {
    const L = longText(ind);
    if (loc === "zh-CN") return L.zh.d || ind.desc;
    if (loc === "zh-TW") return toTW(L.zh.d || ind.desc);
    return L.en.d || (TEXT.en[ind.id] || {}).desc || ind.desc;
  }
  function deep(ind, field) {
    const D = window.I18N_DEEP || {};
    let e = null;
    if (loc === "zh-CN") e = (D.zh || {})[ind.id];
    else if (loc === "zh-TW") e = (D.zh || {})[ind.id];
    else e = (D[loc] || D.en || {})[ind.id];
    if (!e || !e[field]) return "";
    return loc === "zh-TW" ? toTW(e[field]) : e[field];
  }

  function indRead(ind) {
    const L = longText(ind);
    if (loc === "zh-CN") return L.zh.r || ind.read;
    if (loc === "zh-TW") return toTW(L.zh.r || ind.read);
    return L.en.r || (TEXT.en[ind.id] || {}).read || ind.read;
  }

  /* ---------------------------------------------------------------- format */
  const nf = (v, d) =>
    v == null || !isFinite(v) ? "—"
      : v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

  const UNIT_KEY = {
    "点": "unit.point", "张": "unit.contract", "十亿美元": "unit.bn", "美元": "unit.usd",
    "家": "unit.co", "人": "unit.person", "千人": "unit.kperson", "指数": "unit.index",
    "倍": "unit.mult", "%": "unit.pct", "千套": "unit.kunit",
    "万亿美元": "unit.tn", "万枚": "unit.kbtc", "枚": "unit.btc",
    "天": "unit.day", "σ": "unit.sigma"
  };

  function unitOf(ind) {
    if (!ind.unit) return "";
    const k = UNIT_KEY[ind.unit];
    return k ? t(k) : ind.unit;
  }

  function fmtValue(ind, v) {
    if (v == null) return "—";
    const dec = ind.dec != null ? ind.dec : 2;
    if (Math.abs(v) >= 100000 && dec === 0) return nf(v / 1000, 1) + "k";
    return nf(v, dec);
  }

  function fmtDelta(ind, v) {
    if (v == null || !isFinite(v)) return "—";
    const s = v > 0 ? "+" : "";
    if (ind.chg === "pct") return s + v.toFixed(2) + "%";
    const suffix = ind.unit === "%" ? "pp" : "";
    return s + v.toFixed(ind.dec != null ? ind.dec : 2) + suffix;
  }

  function deltaClass(ind, v) {
    if (v == null || Math.abs(v) < 1e-9) return "flat";
    const good = ind.dir === 0 ? v > 0 : v * ind.dir > 0;
    return good ? "up" : "down";
  }

  // 5 bands, CNN-style palette (fear → greed)
  const BANDS = ["#16794f", "#7fae4e", "#e0b03a", "#dd7a3c", "#bf3b2f"];
  const zoneIdx = (s) => Math.min(4, Math.max(0, Math.floor(s / 20)));
  const zoneName = (s) => t("z" + zoneIdx(s));
  const zoneColor = (s) => BANDS[zoneIdx(s)];

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  const BAND_LABEL = {
    en: ["WEAK", "SOFT", "NEUTRAL", "STRONG", "HOT"],
    "zh-CN": ["极弱", "偏弱", "中性", "偏强", "过热"],
    "zh-TW": ["極弱", "偏弱", "中性", "偏強", "過熱"],
    ja: ["弱い", "やや弱い", "中立", "強い", "過熱"],
    ko: ["약함", "다소 약함", "중립", "강함", "과열"],
    de: ["SCHWACH", "WEICH", "NEUTRAL", "STARK", "HEISS"],
    fr: ["FAIBLE", "MOLLE", "NEUTRE", "FORTE", "CHAUD"],
    nl: ["ZWAK", "ZACHT", "NEUTRAAL", "STERK", "HEET"],
    es: ["DÉBIL", "SUAVE", "NEUTRAL", "FUERTE", "CALIENTE"],
    ar: ["ضعيف", "هادئ", "محايد", "قوي", "ساخن"]
  };
  const bandLabel = (i) => (BAND_LABEL[loc] || BAND_LABEL.en)[i];

  /* ---------------------------------------------------------------- gauge */
  function polar(cx, cy, r, deg) {
    const a = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  }
  function arc(cx, cy, r, a0, a1) {
    const [x0, y0] = polar(cx, cy, r, a0);
    const [x1, y1] = polar(cx, cy, r, a1);
    const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
    return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
  }

  function renderGauge(score) {
    const W = 360, H = 252, cx = 180, cy = 178, R = 152, ri = 99, midR = (R + ri) / 2;
    const idx = zoneIdx(score);
    const pt = (r, a) => polar(cx, cy, r, a);
    const seg = (a0, a1) => {
      const [x0, y0] = pt(R, a0), [x1, y1] = pt(R, a1);
      const [x2, y2] = pt(ri, a1), [x3, y3] = pt(ri, a0);
      return `M${x0.toFixed(1)},${y0.toFixed(1)} A${R},${R} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)}` +
        ` L${x2.toFixed(1)},${y2.toFixed(1)} A${ri},${ri} 0 0 0 ${x3.toFixed(1)},${y3.toFixed(1)} Z`;
    };

    let s = `<svg class="gauge-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t("hero.eyebrow")} ${score}">`;
    for (let i = 0; i < 5; i++) {
      const a0 = 180 - i * 36 - 0.6;
      const a1 = 180 - (i + 1) * 36 + 0.6;
      const on = i === idx;
      s += `<path d="${seg(a0, a1)}" fill="${on ? hexA(BANDS[i], 0.3) : "#f3f4f6"}"` +
        ` stroke="${on ? BANDS[i] : "#dcdee2"}" stroke-width="${on ? 2 : 1}"/>`;
    }
    for (let i = 0; i < 5; i++) {
      const a = 180 - i * 36 - 18;
      const [x, y] = pt(midR, a);
      const lbl = bandLabel(i);
      const cw = [...lbl].reduce((a, ch) => a + (/[\u3000-\u9fff\uac00-\ud7af\u0600-\u06ff]/.test(ch) ? 2 : 1), 0);
      const fs = cw >= 9 ? 10 : cw >= 7 ? 11.5 : 13;
      s += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="central"` +
        ` font-size="${fs}" font-weight="600" letter-spacing="0.6" fill="${i === idx ? "#2b2f36" : "#9aa1a9"}"` +
        ` transform="rotate(${(90 - a).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})">${lbl}</text>`;
    }
    for (let k = 0; k <= 40; k++) {
      const [x, y] = pt(88, 180 - k * 4.5);
      s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.45" fill="#bcc3cb"/>`;
    }
    [0, 25, 50, 75, 100].forEach((v) => {
      const [x, y] = pt(73, 180 - v * 1.8);
      s += `<text x="${x.toFixed(1)}" y="${(y + 3.8).toFixed(1)}" text-anchor="middle" font-size="12.5" fill="#9aa1a9">${v}</text>`;
    });

    const a = 180 - Math.max(0, Math.min(100, score)) * 1.8;
    const rad = (a * Math.PI) / 180;
    const ux = Math.cos(rad), uy = -Math.sin(rad);
    const tx = cx + ux * (ri - 8), ty = cy + uy * (ri - 8);
    s += `<polygon points="${tx.toFixed(1)},${ty.toFixed(1)} ${(cx - uy * 6.2).toFixed(1)},${(cy + ux * 6.2).toFixed(1)} ${(cx + uy * 6.2).toFixed(1)},${(cy - ux * 6.2).toFixed(1)}" fill="#242a33"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="4.6" fill="#242a33"/>`;
    s += `<text x="${cx}" y="240" text-anchor="middle" font-size="48" font-weight="680" fill="#1b2430">${score.toFixed(0)}</text>`;
    s += "</svg>";
    $("#gauge").innerHTML = s;
  }

  const SUB_LABEL = {
    en: { trend: "Trend", vol: "Volatility", sentiment: "Positioning", macro: "Macro", liquidity: "Liquidity" },
    "zh-CN": { trend: "趋势", vol: "波动率", sentiment: "情绪仓位", macro: "宏观信用", liquidity: "流动性" },
    "zh-TW": { trend: "趨勢", vol: "波動率", sentiment: "情緒倉位", macro: "宏觀信用", liquidity: "流動性" },
    ja: { trend: "トレンド", vol: "ボラティリティ", sentiment: "ポジション", macro: "マクロ信用", liquidity: "流動性" },
    ko: { trend: "추세", vol: "변동성", sentiment: "포지션", macro: "거시 신용", liquidity: "유동성" },
    de: { trend: "Trend", vol: "Volatilität", sentiment: "Positionierung", macro: "Makro-Kredit", liquidity: "Liquidität" },
    fr: { trend: "Tendance", vol: "Volatilité", sentiment: "Positionnement", macro: "Crédit macro", liquidity: "Liquidité" },
    nl: { trend: "Trend", vol: "Volatiliteit", sentiment: "Positionering", macro: "Macrokrediet", liquidity: "Liquiditeit" },
    es: { trend: "Tendencia", vol: "Volatilidad", sentiment: "Posicionamiento", macro: "Crédito macro", liquidity: "Liquidez" },
    ar: { trend: "الاتجاه", vol: "التقلب", sentiment: "المراكز", macro: "الائتمان الكلي", liquidity: "السيولة" }
  };
  const subName = (k) => (SUB_LABEL[loc] || SUB_LABEL.en)[k];

  function renderHist() {
    const h = (CAT.composite || {}).history || {};
    const rows = [["hist.prev", h.prev], ["hist.w1", h.w1], ["hist.m1", h.m1], ["hist.y1", h.y1]];
    const box = $("#hist");
    if (!box) return;
    box.innerHTML = rows.map(([k, v]) => {
      if (!v) return "";
      const c = BANDS[zoneIdx(v[1])];
      return `<div class="hist-row">
        <div class="h-k">${t(k)}</div>
        <div class="h-z" style="color:${c}">${zoneName(v[1])}</div>
        <div class="h-dots"></div>
        <div class="h-badge" style="color:${c};border-color:${hexA(c, 0.55)};background:${hexA(c, 0.1)}">${v[1].toFixed(0)}</div>
      </div>`;
    }).join("");
  }

  function renderHero() {
    const comp = CAT.composite;
    if (!comp) return;
    renderGauge(comp.score);
    const name = $("#regimeName");
    name.textContent = zoneName(comp.score);
    name.style.color = zoneColor(comp.score);
    $("#regimeSub").textContent = comp.as_of;

    const subs = comp.subs || {};
    const order = ["trend", "vol", "sentiment", "macro", "liquidity"];
    const box = $("#subs");
    box.innerHTML = "";
    order.forEach((k) => {
      const v = subs[k];
      if (!v) return;
      const row = el("div", "sub-row");
      row.innerHTML =
        `<div class="sub-name">${subName(k)}<small>${v.weight}%</small></div>
         <div class="sub-track"><div class="sub-fill" style="width:${v.score}%;background:${BANDS[zoneIdx(v.score)]}"></div></div>
         <div class="sub-val" style="color:${BANDS[zoneIdx(v.score)]}">${v.score.toFixed(0)}</div>`;
      box.appendChild(row);
    });

    const ranked = order.filter((k) => subs[k]).map((k) => [k, subs[k].score]).sort((a, b) => b[1] - a[1]);
    const best = ranked[0], worst = ranked[ranked.length - 1];
    let txt = t("note.main", { score: comp.score.toFixed(0), zone: zoneName(comp.score) }) + " ";
    if (best && worst && best[0] !== worst[0]) {
      txt += t("note.parts", {
        best: subName(best[0]), bv: best[1].toFixed(0),
        worst: subName(worst[0]), wv: worst[1].toFixed(0)
      }) + " ";
    }
    const nParts = Object.values(subs).reduce((a, v) => a + (v.parts || []).length, 0);
    txt += t("note.method", { n: nParts });
    $("#heroNote").textContent = txt;

    renderHist();
    const picks = ["spx", "vix", "dgs10", "hy_oas"];
    const snap = $("#snapshot");
    snap.innerHTML = "";
    picks.forEach((id) => {
      const ind = BY_ID[id];
      if (!ind) return;
      const d = el("div", "snap");
      d.innerHTML =
        `<div class="snap-k">${indName(ind)}</div>
         <div class="snap-v">${fmtValue(ind, ind.latest.value)}<span class="snap-u">${unitOf(ind)}</span></div>
         <div class="snap-d ${deltaClass(ind, ind.latest.chg_1m)}">1M ${fmtDelta(ind, ind.latest.chg_1m)}</div>`;
      d.addEventListener("click", () => openModal(id));
      snap.appendChild(d);
    });

    $("#freshness").textContent = t("hero.updated") + " " + CAT.generated_at;
    $("#footStamp").textContent = t("footer.built", {
      time: CAT.generated_at, n: CAT.counts.indicators, u: CAT.counts.universe
    });
  }

  /* ---------------------------------------------------------------- sparkline */
  function sparkline(pts, ind) {
    if (!pts || pts.length < 2) return "";
    const W = 240, H = 40, p = 3;
    // accepts [[date, value]] pairs or a bare value array
    const vals = pts.map((d) => (Array.isArray(d) ? d[1] : d));
    let lo = Math.min(...vals), hi = Math.max(...vals);
    if (hi === lo) { hi += 1; lo -= 1; }
    const x = (i) => p + (i * (W - 2 * p)) / (pts.length - 1);
    const y = (v) => H - p - ((v - lo) / (hi - lo)) * (H - 2 * p);
    let d = "";
    vals.forEach((v, i) => { d += (i ? "L" : "M") + x(i).toFixed(1) + "," + y(v).toFixed(1); });
    const C = chartInk();
    const color = ind.tone > 0 ? C.bull : ind.tone < 0 ? C.bear : C.axis;
    const area = d + `L${x(pts.length - 1).toFixed(1)},${H} L${x(0).toFixed(1)},${H} Z`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <path d="${area}" fill="${color}" opacity=".07"/>
      <path d="${d}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>
    </svg>`;
  }

  /* ---------------------------------------------------------------- cards */
  function card(ind) {
    const c = el("article", "card tone-" + ind.tone);
    c.tabIndex = 0;
    c.dataset.id = ind.id;
    const pct = ind.latest.pct_5y;
    const CI = chartInk();
    const toneColor = ind.tone > 0 ? CI.bull : ind.tone < 0 ? CI.bear : CI.axis;
    c.innerHTML = `
      <div class="card-top">
        <div class="card-name">${indName(ind)}</div>
        <div class="card-src">${ind.source}</div>
      </div>
      <div class="card-val"><b>${fmtValue(ind, ind.latest.value)}</b><span>${unitOf(ind)}</span></div>
      <div class="card-delta">
        <span class="${deltaClass(ind, ind.latest.chg_1m)}"><em>1M</em>${fmtDelta(ind, ind.latest.chg_1m)}</span>
        <span class="${deltaClass(ind, ind.latest.chg_1y)}"><em>1Y</em>${fmtDelta(ind, ind.latest.chg_1y)}</span>
      </div>
      <div class="spark">${sparkline(ind.spark, ind)}</div>
      <div class="card-foot">
        <span class="pctl">${t("card.pctl")} ${pct == null ? "—" : pct.toFixed(0) + "%"}</span>
        <div class="pbar"><i style="width:${pct == null ? 0 : Math.max(2, pct)}%;background:${toneColor}"></i></div>
      </div>`;
    c.addEventListener("click", () => openModal(ind.id));
    c.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openModal(ind.id); }
    });
    return c;
  }

  /* ---------------------------------------------------------------- sections */
  const state = { cat: null, q: "", current: null, range: "5Y", compare: "", full: false, market: null, marketKind: null, globalPeriod: "m", marketRange: "MAX", stock: null, stockTab: null, stockRange: "3Y", stockCtx: null, stockBt: null, stockSig: null, scrQ: "", scrGroup: "all" };

  function renderSections() {
    const host = $("#sections");
    host.innerHTML = "";
    let shown = 0;
    CAT.categories.forEach((cat) => {
      if (state.cat && state.cat !== cat.id) return;
      let items = IND.filter((i) => i.cat === cat.id);
      if (state.q) {
        const s = state.q.toLowerCase();
        items = items.filter((i) =>
          (indName(i) + " " + indDesc(i) + " " + i.src_id + " " + i.id + " " + catMeta(cat.id).name)
            .toLowerCase().includes(s));
      }
      if (!items.length) return;
      shown += items.length;
      const sec = el("section", "section");
      sec.id = "cat-" + cat.id;
      sec.innerHTML = `<div class="section-head"><h2>${catMeta(cat.id).name}</h2>
        <p>${catMeta(cat.id).desc}</p><span class="num">${items.length}</span></div>`;
      const grid = el("div", "grid");
      items.forEach((i) => grid.appendChild(card(i)));
      sec.appendChild(grid);
      host.appendChild(sec);
    });
    if (!shown) host.innerHTML = `<div class="empty">${t("search.ph")}</div>`;
    $("#count").textContent = t("count", { n: shown, total: IND.length });
  }

  function renderChips() {
    const box = $("#chips");
    box.innerHTML = "";
    const mk = (id, name) => {
      const b = el("button", "chip" + (id === state.cat || (!id && !state.cat) ? " active" : ""), name);
      b.addEventListener("click", () => {
        box.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
        b.classList.add("active");
        state.cat = id;
        renderSections();
      });
      return b;
    };
    box.appendChild(mk(null, t("filter.all")));
    CAT.categories.forEach((c) => {
      const meta = catMeta(c.id);
      const label = (meta && meta.name) || c.name || c.id;
      box.appendChild(mk(c.id, label));
    });
  }

  /* ---------------------------------------------------------------- chart */
  const RANGES = [
    { k: "1Y", y: 1 }, { k: "3Y", y: 3 }, { k: "5Y", y: 5 },
    { k: "10Y", y: 10 }, { k: "MAX", y: 0 }
  ];

  function niceTicks(lo, hi, n) {
    const span = hi - lo;
    if (span <= 0) return [lo];
    const raw = span / n;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
    const out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(v);
    return out;
  }

  function asofArr(points, d) {
    let lo = 0, hi = points.length - 1, res = null;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (points[mid][0] <= d) { res = points[mid][1]; lo = mid + 1; } else hi = mid - 1;
    }
    return res;
  }

  /* SVG paint is written as literal attributes, so every chart resolves its own
     palette. Without this a fixed dark stroke disappears on the dark canvas and
     a fixed light grid glares on it. */
  function chartInk() {
    const dark = document.documentElement.dataset.theme === "dark";
    return {
      dark: dark,
      ink: dark ? "#dbe4ef" : "#10151d",      // series line, hover rule, needle
      grid: dark ? "#1a2330" : "#eef1f6",     // horizontal rules: barely there
      axis: dark ? "#7d8a9a" : "#8b95a3",     // tick and date labels
      halo: dark ? "#0b1017" : "#ffffff",     // marker outline = canvas colour
      band: dark ? "#8ab6e0" : "#17324d",     // recession / reference shading
      legend: dark ? "#c8d2de" : "#3d4756",
      bull: dark ? "#35cf9b" : "#0f7a5a",
      bear: dark ? "#ff7a6b" : "#c02b21",
      pane: dark ? "#0e141c" : "#fafbfd"
    };
  }

  function drawChart(host, pts, ind, opts) {
    opts = opts || {};
    if (!pts || pts.length < 2) {
      host.innerHTML = `<div class="chart-empty">${t("modal.error")}</div>`;
      return;
    }
    const cmpInd = opts.compareInd || null;
    const cmpPts = opts.comparePts || null;
    const W = 920, H = opts.height || 330;
    const m = { l: 62, r: cmpInd ? 64 : 16, t: 34, b: 30 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const vals = pts.map((p) => p[1]);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    const pad = (hi - lo) * 0.08 || 1;
    lo -= pad; hi += pad;
    /* compact() keeps daily points for the recent years but only MONTHLY
       samples for older history. Spacing points equally by index would give
       30 years the same width as one recent year, so X follows real calendar
       time instead. All hover / drag / label lookups resolve through times[]. */
    const firstD = pts[0][0], lastD = pts[pts.length - 1][0];
    const T = (d) => Date.parse(d + "T00:00:00Z");
    const times = pts.map((p) => T(p[0]));
    const timeOK = times.every((t) => Number.isFinite(t)) &&
      times[times.length - 1] > times[0] &&
      times.every((t, i) => i === 0 || t >= times[i - 1]);
    const t0 = times[0], tSpan = timeOK ? times[times.length - 1] - t0 : 1;
    // fall back to index spacing if a series ever ships unparseable dates
    const X = timeOK ? (i) => m.l + ((times[i] - t0) / tSpan) * pw
                     : (i) => m.l + (i * pw) / (pts.length - 1);
    const Xd = (d) => m.l + ((T(d) - t0) / tSpan) * pw;
    const nearestIdx = (x) => {
      if (!timeOK) return Math.max(0, Math.min(pts.length - 1,
        Math.round(((x - m.l) / pw) * (pts.length - 1))));
      const want = t0 + ((x - m.l) / pw) * tSpan;
      let a = 0, b = times.length - 1;
      while (a < b) { const mid = (a + b) >> 1; if (times[mid] < want) a = mid + 1; else b = mid; }
      if (a > 0 && Math.abs(times[a - 1] - want) < Math.abs(times[a] - want)) a--;
      return a;
    };
    const Y = (v) => m.t + ph - ((v - lo) / (hi - lo)) * ph;
    const dec = ind.dec != null ? ind.dec : 2;
    /* a price line should stay quiet: colour is reserved for signals and for
       the measured range, so callers can force a neutral stroke */
    const C = chartInk();
    const color = opts.lineColor === "neutral" ? C.ink
      : opts.lineColor || (ind.tone > 0 ? C.bull : ind.tone < 0 ? C.bear : C.ink);
    const cColor = C.dark ? "#dfae52" : "#b07d1e";

    let cvals = [], cLo = 0, cHi = 1;
    const CY = (v) => m.t + ph - ((v - cLo) / (cHi - cLo)) * ph;
    if (cmpPts) {
      cvals = pts.map((p) => asofArr(cmpPts, p[0]));
      const nums = cvals.filter((v) => v != null);
      if (nums.length) {
        cLo = Math.min(...nums); cHi = Math.max(...nums);
        const cp = (cHi - cLo) * 0.08 || 1;
        cLo -= cp; cHi += cp;
      }
    }

    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${indName(ind)}">`;

    if (timeOK) (CAT.recessions || []).forEach(([a, b]) => {
      if (b < firstD || a > lastD) return;
      const x0 = Xd(a < firstD ? firstD : a);
      const x1 = Xd(b > lastD ? lastD : b);
      s += `<rect x="${x0.toFixed(1)}" y="${m.t}" width="${Math.max(1, x1 - x0).toFixed(1)}" height="${ph}" fill="${C.band}" opacity=".05"/>`;
    });

    // faint watermark
    if (!opts.noWatermark) {
      s += `<g fill="${C.ink}" opacity=".05" font-size="25" font-weight="600" letter-spacing="1">`;
      [[0.2, 0.28], [0.52, 0.62], [0.83, 0.36]].forEach(([fx, fy]) => {
        const x = m.l + pw * fx, y = m.t + ph * fy;
        s += `<text x="${x.toFixed(0)}" y="${y.toFixed(0)}" text-anchor="middle" transform="rotate(-20 ${x.toFixed(0)} ${y.toFixed(0)})">Signalyst.com</text>`;
      });
      s += "</g>";
    }

    niceTicks(lo, hi, 5).forEach((tk) => {
      const y = Y(tk);
      if (y < m.t - 1 || y > m.t + ph + 1) return;
      s += `<line x1="${m.l}" y1="${y.toFixed(1)}" x2="${W - m.r}" y2="${y.toFixed(1)}" stroke="${C.grid}" stroke-width="1"/>`;
      s += `<text x="${m.l - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10.5" fill="${C.axis}">${nf(tk, Math.abs(tk) >= 100 ? 0 : dec)}</text>`;
    });
    if (cmpInd && cvals.some((v) => v != null)) {
      niceTicks(cLo, cHi, 5).forEach((tk) => {
        const y = CY(tk);
        if (y < m.t - 1 || y > m.t + ph + 1) return;
        s += `<text x="${W - m.r + 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="start" font-size="10.5" fill="${cColor}">${nf(tk, Math.abs(tk) >= 100 ? 0 : (cmpInd.dec != null ? cmpInd.dec : 2))}</text>`;
      });
    }

    let d = "";
    pts.forEach((p, i) => { d += (i ? "L" : "M") + X(i).toFixed(1) + "," + Y(p[1]).toFixed(1); });
    s += `<path d="${d}L${X(pts.length - 1).toFixed(1)},${m.t + ph} L${m.l},${m.t + ph} Z" fill="${color}" fill-opacity=".08"/>`;
    s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/>`;

    if (cmpInd) {
      let cd = "", started = false;
      cvals.forEach((v, i) => {
        if (v == null) { started = false; return; }
        cd += (started ? "L" : "M") + X(i).toFixed(1) + "," + CY(v).toFixed(1);
        started = true;
      });
      if (cd) s += `<path d="${cd}" fill="none" stroke="${cColor}" stroke-width="1.5" stroke-dasharray="4 3" opacity=".95"/>`;
    }

    // signals are triangles, not dots: buy points up from below the price,
    // sell points down from above it, so the marker never hides the candle
    if (opts.markers && opts.markers.length) {
      const byDate = {};
      pts.forEach((q, i) => { byDate[q[0]] = i; });
      opts.markers.forEach((mk) => {
        const i = byDate[mk.d];
        if (i == null) return;
        const mx = X(i), my = Y(pts[i][1]);
        const sell = mk.type === "sell";
        const col = sell ? C.bear : C.bull;
        const apex = Math.max(m.t + 2, Math.min(m.t + ph - 2, my + (sell ? -7 : 7)));
        const base = Math.max(m.t + 2, Math.min(m.t + ph - 2, my + (sell ? -17 : 17)));
        s += `<polygon points="${mx.toFixed(1)},${apex.toFixed(1)} ${(mx - 5).toFixed(1)},${base.toFixed(1)} ` +
          `${(mx + 5).toFixed(1)},${base.toFixed(1)}" fill="${col}" stroke="${C.halo}" stroke-width="1.2" ` +
          `stroke-linejoin="round" opacity=".95"><title>${mk.d} · ${sell ? "sell" : "buy"}</title></polygon>`;
      });
    }

    /* ticks are evenly spaced in TIME, not in point count. Long ranges get
       round calendar years at their true position; short ranges get month
       marks at equal time intervals. */
    const nlab = 6;
    const spanYears = tSpan / (365.2425 * 86400000);
    const ticks = [];
    if (!timeOK) {
      for (let k = 0; k < nlab; k++) {
        const i = Math.round((k * (pts.length - 1)) / (nlab - 1));
        ticks.push({ x: X(i), label: pts[i][0].slice(0, pts.length > 900 ? 4 : 7) });
      }
    } else if (spanYears > 4) {
      const yr0 = new Date(t0).getUTCFullYear();
      const yr1 = new Date(t0 + tSpan).getUTCFullYear();
      let step = spanYears > 30 ? 10 : spanYears > 14 ? 5 : spanYears > 7 ? 2 : 1;
      let ys = [];
      for (let y = Math.ceil(yr0 / step) * step; y <= yr1; y += step) ys.push(y);
      while (ys.length > nlab) {
        step *= 2; ys = [];
        for (let y = Math.ceil(yr0 / step) * step; y <= yr1; y += step) ys.push(y);
      }
      ys.forEach((y) => ticks.push({
        x: m.l + ((Date.UTC(y, 0, 1) - t0) / tSpan) * pw, label: String(y)
      }));
    } else {
      for (let k = 0; k < nlab; k++) {
        const at = t0 + (k * tSpan) / (nlab - 1);
        ticks.push({ x: m.l + (k * pw) / (nlab - 1),
                     label: new Date(at).toISOString().slice(0, 7) });
      }
    }
    ticks.forEach(({ x, label }) => {
      if (x < m.l - 1 || x > m.l + pw + 1) return;
      const anchor = x < m.l + 26 ? "start" : x > m.l + pw - 26 ? "end" : "middle";
      s += `<text x="${x.toFixed(1)}" y="${H - 8}" text-anchor="${anchor}" font-size="10.5" fill="${C.axis}">${label}</text>`;
    });

    s += `<circle cx="${m.l + 3}" cy="${m.t - 14}" r="3.2" fill="${color}"/>`;
    s += `<text x="${m.l + 11}" y="${m.t - 10}" font-size="11" fill="${C.legend}">${indName(ind)}</text>`;
    if (cmpInd) {
      const lx = m.l + 20 + indName(ind).length * 7.4 + 18;
      s += `<line x1="${lx}" y1="${m.t - 14}" x2="${lx + 14}" y2="${m.t - 14}" stroke="${cColor}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
      s += `<text x="${lx + 20}" y="${m.t - 10}" font-size="11" fill="${C.legend}">${indName(cmpInd)}</text>`;
    }

    s += `<g id="sel" style="display:none">
      <rect id="selRect" y="${m.t}" height="${ph}" fill="${C.bull}" fill-opacity=".10"/>
      <path id="selPath" fill="none" stroke="${C.bull}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
      <line id="selL1" y1="${m.t}" y2="${m.t + ph}" stroke="${C.axis}" stroke-width="1" stroke-dasharray="3 3"/>
      <line id="selL2" y1="${m.t}" y2="${m.t + ph}" stroke="${C.axis}" stroke-width="1" stroke-dasharray="3 3"/>
      <circle id="selD1" r="3.8" fill="${C.halo}" stroke="${C.bull}" stroke-width="2"/>
      <circle id="selD2" r="3.8" fill="${C.halo}" stroke="${C.bull}" stroke-width="2"/>
    </g>`;
    s += `<g id="hover" style="display:none"><line id="hx" y1="${m.t}" y2="${m.t + ph}" stroke="${C.ink}" stroke-width="1" stroke-dasharray="3 3" opacity=".4"/>
      <circle id="hd" r="3.6" fill="${color}" stroke="${C.halo}" stroke-width="1.6"/>
      <circle id="hd2" r="3.2" fill="${cColor}" stroke="${C.halo}" stroke-width="1.4"/></g>`;
    s += `<rect id="hit" x="${m.l}" y="${m.t}" width="${pw}" height="${ph}" fill="transparent" style="cursor:crosshair"/>`;
    s += "</svg>";

    host.innerHTML = s + '<div class="tip" id="tip"></div>';
    const svg = host.querySelector("svg");
    const hit = host.querySelector("#hit");
    const tip = host.querySelector("#tip");
    const hx = host.querySelector("#hx");
    const hd = host.querySelector("#hd");
    const hd2 = host.querySelector("#hd2");
    const hov = host.querySelector("#hover");
    const selG = host.querySelector("#sel");
    const selRect = host.querySelector("#selRect");
    const selPath = host.querySelector("#selPath");
    const selL1 = host.querySelector("#selL1"), selL2 = host.querySelector("#selL2");
    const selD1 = host.querySelector("#selD1"), selD2 = host.querySelector("#selD2");

    /* ---- measure tool: drag across the plot to read the change over a range */
    let selA = null, selB = null, dragging = false;

    const idxAt = (ev) => {
      const rect = svg.getBoundingClientRect();
      const mx = (ev.clientX - rect.left) * (W / rect.width);
      return nearestIdx(mx);
    };

    function clearSel() {
      selA = null; selB = null; dragging = false;
      if (selG) selG.style.display = "none";
      tip.classList.remove("on");
    }

    function drawSel() {
      if (selA == null || selB == null || !selG) return;
      const a = Math.min(selA, selB), b = Math.max(selA, selB);
      const x0 = X(a), x1 = X(b);
      const p0 = pts[a][1], p1 = pts[b][1];
      const up = p1 >= p0;
      const ink = chartInk();
      const col = up ? ink.bull : ink.bear;
      selG.style.display = "";
      selRect.setAttribute("x", x0.toFixed(1));
      selRect.setAttribute("width", Math.max(1, x1 - x0).toFixed(1));
      selRect.setAttribute("fill", col);
      selRect.setAttribute("fill-opacity", ink.dark ? ".18" : ".10");
      selL1.setAttribute("x1", x0.toFixed(1)); selL1.setAttribute("x2", x0.toFixed(1));
      selL2.setAttribute("x1", x1.toFixed(1)); selL2.setAttribute("x2", x1.toFixed(1));
      let d = "";
      for (let i = a; i <= b; i++) {
        d += (i === a ? "M" : "L") + X(i).toFixed(1) + "," + Y(pts[i][1]).toFixed(1);
      }
      selPath.setAttribute("d", d);
      selPath.setAttribute("stroke", col);
      selD1.setAttribute("cx", x0.toFixed(1)); selD1.setAttribute("cy", Y(p0).toFixed(1));
      selD1.setAttribute("stroke", col);
      selD2.setAttribute("cx", x1.toFixed(1)); selD2.setAttribute("cy", Y(p1).toFixed(1));
      selD2.setAttribute("stroke", col);

      const pct = p0 ? (p1 / p0 - 1) * 100 : 0;
      const tone = pct >= 0 ? "#4ade80" : "#ff7a6b";
      const html = '<b style="color:' + tone + '">' + (pct > 0 ? "+" : "") + pct.toFixed(2) + "%</b>" +
        "<br>" + pts[a][0] + " → " + pts[b][0] +
        "<br>" + fmtValue(ind, p0) + " → " + fmtValue(ind, p1);
      const rect = svg.getBoundingClientRect();
      tip.innerHTML = html;
      tip.style.left = Math.min(rect.width - 60, Math.max(60, ((x0 + x1) / 2 / W) * rect.width)) + "px";
      tip.style.top = (Math.min(Y(p0), Y(p1)) / H) * rect.height + "px";
      tip.classList.add("on");
      hov.style.display = "none";
    }

    function showHover(ev) {
      const rect = svg.getBoundingClientRect();
      const mx = (ev.clientX - rect.left) * (W / rect.width);
      const i = nearestIdx(mx);
      const x = X(i), y = Y(pts[i][1]);
      hov.style.display = "";
      hx.setAttribute("x1", x); hx.setAttribute("x2", x);
      hd.setAttribute("cx", x); hd.setAttribute("cy", y);
      let html = `<b>${pts[i][0]}</b><br>${indName(ind)} <b>${fmtValue(ind, pts[i][1])}</b> ${unitOf(ind)}`;
      if (cmpInd && cvals[i] != null) {
        hd2.style.display = "";
        hd2.setAttribute("cx", x); hd2.setAttribute("cy", CY(cvals[i]));
        html += `<br>${indName(cmpInd)} <b>${fmtValue(cmpInd, cvals[i])}</b> ${unitOf(cmpInd)}`;
      } else {
        hd2.style.display = "none";
      }
      tip.innerHTML = html;
      tip.style.left = (x / W) * rect.width + "px";
      tip.style.top = (y / H) * rect.height + "px";
      tip.classList.add("on");
    }

    hit.addEventListener("pointerdown", (ev) => {
      /* touch keeps scrolling; the measure tool is a pointer device affordance */
      if (ev.pointerType && ev.pointerType !== "mouse") return;
      ev.preventDefault();
      dragging = true;
      selA = selB = idxAt(ev);
      try { hit.setPointerCapture(ev.pointerId); } catch (e) { /* older engines */ }
      drawSel();
    });

    hit.addEventListener("pointermove", (ev) => {
      if (dragging) { selB = idxAt(ev); drawSel(); return; }
      if (selA != null) return;              // a measured range is pinned
      showHover(ev);
    });

    hit.addEventListener("pointerup", (ev) => {
      if (!dragging) return;
      dragging = false;
      selB = idxAt(ev);
      if (selA === selB) clearSel(); else drawSel();
    });

    hit.addEventListener("pointerleave", () => {
      if (dragging) {
        dragging = false;
        if (selA === selB) clearSel(); else drawSel();
      } else if (selA == null) {
        tip.classList.remove("on");
        hov.style.display = "none";
      }
    });

    /* a second click anywhere on the plot clears the pinned range */
    hit.addEventListener("click", () => {
      if (!dragging && selA != null && selA === selB) clearSel();
    });
  }

  /* ---------------------------------------------------------------- modal */
  const seriesCache = {};
  function loadSeries(id) {
    if (seriesCache[id]) return Promise.resolve(seriesCache[id]);
    if (window.SIGNALYST_SERIES && window.SIGNALYST_SERIES[id]) {
      seriesCache[id] = window.SIGNALYST_SERIES[id];
      return Promise.resolve(seriesCache[id]);
    }
    return new Promise((res, rej) => {
      const sc = document.createElement("script");
      sc.src = "data/series/" + id + ".js";
      sc.onload = () => {
        const d = window.SIGNALYST_SERIES && window.SIGNALYST_SERIES[id];
        if (d) { seriesCache[id] = d; res(d); } else rej(new Error("empty"));
      };
      sc.onerror = () => rej(new Error("load " + id));
      document.head.appendChild(sc);
    });
  }

  function filterRange(points, key) {
    const years = (RANGES.find((r) => r.k === key) || {}).y;
    if (!years) return points;
    const last = new Date(points[points.length - 1][0]);
    last.setFullYear(last.getFullYear() - years);
    const iso = last.toISOString().slice(0, 10);
    return points.filter((p) => p[0] >= iso);
  }

  const chartHeight = () => (state.full ? Math.max(400, Math.round(window.innerHeight * 0.48)) : 330);

  function paintChart() {
    const host = $("#chart");
    const ind = BY_ID[state.current];
    if (!host || !ind) return;
    const data = seriesCache[ind.id];
    if (!data) {
      host.innerHTML = `<div class="chart-empty">${t("modal.loading")}</div>`;
      return;
    }
    const pts = filterRange(data.points, state.range);
    const cid = state.compare;
    if (!cid) {
      drawChart(host, pts, ind, { height: chartHeight() });
      return;
    }
    loadSeries(cid).then(() => {
      drawChart(host, pts, ind, {
        height: chartHeight(),
        comparePts: filterRange(seriesCache[cid].points, state.range),
        compareInd: BY_ID[cid]
      });
    }).catch(() => drawChart(host, pts, ind, { height: chartHeight() }));
  }

  function openModal(id) {
    const ind = BY_ID[id];
    if (!ind) return;
    state.current = id;
    state.market = null;
    state.marketKind = null;
    state.range = "5Y";
    state.compare = "";
    $("#modal").hidden = false;
    document.body.style.overflow = "hidden";
    try { history.replaceState(null, "", "#" + id); } catch (e) { /* ignore */ }
    renderSheet(ind);
  }

  function renderSheet(ind) {
    $("#btnFull").style.display = "";
    $("#sheetTitle").textContent = indName(ind);
    $("#sheetMeta").innerHTML =
      `<span>${ind.source}</span><span>${ind.src_id}</span><span>${t("freq." + ind.freq)}</span>` +
      `<span>${catMeta(ind.cat).name}</span>` +
      (ind.lag ? `<span>${t("modal.latest")} +${ind.lag}d</span>` : "");
    const st = ind.latest;
    const opts = IND.filter((x) => x.id !== ind.id)
      .sort((a, b) => indName(a).localeCompare(indName(b)))
      .map((x) => `<option value="${x.id}">${indName(x)}</option>`).join("");

    $("#sheetBody").innerHTML = `
      <div class="sheet-top">
        <div class="sheet-val">${fmtValue(ind, st.value)}<small>${unitOf(ind)}</small></div>
        <div class="sheet-chg">
          <span class="${deltaClass(ind, st.chg_1m)}"><em>1M</em>${fmtDelta(ind, st.chg_1m)}</span>
          <span class="${deltaClass(ind, st.chg_3m)}"><em>3M</em>${fmtDelta(ind, st.chg_3m)}</span>
          <span class="${deltaClass(ind, st.chg_1y)}"><em>1Y</em>${fmtDelta(ind, st.chg_1y)}</span>
        </div>
        <div class="ranges" id="ranges"></div>
      </div>
      <div class="compare-bar">
        <label for="compare">${t("modal.compare")}</label>
        <select class="sel" id="compare"><option value="">${t("modal.none")}</option>${opts}</select>
        <span class="cmp-note">${t("modal.compareNote")}</span>
      </div>
      <div class="chart-box" id="chart"></div>
      <div class="stats">
        <div class="stat"><div class="stat-k">${t("modal.pctlN", { y: st.pct_window || 5 })}</div><div class="stat-v">${st.pct_5y == null ? "—" : st.pct_5y.toFixed(0) + "%"}</div></div>
        <div class="stat"><div class="stat-k">${t("modal.zN", { y: st.pct_window || 5 })}</div><div class="stat-v">${st.z_5y == null ? "—" : st.z_5y.toFixed(2)}</div></div>
        <div class="stat"><div class="stat-k">${t("modal.rangeN", { y: st.pct_window || 5 })}</div><div class="stat-v">${fmtValue(ind, st.min_5y)} – ${fmtValue(ind, st.max_5y)}</div></div>
        <div class="stat"><div class="stat-k">${t("modal.latest")}</div><div class="stat-v">${st.date}</div></div>
        <div class="stat"><div class="stat-k">${t("modal.start")}</div><div class="stat-v">${ind.range[0]}</div></div>
      </div>
      <div class="notes">
        ${[["modal.def", deep(ind, "def")],
           ["modal.calc", deep(ind, "calc")],
           ["modal.read", deep(ind, "read") || indRead(ind)],
           ["modal.caveat", deep(ind, "caveat")]]
          .filter((x) => x[1])
          .map((x) => `<div><h4>${t(x[0])}</h4><p>${x[1]}</p></div>`).join("")}
      </div>
      <div class="sheet-foot">
        <span>${t("modal.source")}: <a href="${ind.url}" target="_blank" rel="noopener">${ind.source} · ${ind.src_id}</a></span>
        <span>${t("modal.unit")}: ${unitOf(ind) || "—"}</span>
        <span>${t("modal.recession")}</span>
      </div>`;

    const rbox = $("#ranges");
    RANGES.forEach((r) => {
      const b = el("button", "range-btn" + (r.k === state.range ? " active" : ""), r.k);
      b.addEventListener("click", () => {
        state.range = r.k;
        rbox.querySelectorAll(".range-btn").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        paintChart();
      });
      rbox.appendChild(b);
    });

    $("#compare").value = state.compare;
    $("#compare").addEventListener("change", (e) => {
      state.compare = e.target.value;
      paintChart();
    });

    $("#chart").innerHTML = `<div class="chart-empty">${t("modal.loading")}</div>`;
    loadSeries(ind.id).then(paintChart).catch(() => {
      $("#chart").innerHTML = `<div class="chart-empty">${t("modal.error")}</div>`;
    });
  }

  function openCompositeInfo() {
    const comp = CAT.composite;
    if (!comp) return;
    state.current = null;
    state.market = m;
    state.marketKind = kind;
    $("#modal").hidden = false;
    document.body.style.overflow = "hidden";
    $("#sheetTitle").textContent = t("comp.title");
    $("#sheetMeta").innerHTML = "";
    $("#btnFull").style.display = "none";
    const order = ["trend", "vol", "sentiment", "macro", "liquidity"];
    const rows = order.map((k) => {
      const s = comp.subs[k];
      if (!s) return "";
      const names = s.parts.map((p) =>
        `<span class="part">${indName(BY_ID[p.id] || { id: p.id, name: p.id })} <b>${p.score.toFixed(0)}</b></span>`
      ).join("");
      return `<tr><td>${subName(k)}</td><td>${s.weight}%</td><td class="mono">${s.score.toFixed(0)}</td><td>${names}</td></tr>`;
    }).join("");
    $("#sheetBody").innerHTML = `
      <div class="comp-intro">
        <div class="comp-score" style="color:${zoneColor(comp.score)}">${comp.score.toFixed(0)}
          <span>${zoneName(comp.score)}</span></div>
        <p>${t("comp.sub")}</p>
      </div>
      <div class="qa">
        <h4>${t("comp.q1")}</h4><p>${t("comp.a1")}</p>
        <h4>${t("comp.q2")}</h4><p>${t("comp.a2")}</p>
        <h4>${t("comp.q3")}</h4><p>${t("comp.a3")}</p>
      </div>
      <table class="mtable comp-table">
        <thead><tr><th>${t("comp.col1")}</th><th>${t("comp.col2")}</th><th>${t("comp.col3")}</th><th>${t("comp.col4")}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
  }

  function closeModal() {
    $("#modal").hidden = true;
    document.body.style.overflow = "";
    if (state.stock) { state.stock = null; state.stockCtx = null; state.stockBt = null; state.stockSig = null; paintScreener(); }
    state.current = null;
    state.market = null;
    state.marketKind = null;
    state.full = false;
    $("#sheet").classList.remove("full");
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* ignore */ }
  }

  /* ---------------------------------------------------------------- composite method */
  function renderMethod() {
    const comp = CAT.composite;
    if (!comp) return;
    const order = ["trend", "vol", "sentiment", "macro", "liquidity"];
    const rows = order.map((k) => {
      const s = comp.subs[k];
      if (!s) return "";
      const names = s.parts.map((p) => indName(BY_ID[p.id] || { id: p.id, name: p.id })).join(" · ");
      return `<tr><td>${subName(k)}</td><td>${s.weight}%</td><td>${s.score.toFixed(0)}</td><td>${names}</td></tr>`;
    }).join("");
    $("#method").innerHTML = `
      <h3>${t("method.title")}</h3>
      <p>${t("method.intro")}</p>
      <table class="mtable">
        <thead><tr><th>${t("method.th1")}</th><th>${t("method.th2")}</th><th>${t("method.th3")}</th><th>${t("method.th4")}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p class="mnote">${t("method.zones")}</p>`;
  }

  /* ---------------------------------------------------------------- locale apply */
  function applyStatic() {
    document.documentElement.lang = loc;
    document.documentElement.dir = (LOCALES.find((l) => l.code === loc) || {}).dir || "ltr";
    document.querySelectorAll("[data-i18n]").forEach((n) => {
      n.textContent = t(n.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-ph]").forEach((n) => {
      n.setAttribute("placeholder", t(n.getAttribute("data-i18n-ph")));
    });
    document.querySelectorAll("[data-i18n-title]").forEach((n) => {
      n.setAttribute("title", t(n.getAttribute("data-i18n-title")));
    });
    document.title = "Signalyst · " + t("brand.sub").split("·")[0].trim();
  }

  function renderAll() {
    applyStatic();
    renderHero();
    renderChips();
    renderSections();
    renderMethod();
  }

  function setLocale(code) {
    loc = code;
    try { localStorage.setItem(STORE, code); } catch (e) { /* ignore */ }
    renderAll();
    Object.keys(rendered).forEach((k) => { delete rendered[k]; });
    showRoute(routeFromHash());
    if (!$("#modal").hidden) {
      if (state.current) renderSheet(BY_ID[state.current]);
      else openCompositeInfo();
    }
  }

  /* ---------------------------------------------------------------- modules */
  const SECTORS = window.SIGNALYST_SECTORS || null;
  const GLOBAL = window.SIGNALYST_GLOBAL || null;
  const RESEARCH = window.SIGNALYST_RESEARCH || null;
  const PANIC = window.SIGNALYST_PANIC || null;
  const HOLDINGS = window.SIGNALYST_HOLDINGS || null;
  const ROUTES = ["overview", "indicators", "sectors", "crypto", "global", "holdings", "screener", "research"];
  const rendered = {};
  let filerIdx = 0;
  let baseIdx = 0;
  let panicKey = "spx";

  const pctS = (v, d) => (v == null ? "—" : (v > 0 ? "+" : "") + v.toFixed(d == null ? 1 : d) + "%");
  const clsOf = (v) => (v == null ? "flat" : v > 0 ? "up" : v < 0 ? "down" : "flat");
  function heatBg(v) {
    if (v == null) return "transparent";
    const a = Math.min(0.4, Math.abs(v) / 12 * 0.34 + 0.05);
    return v >= 0 ? `rgba(15,122,90,${a})` : `rgba(192,43,33,${a})`;
  }
  const SECTOR_ZH = {
    "Information Technology": "信息技术", "Energy": "能源", "Financials": "金融",
    "Health Care": "医疗保健", "Industrials": "工业", "Materials": "原材料",
    "Real Estate": "房地产", "Utilities": "公用事业", "Consumer Staples": "必需消费",
    "Consumer Discretionary": "可选消费", "Communication Services": "通信服务"
  };
  const ETF_CAT_ZH = (window.SIGNALYST_EXTRA && window.SIGNALYST_EXTRA.categories) || {};
  const sectorName = (n) => (loc === "zh-CN" || loc === "zh-TW")
    ? (SECTOR_ZH[n] || ETF_CAT_ZH[n] || (n === "Reddit" ? "Reddit 热议" : n)) : n;
  const MARKET_ZH = {
    us: "美国", jp: "日本", de: "德国", gb: "英国", fr: "法国", cn: "中国内地",
    hk: "中国香港", kr: "韩国", in: "印度", au: "澳大利亚", br: "巴西", ca: "加拿大"
  };
  const marketName = (m) => ((loc === "zh-CN" || loc === "zh-TW") ? (MARKET_ZH[m.id] || m.name) : m.name);

  /* ---------------------------------------------------------------- router */
  function routeFromHash() {
    const h = (location.hash || "").replace(/^#\/?/, "").split("?")[0];
    return ROUTES.includes(h) ? h : "overview";
  }

  function showRoute(r) {
    ROUTES.forEach((k) => {
      const v = document.getElementById("view-" + k);
      if (v) v.hidden = k !== r;
    });
    document.querySelectorAll("[data-route]").forEach((a) => {
      a.classList.toggle("active", a.dataset.route === r);
    });
    if (!rendered[r]) {
      rendered[r] = true;
      if (r === "overview") { renderQuick(); renderMovers(); }
      if (r === "sectors") renderSectors();
      if (r === "crypto") renderCrypto();
      if (r === "global") renderGlobal();
      if (r === "holdings") renderHoldings();
      if (r === "screener") renderScreener();
      if (r === "research") renderResearch();
    }
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }

  /* ---------------------------------------------------------------- overview extras */
  function renderQuick() {
    const box = $("#quick");
    if (!box) return;
    const sec = SECTORS ? SECTORS.sectors.slice().sort((a, b) => (b.ret.m || 0) - (a.ret.m || 0)) : [];
    const btc = BY_ID["btc"];
    const g = GLOBAL ? GLOBAL.markets.slice().sort((a, b) => (b.ret.ytd || 0) - (a.ret.ytd || 0)) : [];
    const hold = HOLDINGS && HOLDINGS.filers[0];
    const tiles = [
      ["sectors", t("quick.sectors"), sec.length + " · " + (sec[0] ? sectorName(sec[0].name) : "—")],
      ["crypto", t("quick.crypto"), btc ? "BTC " + fmtValue(btc, btc.latest.value) : "—"],
      ["global", t("quick.global"), g.length + " · " + (g[0] ? marketName(g[0]) : "—")],
      ["holdings", t("quick.holdings"), hold ? hold.name.replace(" Investment Management", "") : "—"],
      ["research", t("quick.research"), RESEARCH ? RESEARCH.drawdowns.length + " " + t("quick.dd") : "—"]
    ];
    box.innerHTML = tiles.map(([r, name, meta]) =>
      `<a class="quick-tile" href="#/${r}">
        <span class="q-name">${name}</span>
        <span class="q-meta">${meta}</span>
        <span class="q-arrow">→</span>
      </a>`).join("");
  }

  function renderMovers() {
    const box = $("#movers");
    if (!box) return;
    const rows = IND.filter((i) => i.chg === "pct" && i.latest.chg_1m != null)
      .sort((a, b) => Math.abs(b.latest.chg_1m) - Math.abs(a.latest.chg_1m))
      .slice(0, 6);
    box.innerHTML = `<div class="block-head"><h3>${t("movers.title")}</h3>
      <span class="muted">${t("movers.sub")}</span></div>
      <div class="movers">${rows.map((i) => `
        <button class="mover" data-id="${i.id}">
          <span class="m-name">${indName(i)}</span>
          <span class="m-val">${fmtValue(i, i.latest.value)}<small>${unitOf(i)}</small></span>
          <span class="m-chg ${clsOf(i.latest.chg_1m)}">${pctS(i.latest.chg_1m, 1)}</span>
        </button>`).join("")}</div>`;
    box.querySelectorAll(".mover").forEach((b) => {
      b.addEventListener("click", () => openModal(b.dataset.id));
    });
  }

  /* ---------------------------------------------------------------- sectors */
  function renderSectors() {
    if (!SECTORS) return;
    $("#sec-asof").textContent = SECTORS.as_of;
    renderSectorMap();
    const rows = SECTORS.sectors.slice().sort((a, b) => (b.ret.m3 || 0) - (a.ret.m3 || 0));
    $("#sec-heat").innerHTML = `<table class="heat">
      <thead><tr><th>${t("sectors.sector")}</th><th>1W</th><th>1M</th><th>3M</th><th>6M</th>
      <th>${t("sectors.vs")}</th><th></th></tr></thead>
      <tbody>${rows.map((s) => `<tr>
        <td class="h-name"><span class="etf">${s.etf}</span>${sectorName(s.name)}</td>
        ${["w", "m", "m3", "m6"].map((k) => `<td class="heat-cell" style="background:${heatBg(s.ret[k])}">${pctS(s.ret[k], 1)}</td>`).join("")}
        <td class="heat-cell" style="background:${heatBg(s.rel.m3)}">${pctS(s.rel.m3, 1)}</td>
        <td class="spark-cell">${sparkline(s.spark, { tone: s.ret.m3 > 0 ? 1 : -1 })}</td>
      </tr>`).join("")}</tbody></table>`;

    // RRG
    const pts = rows.map((s) => ({ s, x: s.rrg.x, y: s.rrg.y }));
    const lim = Math.max(6, ...pts.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y)) * 1.15));
    const W = 460, H = 360, cx = W / 2, cy = H / 2, pad = 24;
    const X = (v) => cx + (v / lim) * (W / 2 - pad);
    const Y = (v) => cy - (v / lim) * (H / 2 - pad);
    const K = chartInk();
    let svg = `<svg viewBox="0 0 ${W} ${H}" class="rrg" role="img" aria-label="RRG">`;
    svg += `<rect x="${pad}" y="${pad}" width="${W - pad * 2}" height="${H - pad * 2}" fill="${K.pane}" stroke="${K.grid}"/>`;
    svg += `<line x1="${cx}" y1="${pad}" x2="${cx}" y2="${H - pad}" stroke="${K.grid}" stroke-dasharray="3 3"/>`;
    svg += `<line x1="${pad}" y1="${cy}" x2="${W - pad}" y2="${cy}" stroke="${K.grid}" stroke-dasharray="3 3"/>`;
    svg += `<text x="${cx + 8}" y="${pad + 16}" font-size="11" fill="${K.axis}">${t("sectors.leading")}</text>`;
    svg += `<text x="${cx + 8}" y="${H - pad - 8}" font-size="11" fill="${K.axis}">${t("sectors.weakening")}</text>`;
    svg += `<text x="${pad + 8}" y="${H - pad - 8}" font-size="11" fill="${K.axis}">${t("sectors.lagging")}</text>`;
    svg += `<text x="${pad + 8}" y="${pad + 16}" font-size="11" fill="${K.axis}">${t("sectors.improving")}</text>`;
    pts.forEach((p) => {
      const col = BANDS[p.x >= 0 ? (p.y >= 0 ? 1 : 3) : (p.y >= 0 ? 2 : 0)];
      if (p.s.trail && p.s.trail.length > 1) {
        const d = p.s.trail.map((q, i) => `${i ? "L" : "M"}${X(q[0]).toFixed(1)},${Y(q[1]).toFixed(1)}`).join("");
        svg += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.2" opacity=".35"/>`;
      }
      svg += `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="4.5" fill="${col}"/>`;
      svg += `<text x="${(X(p.x) + 7).toFixed(1)}" y="${(Y(p.y) + 3.5).toFixed(1)}" font-size="10" fill="${K.legend}">${p.s.etf}</text>`;
    });
    svg += "</svg>";
    $("#sec-rrg").innerHTML = svg;

    // breadth
    const br = rows.slice().sort((a, b) => (b.breadth || 0) - (a.breadth || 0));
    $("#sec-breadth").innerHTML = br.map((s) => `
      <div class="bar-row">
        <span class="b-name">${s.etf}</span>
        <div class="b-track"><i style="width:${s.breadth || 0}%;background:${(s.breadth || 0) >= 50 ? "#0f7a5a" : "#c02b21"}"></i></div>
        <span class="b-val">${s.breadth == null ? "—" : s.breadth.toFixed(0) + "%"}</span>
      </div>`).join("");
  }

  /* ---------------------------------------------------------------- crypto */
  function renderCrypto() {
    renderFng();
    const pick = ["btc", "btc_dominance", "usdt_dominance", "alt_season"];
    const items = IND.filter((i) => i.cat === "crypto" && !pick.includes(i.id));
    const grid = $("#crypto-grid");
    grid.innerHTML = "";
    items.forEach((i) => grid.appendChild(card(i)));
    $("#crypto-stats").innerHTML = pick.map((id) => {
      const i = BY_ID[id];
      if (!i) return "";
      return `<div class="stat-tile">
        <div class="st-k">${indName(i)}</div>
        <div class="st-v">${fmtValue(i, i.latest.value)}<small>${unitOf(i)}</small></div>
        <div class="st-d ${clsOf(i.latest.chg_1m)}">1M ${pctS(i.latest.chg_1m, 1)}</div>
      </div>`;
    }).join("");
  }

  /* ---------------------------------------------------------------- global */
  const GPERIODS = [["d", "1D"], ["w", "1W"], ["m", "1M"], ["m3", "3M"],
                    ["m6", "6M"], ["ytd", "YTD"], ["y1", "1Y"]];

  function heatFill(v) {
    if (v == null) return "var(--line-soft)";
    const a = Math.min(0.82, 0.12 + Math.abs(v) / 12 * 0.66);
    return v >= 0 ? "rgba(15,122,90," + a.toFixed(2) + ")" : "rgba(192,43,33," + a.toFixed(2) + ")";
  }
  const heatText = (v) => (Math.abs(v || 0) > 3.5 ? "#fff" : "var(--ink)");

  function renderGlobal() {
    if (!GLOBAL) return;
    $("#global-asof").textContent = GLOBAL.as_of;
    const pb = $("#global-period");
    pb.innerHTML = GPERIODS.map((g) =>
      '<button class="range-btn' + (g[0] === state.globalPeriod ? " active" : "") +
      '" data-p="' + g[0] + '">' + t("global.p." + g[0]) + "</button>").join("");
    pb.querySelectorAll(".range-btn").forEach((btn) => {
      btn.addEventListener("click", () => { state.globalPeriod = btn.dataset.p; paintGlobal(); });
    });
    paintGlobal();
  }

  function paintGlobal() {
    const p = state.globalPeriod;
    document.querySelectorAll("#global-period .range-btn").forEach((btn) =>
      btn.classList.toggle("active", btn.dataset.p === p));

    const rows = GLOBAL.markets.slice().sort((x, y) => {
      const xv = x.ret[p], yv = y.ret[p];
      return (yv == null ? -1e9 : yv) - (xv == null ? -1e9 : xv);
    });

    const heat = $("#global-heat");
    heat.innerHTML = rows.map((m) => {
      const v = m.ret[p];
      return '<button class="w-tile" data-id="' + m.id + '" style="background:' + heatFill(v) +
        ";color:" + heatText(v) + '">' +
        '<span class="w-name">' + esc(marketName(m)) + "</span>" +
        '<span class="w-idx">' + esc(m.index) + "</span>" +
        '<span class="w-val">' + pctS(v, 1) + "</span></button>";
    }).join("");
    heat.querySelectorAll(".w-tile").forEach((btn) => {
      btn.addEventListener("click", () => {
        const m = GLOBAL.markets.find((x) => x.id === btn.dataset.id);
        if (m) openMarketModal(m, "market");
      });
    });

    const cols = GPERIODS.map((g) => g[0]);
    $("#global-table").innerHTML = '<table class="data"><thead><tr>' +
      "<th>" + t("global.market") + "</th><th>" + t("global.index") + "</th>" +
      cols.map((k) => "<th" + (k === p ? ' class="on"' : "") + ">" + t("global.p." + k) + "</th>").join("") +
      "<th>" + t("global.trend") + "</th><th>200D</th></tr></thead><tbody>" +
      rows.map((m) => '<tr class="clickable" data-id="' + m.id + '">' +
        '<td class="g-name">' + esc(marketName(m)) + "</td>" +
        '<td class="muted">' + esc(m.index) + "</td>" +
        cols.map((k) => '<td class="' + clsOf(m.ret[k]) + (k === p ? " on" : "") + '">' +
          pctS(m.ret[k], k === "d" ? 2 : 1) + "</td>").join("") +
        '<td class="spark-cell">' + sparkline(m.spark, { tone: (m.ret[p] || 0) > 0 ? 1 : -1 }) + "</td>" +
        "<td>" + (m.above200 ? '<span class="dot ok"></span>' : '<span class="dot bad"></span>') + "</td></tr>").join("") +
      "</tbody></table>";
    $("#global-table").querySelectorAll("tr[data-id]").forEach((tr) => {
      tr.addEventListener("click", () => {
        const m = GLOBAL.markets.find((x) => x.id === tr.dataset.id);
        if (m) openMarketModal(m, "market");
      });
    });

    $("#fx-table").innerHTML = '<table class="data"><thead><tr>' +
      "<th>" + t("global.fx") + "</th><th>" + t("global.rate") + "</th>" +
      "<th>1D</th><th>1W</th><th>1M</th><th>3M</th><th>YTD</th></tr></thead><tbody>" +
      GLOBAL.fx.map((f) => '<tr class="clickable" data-fx="' + f.id + '">' +
        '<td class="g-name">' + esc(f.name) + "</td><td>" + f.px.toFixed(4) + "</td>" +
        ["d", "w", "m", "m3", "ytd"].map((k) => '<td class="' + clsOf(f.ret[k]) + '">' +
          pctS(f.ret[k], 2) + "</td>").join("") + "</tr>").join("") +
      "</tbody></table>";
    $("#fx-table").querySelectorAll("tr[data-fx]").forEach((tr) => {
      tr.addEventListener("click", () => {
        const f = GLOBAL.fx.find((x) => x.id === tr.dataset.fx);
        if (f) openMarketModal(f, "fx");
      });
    });
  }

  /* ---------------------------------------------------------------- holdings */
  function renderHoldings() {
    if (!HOLDINGS) return;
    const chips = $("#filer-chips");
    chips.innerHTML = HOLDINGS.filers.map((f, i) =>
      `<button class="chip${i === filerIdx ? " active" : ""}" data-i="${i}">${f.name.replace(" Investment Management", "").replace(" Associates", "")}</button>`
    ).join("");
    chips.querySelectorAll(".chip").forEach((b) => {
      b.addEventListener("click", () => {
        filerIdx = +b.dataset.i;
        chips.querySelectorAll(".chip").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        paintFiler();
      });
    });
    paintFiler();
  }

  function paintFiler() {
    const f = HOLDINGS.filers[filerIdx];
    const body = $("#holdings-body");
    if (!f) return;
    const tmSvg = holdingsTreemap(f);
    const trendSvg = aumTrendSVG(f.trend);
    body.innerHTML = `
      <section class="card-block">
        <div class="filer-head">
          <div>
            <h2>${f.name}</h2>
            <p class="muted">${f.person} · ${t("holdings.quarter")} ${f.quarter}</p>
          </div>
          <div class="filer-stats">
            <div><span>${t("holdings.value")}</span><b>$${(f.value / 1e9).toFixed(1)}B</b></div>
            <div><span>${t("holdings.positions")}</span><b>${f.count}</b></div>
          </div>
        </div>
        ${trendSvg ? `<h4 class="sub-h">${t("holdings.trend")}</h4>
          <div class="tm-wrap">${trendSvg}</div>` : ""}
        ${tmSvg ? `<h4 class="sub-h">${t("holdings.dist")}</h4>
          <div class="tm-wrap">${tmSvg}</div>` : ""}
        <div class="two-col">
          <div>
            <h4 class="sub-h">${t("holdings.top")}</h4>
            <table class="data compact"><tbody>
              ${f.top.map((p) => `<tr>
                <td class="g-name">${p.name}${p.ticker ? ` <span class="tick">${p.ticker}</span>` : ""}</td>
                <td>$${(p.value / 1e9).toFixed(2)}B</td>
                <td class="muted">${p.weight}%</td>
              </tr>`).join("")}
            </tbody></table>
          </div>
          <div>
            <h4 class="sub-h">${t("holdings.changes")}</h4>
            <table class="data compact"><tbody>
              ${f.changes.map((c) => `<tr>
                <td class="g-name">${c.name}${c.ticker ? ` <span class="tick">${c.ticker}</span>` : ""}</td>
                <td><span class="act act-${c.action}">${t("holdings." + c.action)}</span></td>
                <td class="${clsOf(c.dval)}">${c.dval > 0 ? "+" : ""}${c.dval}M</td>
              </tr>`).join("")}
            </tbody></table>
          </div>
        </div>
        <h4 class="sub-h">${t("holdings.mix")}</h4>
        <div class="mix">${f.sectors.map((s) => `
          <div class="bar-row wide">
            <span class="b-name wide">${sectorName(s.name)}</span>
            <div class="b-track"><i style="width:${s.pct}%;background:var(--navy)"></i></div>
            <span class="b-val">${s.pct}%</span>
          </div>`).join("")}</div>
        <p class="note">${t("holdings.note")}</p>
      </section>`;
  }

  /* ---------------------------------------------------------------- research */
  /* ---------------------------------------------------------------- drawdown paths */
  /* x is trading days since the peak, not calendar time: every past fall is
     stacked on the same clock, so "day 33" means the same thing in 1929 and now. */

  function panicMY(d) {
    try {
      return new Intl.DateTimeFormat(loc, { month: "short", year: "numeric", timeZone: "UTC" })
        .format(new Date(d + "T00:00:00Z"));
    } catch (e) { return d.slice(0, 7); }
  }

  function panicDate(d) {
    try {
      return new Intl.DateTimeFormat(loc, { month: "short", day: "numeric", year: "numeric",
        timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
    } catch (e) { return d; }
  }

  function renderPanic() {
    const box = $("#panic-stats");
    if (!box || !PANIC || !PANIC.markets || !PANIC.markets.length) return;
    /* #/research?m=ndx deep-links a market, so a specific chart can be shared */
    const qs = (location.hash.split("?")[1] || "");
    const want = /(?:^|&)m=([a-z]+)/.exec(qs);
    if (want && PANIC.markets.some((m) => m.k === want[1])) panicKey = want[1];
    const tabs = $("#panic-tabs");
    tabs.innerHTML = PANIC.markets.map((m) =>
      `<button class="chip${m.k === panicKey ? " active" : ""}" data-k="${m.k}">${esc(m.name)}</button>`
    ).join("");
    tabs.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => { panicKey = b.dataset.k; renderPanic(); });
    });
    paintPanic();
  }

  function paintPanic() {
    const mk = PANIC.markets.find((m) => m.k === panicKey) || PANIC.markets[0];
    const st = mk.stats, cur = mk.current, C = chartInk();
    const blue = C.dark ? "#6aa9e9" : "#1f5c99";
    const navy = C.dark ? "#8ab6e0" : "#17324d";
    const amber = C.dark ? "#e0b04a" : "#b07d1e";
    const ofFalls = t("panic.ofFalls", { n: st.n });

    const cards = [];
    if (cur) {
      cards.push([t("panic.card.now"), pctS(cur.depth, 1),
        t("panic.card.highOn", { d: panicDate(cur.peak) }), C.bear]);
      cards.push([t("panic.card.since"), String(cur.days),
        t("panic.sessions"), navy]);
    }
    cards.push([t("panic.card.median"), pctS(st.medDepth, 1),
      t("panic.medianSub", { n: st.medDays }), C.bear]);
    cards.push([t("panic.card.worst20"), st.worst20 + " / " + st.n, ofFalls, amber]);
    cards.push([t("panic.card.bottomed", { n: st.nowDays }),
      st.bottomedBy + " / " + st.n, ofFalls, C.bull]);

    $("#panic-stats").innerHTML = cards.map(([k, v, sub, bar]) =>
      `<div class="pstat" style="--bar:${bar}"><span class="k">${esc(k)}</span>` +
      `<span class="v">${v}</span><span class="s">${sub}</span></div>`).join("");

    /* ---- chart */
    const maxDay = PANIC.maxDay || 150;
    const W = 1000, H = 392;
    const m = { l: 50, r: 104, t: 20, b: 38 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const yTop = 2, yBot = -40;
    const X = (d) => m.l + Math.min(d, maxDay) / maxDay * pw;
    const Y = (v) => m.t + (yTop - v) / (yTop - yBot) * ph;
    const pathD = (p, stop) => {
      let d = "";
      for (let i = 0; i < p.length; i++) {
        if (stop != null && p[i][0] > stop) break;
        d += (i ? "L" : "M") + X(p[i][0]).toFixed(1) + "," + Y(p[i][1]).toFixed(1);
      }
      return d;
    };

    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(mk.name)}">`;
    [0, -10, -20, -30, -40].forEach((v) => {
      const y = Y(v);
      s += `<line x1="${m.l}" y1="${y.toFixed(1)}" x2="${W - m.r}" y2="${y.toFixed(1)}" stroke="${C.grid}" stroke-width="1"/>`;
      s += `<text x="${m.l - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10.5" fill="${C.axis}">${v}%</text>`;
    });
    s += `<text x="${W - m.r + 10}" y="${(Y(-10) + 3.5).toFixed(1)}" font-size="10" fill="${C.axis}">${esc(t("panic.correction"))}</text>`;
    s += `<text x="${W - m.r + 10}" y="${(Y(-20) + 3.5).toFixed(1)}" font-size="10" fill="${C.axis}">${esc(t("panic.bear"))}</text>`;
    [0, 25, 50, 75, 100, 125, 150].forEach((d) => {
      if (d > maxDay) return;
      s += `<text x="${X(d).toFixed(1)}" y="${H - 16}" text-anchor="middle" font-size="10.5" fill="${C.axis}">${d}</text>`;
    });
    s += `<text x="${(m.l + pw / 2).toFixed(0)}" y="${H - 2}" text-anchor="middle" font-size="10.5" fill="${C.axis}">${esc(t("panic.xaxis"))}</text>`;
    s += `<defs><clipPath id="pclip"><rect x="${m.l}" y="${m.t - 6}" width="${pw}" height="${ph + 12}"/></clipPath></defs>`;

    /* stop each past line a little past its own low: the long crawl back to the
       old high is the least informative part and turns the plot into a hairball */
    s += `<g clip-path="url(#pclip)" fill="none" stroke="${C.axis}" stroke-width="1" opacity=".26">`;
    mk.past.forEach((e) => { s += `<path d="${pathD(e.path, e.days + 12)}"/>`; });
    s += "</g>";

    mk.past.forEach((e) => {
      if (e.days > maxDay || e.depth < yBot) return;
      s += `<circle cx="${X(e.days).toFixed(1)}" cy="${Y(e.depth).toFixed(1)}" r="3.1" fill="${C.halo}" ` +
        `stroke="${C.axis}" stroke-width="1.2" opacity=".8"/>`;
    });

    /* label the deepest visible falls plus the two most recent: enough to orient
       the eye without turning the plot into a word cloud */
    const visible = mk.past.filter((e) => e.days <= maxDay && e.depth >= yBot);
    const picks = [];
    visible.slice().sort((a, b) => a.depth - b.depth).slice(0, 3).forEach((e) => picks.push(e));
    visible.slice(-2).forEach((e) => { if (picks.indexOf(e) < 0) picks.push(e); });
    const placed = [];
    picks.forEach((e) => {
      if (e.days > maxDay || e.depth < yBot) return;
      const x = X(e.days) + 7, y0 = Y(e.depth) + 3.5;
      let y = y0;
      for (let k = 0; k < 5; k++) {
        if (!placed.some((p) => Math.abs(p.x - x) < 78 && Math.abs(p.y - y) < 12)) break;
        y += (k % 2 ? -1 : 1) * 13;
      }
      placed.push({ x: x, y: y });
      s += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="10.5" fill="${C.axis}">${esc(panicMY(e.low))}</text>`;
    });

    if (cur && cur.path.length) {
      s += `<path d="${pathD(cur.path)}" fill="none" stroke="${blue}" stroke-width="2.2" ` +
        `stroke-linejoin="round" stroke-linecap="round"/>`;
      const ld = cur.path[cur.path.length - 1];
      const cx = X(ld[0]), cy = Y(ld[1]);
      s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.6" fill="${blue}" ` +
        `stroke="${C.halo}" stroke-width="1.5"/>`;
      const label = t("panic.now") + " " + pctS(ld[1], 1) + ", " +
        t("panic.dayN", { n: cur.days });
      const flip = cx > m.l + pw * 0.6;
      s += `<text x="${(cx + (flip ? -10 : 10)).toFixed(1)}" y="${(cy + 4).toFixed(1)}" ` +
        `text-anchor="${flip ? "end" : "start"}" font-size="11.5" font-weight="650" fill="${blue}">${esc(label)}</text>`;
    }
    s += "</svg>";
    $("#panic-chart").innerHTML = s;

    $("#panic-legend").innerHTML =
      `<span><i style="border-color:${blue}"></i>${esc(t("panic.now"))}</span>` +
      `<span><i style="border-color:${C.axis};opacity:.6"></i>${esc(t("panic.legend.past", { n: st.n }))}</span>` +
      `<span><span class="dot" style="border-color:${C.axis}"></span>${esc(t("panic.legend.low"))}</span>`;

    const extra = (st.deeperNow != null && cur)
      ? " " + t("panic.deeper", { d: st.nowDays, a: st.deeperNow, b: st.n }) : "";
    $("#panic-note").textContent = t("panic.note", { n: st.n, from: mk.from.slice(0, 4) }) + extra;
  }

  function renderResearch() {
    if (!RESEARCH) return;
    renderPanic();
    const sel = $("#base-select");
    sel.innerHTML = RESEARCH.base.map((b, i) => {
      const ind = BY_ID[b.id];
      return `<option value="${i}">${ind ? indName(ind) : b.id}</option>`;
    }).join("");
    sel.addEventListener("change", () => { baseIdx = +sel.value; paintBase(); });
    paintBase();
    /* the registry below must be the same episode set the chart draws, otherwise
       the table and the plot disagree on how many falls there have been */
    const pmk = PANIC && PANIC.markets ? (PANIC.markets.find((m) => m.k === "spx") || PANIC.markets[0]) : null;
    if (pmk) {
      const rows = pmk.past.slice().reverse().map((e) => ({
        peak: e.peak, low: e.low, depth: e.depth, days: e.days, rec: e.rec, now: false
      }));
      if (pmk.current) {
        rows.unshift({ peak: pmk.current.peak, low: pmk.current.low, depth: pmk.current.depth,
          days: pmk.current.days, rec: null, now: true });
      }
      $("#dd-list").innerHTML = `<table class="data">
        <thead><tr><th>${t("research.peak")}</th><th>${t("research.trough")}</th><th>${t("research.depth")}</th>
        <th>${t("research.days")}</th><th>${t("research.recover")}</th></tr></thead>
        <tbody>${rows.map((d) => `<tr>
          <td>${d.peak}</td><td>${d.low}</td>
          <td class="down">${d.depth.toFixed(1)}%</td>
          <td>${d.days}</td>
          <td>${d.rec == null ? (d.now ? t("research.ongoing") : "—") : d.rec + " " + t("research.d")}</td>
        </tr>`).join("")}</tbody></table>`;
    } else {
      $("#dd-list").innerHTML = `<table class="data">
        <thead><tr><th>${t("research.peak")}</th><th>${t("research.trough")}</th><th>${t("research.depth")}</th>
        <th>${t("research.days")}</th><th>${t("research.recover")}</th></tr></thead>
        <tbody>${RESEARCH.drawdowns.slice().reverse().map((d) => `<tr>
          <td>${d.peak}</td><td>${d.trough}</td>
          <td class="down">${d.depth.toFixed(1)}%</td>
          <td>${d.days}</td>
          <td>${d.recover_days == null ? "—" : d.recover_days + " " + t("research.d")}</td>
        </tr>`).join("")}</tbody></table>`;
    }

    const mx = Math.max(...RESEARCH.seasonality.map((s) => Math.abs(s.avg || 0)));
    $("#season").innerHTML = `<div class="season">${RESEARCH.seasonality.map((s) => `
      <div class="season-col">
        <div class="s-bar-wrap"><i class="${s.avg >= 0 ? "pos" : "neg"}"
          style="height:${Math.abs(s.avg) / mx * 46 + 2}px"></i></div>
        <div class="s-avg ${clsOf(s.avg)}">${s.avg == null ? "—" : s.avg.toFixed(1)}</div>
        <div class="s-m">${s.m}</div>
        <div class="s-win">${s.win == null ? "" : s.win + "%"}</div>
      </div>`).join("")}</div>`;
  }

  function paintBase() {
    const b = RESEARCH.base[baseIdx];
    if (!b) return;
    const ind = BY_ID[b.id];
    const cur = ind ? ind.latest.value : null;
    const fmtB = (x) => (x == null ? "—" : x.toFixed(1));
    $("#base-table").innerHTML = `<table class="data base">
      <thead><tr><th>${t("research.bucket")}</th><th>N</th>
      <th>1M</th><th>3M</th><th>6M</th><th>12M</th></tr></thead>
      <tbody>${b.buckets.map((k) => {
        const hit = cur != null && (k.i === 0 ? cur < k.hi : k.i === 9 ? cur >= k.lo : cur >= k.lo && cur < k.hi);
        const cell = (f) => f ? `<span class="${clsOf(f.med)}">${pctS(f.med, 1)}</span> <small>${f.win}%</small>` : "—";
        return `<tr class="${hit ? "hit" : ""}">
          <td>${k.lo == null ? "≤ " + fmtB(k.hi) : k.hi == null ? "≥ " + fmtB(k.lo) : fmtB(k.lo) + " – " + fmtB(k.hi)}</td>
          <td class="muted">${k.n}</td>
          <td>${cell(k.fwd["1m"])}</td><td>${cell(k.fwd["3m"])}</td>
          <td>${cell(k.fwd["6m"])}</td><td>${cell(k.fwd["12m"])}</td>
        </tr>`;
      }).join("")}</tbody></table>`;
  }

  /* ---------------------------------------------------------------- treemap */
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

  /* Rough advance width: CJK glyphs are about 1em, latin about 0.55em. */
  const CJK = /[\u3400-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef]/;
  const charW = (ch, fs) => (CJK.test(ch) ? fs : fs * 0.6);
  const textW = (str, fs) => {
    let w = 0;
    for (const ch of String(str)) w += charW(ch, fs);
    return w;
  };
  const fitText = (str, fs, maxW) => {
    str = String(str == null ? "" : str);
    if (textW(str, fs) <= maxW) return str;
    const ellW = charW("\u2026", fs);
    let out = "", w = 0;
    for (const ch of str) {
      const cw = charW(ch, fs);
      if (w + cw + ellW > maxW) break;
      out += ch; w += cw;
    }
    return out + "\u2026";
  };

  function treemapFill(v) {
    if (v == null) return chartInk().grid;
    const a = Math.min(0.86, 0.16 + Math.abs(v) / 10 * 0.62);
    return v >= 0 ? "rgba(15,122,90," + a.toFixed(2) + ")" : "rgba(192,43,33," + a.toFixed(2) + ")";
  }

  /* Squarified treemap: lays out `value` as area inside a W x H box. */
  function squarify(items, x0, y0, w0, h0) {
    const out = [];
    let rest = items.map((it) => Object.assign({}, it, { area: Math.max(1e-6, it.value) }));
    const total = rest.reduce((a, b) => a + b.area, 0);
    if (!total || w0 <= 0 || h0 <= 0) return out;
    const scale = (w0 * h0) / total;
    rest.forEach((r) => { r.area *= scale; });
    const worst = (row, len) => {
      const s = row.reduce((a, b) => a + b.area, 0);
      const mx = Math.max.apply(null, row.map((r) => r.area));
      const mn = Math.min.apply(null, row.map((r) => r.area));
      const l2 = len * len, s2 = s * s;
      return Math.max((l2 * mx) / s2, s2 / (l2 * mn));
    };
    let rect = { x: x0, y: y0, w: w0, h: h0 };
    let guard = 0;
    while (rest.length && rect.w > 0.5 && rect.h > 0.5 && guard++ < 400) {
      const short = Math.min(rect.w, rect.h);
      let row = [rest[0]];
      let best = worst(row, short);
      let i = 1;
      while (i < rest.length) {
        const cand = row.concat([rest[i]]);
        const wv = worst(cand, short);
        if (wv > best) break;
        row = cand; best = wv; i++;
      }
      const rsum = row.reduce((a, b) => a + b.area, 0);
      let cx = rect.x, cy = rect.y;
      if (rect.w >= rect.h) {
        const rw = rsum / rect.h;
        row.forEach((r) => {
          const rh = r.area / rw;
          out.push(Object.assign({}, r, { x: cx, y: cy, w: rw, h: rh }));
          cy += rh;
        });
        rect = { x: rect.x + rw, y: rect.y, w: rect.w - rw, h: rect.h };
      } else {
        const rh = rsum / rect.w;
        row.forEach((r) => {
          const rw = r.area / rh;
          out.push(Object.assign({}, r, { x: cx, y: cy, w: rw, h: rh }));
          cx += rw;
        });
        rect = { x: rect.x, y: rect.y + rh, w: rect.w, h: rect.h - rh };
      }
      rest = rest.slice(row.length);
    }
    return out;
  }

  let tmSeq = 0;

  function treemapSVG(items, opts) {
    opts = opts || {};
    const W = opts.W || 900, H = opts.H || 260;
    const uid = "tm" + (++tmSeq);
    const sorted = items.slice().sort((a, b) => b.value - a.value);
    const boxes = squarify(sorted, 0, 0, W, H);

    /* Clip text to its own rectangle so labels can never bleed into neighbours,
       whatever the real font metrics turn out to be. */
    let defs = "";
    boxes.forEach((b, i) => {
      defs += '<clipPath id="' + uid + "c" + i + '"><rect x="' + b.x.toFixed(1) +
        '" y="' + b.y.toFixed(1) + '" width="' + Math.max(0, b.w).toFixed(1) +
        '" height="' + Math.max(0, b.h).toFixed(1) + '"/></clipPath>';
    });

    let s = '<svg viewBox="0 0 ' + W + " " + H + '" class="tm" role="img" aria-label="' +
      esc(opts.label || "treemap") + '">';
    s += "<defs>" + defs + "</defs>";

    boxes.forEach((b, i) => {
      const fill = opts.fill ? opts.fill(b) : "#17324d";
      const tc = opts.textColor ? opts.textColor(b) : "#fff";
      s += '<rect x="' + b.x.toFixed(1) + '" y="' + b.y.toFixed(1) +
        '" width="' + Math.max(0, b.w - 1.5).toFixed(1) +
        '" height="' + Math.max(0, b.h - 1.5).toFixed(1) + '" rx="3" fill="' + fill + '">' +
        "<title>" + esc(b.tip || b.name) + "</title></rect>";

      const maxL0 = Math.max(1, Math.floor((b.h - 6) / 13));
      const maxL = b.w < 66 ? 1 : maxL0;
      const L = ((opts.label ? opts.label(b) : [b.name]) || []).slice(0, maxL);
      if (b.w > 34 && b.h > 18 && L.length) {
        const fs = Math.min(12.5, Math.max(8.5, Math.min(b.w / 9, b.h / (L.length + 0.7))));
        const maxW = Math.max(8, b.w - 11);
        let g = '<g clip-path="url(#' + uid + "c" + i + ')">';
        L.forEach((ln, k) => {
          const y = b.y + b.h / 2 + (k - (L.length - 1) / 2) * (fs + 2.5) + fs * 0.34;
          g += '<text x="' + (b.x + 5).toFixed(1) + '" y="' + y.toFixed(1) +
            '" font-size="' + fs.toFixed(1) + '" fill="' + tc +
            '" font-weight="' + (k === 0 ? 600 : 500) + '">' +
            esc(fitText(ln, fs, maxW)) + "</text>";
        });
        s += g + "</g>";
      }
    });
    s += "</svg>";
    return s;
  }

  /* ---------------------------------------------------------------- market modal */
  function marketSeriesFor(m, key) {
    const yrs = { "1Y": 1, "3Y": 3, "5Y": 5, "MAX": 0 }[key] || 0;
    if (!yrs || !m.series) return m.series;
    const last = m.series[m.series.length - 1][0];
    const cut = dateCutoff(last, Math.round(yrs * 365));
    const f = m.series.filter((q) => q[0] >= cut);
    return f.length > 1 ? f : m.series.slice(-260);
  }

  function drawMarketChart(m, dec) {
    const host = $("#chart");
    if (!host) return;
    const pts = marketSeriesFor(m, state.marketRange);
    const pseudo = { id: m.id, name: m.name, dec: dec, tone: (m.ret.m || 0) > 0 ? 1 : -1 };
    if (pts && pts.length > 1) drawChart(host, pts, pseudo, { height: 300 });
    else host.innerHTML = '<div class="chart-empty">' + t("modal.error") + "</div>";
  }

  function openMarketModal(m, kind) {
    const isFx = kind === "fx";
    const title = isFx ? m.name : marketName(m) + " · " + m.index;
    state.current = null;
    state.market = m;
    state.marketKind = kind;
    $("#modal").hidden = false;
    document.body.style.overflow = "hidden";
    $("#btnFull").style.display = "none";
    $("#sheetTitle").textContent = title;
    $("#sheetMeta").innerHTML = "<span>" + esc(m.symbol) + "</span><span>" + esc(m.date) + "</span>" +
      (isFx ? "" : "<span>" + (m.above200 ? t("global.above") : t("global.below")) + "</span>");
    const dec = isFx ? 4 : (m.px >= 1000 ? 0 : 2);
    $("#sheetBody").innerHTML =
      '<div class="sheet-top">' +
        '<div class="sheet-val">' + m.px.toFixed(dec) + "<small></small></div>" +
        '<div class="sheet-chg">' +
          '<span class="' + clsOf(m.ret.d) + '"><em>1D</em>' + pctS(m.ret.d, 2) + "</span>" +
          '<span class="' + clsOf(m.ret.w) + '"><em>1W</em>' + pctS(m.ret.w, 1) + "</span>" +
          '<span class="' + clsOf(m.ret.m) + '"><em>1M</em>' + pctS(m.ret.m, 1) + "</span>" +
          '<span class="' + clsOf(m.ret.ytd) + '"><em>YTD</em>' + pctS(m.ret.ytd, 1) + "</span>" +
        "</div>" +
        '<div class="ranges" id="mkt-ranges"></div>' +
      "</div>" +
      '<div class="chart-box" id="chart"></div>' +
      '<div class="sheet-foot"><span>' + t("modal.source") + ": Yahoo Finance · " +
        esc(m.symbol) + "</span><span>" + t("global.note") + "</span></div>";

    const keys = ["1Y", "3Y", "5Y", "MAX"];
    const rb = $("#mkt-ranges");
    rb.innerHTML = keys.map((k) => '<button class="range-btn' +
      (k === state.marketRange ? " active" : "") + '" data-r="' + k + '">' + k + "</button>").join("");
    rb.querySelectorAll(".range-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.marketRange = btn.dataset.r;
        rb.querySelectorAll(".range-btn").forEach((x) => x.classList.remove("active"));
        btn.classList.add("active");
        drawMarketChart(m, dec);
      });
    });
    drawMarketChart(m, dec);
  }

  /* ---------------------------------------------------------------- sector treemap */
  function renderSectorMap() {
    const host = $("#sec-map");
    if (!host || !SECTORS) return;
    const items = SECTORS.sectors.map((x) => ({
      name: sectorName(x.name), etf: x.etf,
      value: Math.max(1, x.members || 1), pct: x.ret.m
    }));
    host.innerHTML = treemapSVG(items, {
      W: 900, H: 250, label: t("sectors.map"),
      fill: (b) => treemapFill(b.pct),
      textColor: (b) => (Math.abs(b.pct || 0) > 3 ? "#fff" : (isDark() ? "#e7eef6" : "#1b2430")),
      tip: (b) => b.name + " " + pctS(b.pct, 1),
      label: (b) => [b.etf, b.name, pctS(b.pct, 1)]
    });
  }

  /* ---------------------------------------------------------------- holdings charts */
  function holdingsTreemap(f) {
    const items = (f.top || []).map((p) => ({
      name: p.name, ticker: p.ticker, value: Math.max(1, p.value), weight: p.weight
    }));
    if (!items.length) return "";
    const mx = Math.max.apply(null, items.map((i) => i.weight)) || 1;
    return treemapSVG(items, {
      W: 900, H: 230, label: t("holdings.dist"),
      fill: (b) => "rgba(23,50,77," + (0.22 + 0.62 * (b.weight / mx)).toFixed(2) + ")",
      textColor: (b) => (b.weight / mx > 0.5 ? "#fff" : (isDark() ? "#e7eef6" : "#10151d")),
      tip: (b) => b.name + " $" + (b.value / 1e9).toFixed(2) + "B",
      label: (b) => [b.ticker || b.name, "$" + (b.value / 1e9).toFixed(1) + "B", b.weight + "%"]
    });
  }

  function aumTrendSVG(trend) {
    const pts = (trend || []).filter((d) => d.v > 0);
    if (pts.length < 2) return "";
    const W = 900, H = 118, m = { l: 46, r: 14, t: 14, b: 24 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const vs = pts.map((d) => d.v);
    let lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);
    const pad = (hi - lo) * 0.18 || 1;
    lo -= pad; hi += pad;
    const X = (i) => m.l + (i * pw) / (pts.length - 1);
    const Y = (v) => m.t + ph - ((v - lo) / (hi - lo)) * ph;
    const A = chartInk();
    let s = '<svg viewBox="0 0 ' + W + " " + H + '" class="aum" role="img" aria-label="AUM trend">';
    let d = "";
    pts.forEach((p, i) => { d += (i ? "L" : "M") + X(i).toFixed(1) + "," + Y(p.v).toFixed(1); });
    s += '<path d="' + d + "L" + X(pts.length - 1).toFixed(1) + "," + (m.t + ph) +
      " L" + m.l + "," + (m.t + ph) + ' Z" fill="' + A.ink + '" fill-opacity=".08"/>';
    s += '<path d="' + d + '" fill="none" stroke="' + A.ink + '" stroke-width="1.8"/>';
    pts.forEach((p, i) => {
      s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(p.v).toFixed(1) + '" r="3.4" fill="' + A.ink + '"/>';
      const anc = i === 0 ? "start" : (i === pts.length - 1 ? "end" : "middle");
      s += '<text x="' + X(i).toFixed(1) + '" y="' + (Y(p.v) - 9).toFixed(1) +
        '" text-anchor="' + anc + '" font-size="10" fill="' + A.legend + '">$' + p.v.toFixed(0) + "B</text>";
      s += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 7).toFixed(1) +
        '" text-anchor="' + anc + '" font-size="10" fill="' + A.axis + '">' + esc(p.q) + "</text>";
    });
    s += "</svg>";
    return s;
  }

  /* ---------------------------------------------------------------- fear & greed */
  const CRYPTO = window.SIGNALYST_CRYPTO || null;
  const FNG_RANGES = [["1Y", 365], ["3Y", 1095], ["5Y", 1825], ["10Y", 3650], ["MAX", 0]];
  const FNG_COLOR = {
    extreme_fear: "#c02b21", fear: "#d9722f", neutral: "#b0992f",
    greed: "#5b9e3f", extreme_greed: "#0f7a5a"
  };
  let fngRange = "1Y";

  function fngLabel(v) {
    if (v == null) return "—";
    if (v < 25) return t("fng.extreme_fear");
    if (v < 45) return t("fng.fear");
    if (v < 55) return t("fng.neutral");
    if (v < 75) return t("fng.greed");
    return t("fng.extreme_greed");
  }

  function fngGaugeSVG(v) {
    const W = 270, H = 208, cx = 135, cy = 132, r = 100;
    const bands = [[0, 24, "extreme_fear"], [25, 44, "fear"], [45, 54, "neutral"],
                   [55, 74, "greed"], [75, 100, "extreme_greed"]];
    const ang = (x) => Math.PI * (1 - Math.max(0, Math.min(100, x)) / 100);
    const pt = (a) => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
    const G = chartInk();
    let s = '<svg viewBox="0 0 ' + W + " " + H + '" class="fng-g" role="img" aria-label="Fear and Greed">';
    bands.forEach((b) => {
      const p0 = pt(ang(b[1])), p1 = pt(ang(b[0]));
      s += '<path d="M' + p0[0].toFixed(1) + "," + p0[1].toFixed(1) +
        " A" + r + "," + r + " 0 0 0 " + p1[0].toFixed(1) + "," + p1[1].toFixed(1) +
        '" fill="none" stroke="' + FNG_COLOR[b[2]] + '" stroke-width="15" opacity=".9"/>';
    });
    const a = ang(v == null ? 50 : v);
    const nx = cx + (r - 18) * Math.cos(a), ny = cy - (r - 18) * Math.sin(a);
    s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + nx.toFixed(1) + '" y2="' + ny.toFixed(1) +
      '" stroke="' + G.ink + '" stroke-width="3.2" stroke-linecap="round"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="5.5" fill="' + G.ink + '"/>';
    s += '<text x="' + cx + '" y="' + (cy + 46) + '" text-anchor="middle" font-size="32"' +
      ' font-weight="700" fill="' + G.ink + '">' + (v == null ? "—" : v) + "</text>";
    s += '<text x="' + cx + '" y="' + (cy + 68) + '" text-anchor="middle" font-size="12"' +
      ' fill="' + G.axis + '">' + esc(fngLabel(v)) + "</text>";
    s += '<text x="10" y="' + (cy + 16) + '" font-size="10" fill="' + G.axis + '">0</text>';
    s += '<text x="' + (W - 10) + '" y="' + (cy + 16) + '" text-anchor="end" font-size="10" fill="' + G.axis + '">100</text>';
    s += "</svg>";
    return s;
  }

  function dateCutoff(lastDate, days) {
    const ms = Date.parse(lastDate + "T00:00:00Z") - days * 86400000;
    return new Date(ms).toISOString().slice(0, 10);
  }

  function paintFngChart() {
    if (!CRYPTO) return;
    const days = (FNG_RANGES.find((r) => r[0] === fngRange) || FNG_RANGES[0])[1];
    let fpts = CRYPTO.fng_series, bpts = CRYPTO.btc_series;
    if (days) {
      const cut = dateCutoff(fpts[fpts.length - 1][0], days);
      fpts = fpts.filter((p) => p[0] >= cut);
      bpts = bpts.filter((p) => p[0] >= cut);
      if (fpts.length < 2) fpts = CRYPTO.fng_series.slice(-30);
      if (bpts.length < 2) bpts = CRYPTO.btc_series.slice(-30);
    }
    const fngInd = { id: "crypto_fng", name: t("crypto.fng"), dec: 0, tone: 0 };
    const btcInd = { id: "btc", name: "BTC (USD)", dec: 0, tone: 1 };
    drawChart($("#fng-chart"), fpts, fngInd,
      { height: 300, comparePts: bpts, compareInd: btcInd, noWatermark: true });
  }

  function renderFng() {
    const host = $("#fng-panel");
    if (!CRYPTO || !host) return;
    host.hidden = false;
    $("#fng-date").textContent = CRYPTO.latest.date;
    $("#fng-gauge").innerHTML = fngGaugeSVG(CRYPTO.latest.value);
    const mx = Math.max.apply(null, CRYPTO.regimes.map((r) => r.pct)) || 1;
    $("#fng-regimes").innerHTML = CRYPTO.regimes.map((r) =>
      '<div class="rg-row">' +
        '<span class="rg-name">' + esc(t("fng." + r.key)) + "</span>" +
        '<div class="rg-track"><i style="width:' + (r.pct / mx * 100).toFixed(1) +
          "%;background:" + FNG_COLOR[r.key] + '"></i></div>' +
        '<span class="rg-days">' + r.days + " " + esc(t("fng.days")) + "</span>" +
        '<span class="rg-pct">' + r.pct.toFixed(2) + "%</span>" +
      "</div>").join("") +
      '<div class="rg-row total"><span class="rg-name">' + esc(t("fng.total")) + "</span>" +
      '<span class="rg-pct" style="grid-column:3/5">' + CRYPTO.total_days + " " +
      esc(t("fng.days")) + "</span></div>";
    const rb = $("#fng-ranges");
    rb.innerHTML = FNG_RANGES.map((r) =>
      '<button class="range-btn' + (r[0] === fngRange ? " active" : "") +
      '" data-k="' + r[0] + '">' + esc(t("fng.r." + r[0])) + "</button>").join("");
    rb.querySelectorAll(".range-btn").forEach((b) => {
      b.addEventListener("click", () => {
        fngRange = b.dataset.k;
        rb.querySelectorAll(".range-btn").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        paintFngChart();
      });
    });
    paintFngChart();
  }

  /* ---------------------------------------------------------------- screener */
  const SCR = window.SIGNALYST_SCREENER || null;
  const EXTRA = window.SIGNALYST_EXTRA || null;
  /* One deduplicated pool: individual stocks, mainstream ETFs and the Reddit
     top-100 share a ticker key. ETFs bring their own full metric row (same
     shape as a stock row, so every screen and the detail modal just work);
     a Reddit mention only adds a tag to an existing row instead of duplicating
     it. Only ~130 size-verified ETFs are shipped, not Nasdaq's 5,532 ETPs. */
  const SCR_ROWS = (() => {
    const pool = (SCR ? SCR.stocks : []).slice();
    const seen = new Set(pool.map((s) => s.t));
    ((EXTRA && EXTRA.rows) || []).forEach((r) => {
      if (!seen.has(r.t)) { pool.push(r); seen.add(r.t); }
    });
    const reddit = new Set((EXTRA && EXTRA.reddit) || []);
    return pool.map((s) => {
      const g = (s.g || []).slice();
      if (reddit.has(s.t) && g.indexOf("reddit") < 0) g.push("reddit");
      return g.length === (s.g || []).length ? s : Object.assign({}, s, { g: g });
    });
  })();
  const SCR_EV = window.SIGNALYST_EVIDENCE || null;
  const SCR_KEY = "signalyst.screener";
  /* Per-stock rules are FROZEN in site/data/signal_params.js: fitted once on a
     fixed training window, never regenerated by the daily pipeline. That is
     what keeps historical markers from moving between visits. */
  const SCR_PARAMS = window.SIGNALYST_PARAMS || null;
  const PARAM_PATHS = {
    d20: "buy.d20Max", rsi: "buy.rsiMax", dd: "buy.ddMax", pos: "buy.posMax",
    lowRise: "buy.lowRise", d5: "buy.d5Min",
    rsiP: "sell.rsiP", pos52: "sell.pos52", d200: "sell.d200Min",
    exRsi: "sell.exhRsi", exDD: "sell.exhDD", sellD5: "sell.d5Max"
  };
  function setPath(obj, path, v) {
    const p = path.split(".");
    let o = obj;
    for (let i = 0; i < p.length - 1; i++) o = o[p[i]];
    o[p[p.length - 1]] = v;
  }
  function cfgFor(t) {
    const cfg = JSON.parse(JSON.stringify(SCR_DEFAULTS));
    cfg.cooldown = 10;
    if (SCR_PARAMS) {
      const rec = t ? SCR_PARAMS.stocks[t] : null;
      const name = rec ? SCR_PARAMS.preset_names[rec[0]] : SCR_PARAMS.defaults.preset;
      const p = SCR_PARAMS.presets[name];
      if (p) {
        Object.keys(PARAM_PATHS).forEach((k) => {
          const v = (k in p.buy ? p.buy[k] : p.sell[k]);
          if (v != null) setPath(cfg, PARAM_PATHS[k], v);
        });
        cfg.cooldown = rec ? rec[1] : (p.cooldown || 10);
      }
    }
    // thresholds the user edited in this browser still take precedence
    SCR_DEFS.forEach((d) => { if (scrDirty([d.k])) setPath(cfg, d.k, scrGet(d.k)); });
    return cfg;
  }
  let scrActive = null;
  const L2 = (zh, en) => (loc === "zh-CN" || loc === "zh-TW" ? zh : en);

  /* Every adjustable threshold. A buy is a setup plus a turn confirmation;
     a sell is an overheat/exhaustion setup plus a turn down. */
  const SCR_DEFS = [
    { tab: "buy", k: "buy.d20Max", zh: "距 20 日线 ≤ %", en: "Below 20DMA ≤ %", min: -25, max: 0, step: 0.5 },
    { tab: "buy", k: "buy.rsiMax", zh: "RSI ≤", en: "RSI ≤", min: 10, max: 60, step: 1 },
    { tab: "buy", k: "buy.ddMax", zh: "距 52 周高点 ≤ %", en: "From 52w high ≤ %", min: -70, max: -5, step: 1 },
    { tab: "buy", k: "buy.posMax", zh: "52 周区间位置 ≤", en: "52w range ≤", min: 0, max: 70, step: 1 },
    { tab: "buy", k: "buy.lowRise", zh: "已离 20 日低点 ≥ %", en: "Off the 20d low ≥ %", min: 0, max: 15, step: 0.5 },
    { tab: "buy", k: "buy.d5Min", zh: "距 5 日线 ≥ %", en: "Above 5DMA ≥ %", min: -3, max: 5, step: 0.5 },

    { tab: "sell", k: "sell.rsiP", zh: "RSI 分位 ≥", en: "RSI percentile ≥", min: 50, max: 100, step: 1 },
    { tab: "sell", k: "sell.pos52", zh: "52 周区间位置 ≥", en: "52w range ≥", min: 50, max: 100, step: 1 },
    { tab: "sell", k: "sell.d200Min", zh: "高于 200 日线 ≥ %", en: "Above 200DMA ≥ %", min: 0, max: 80, step: 1 },
    { tab: "sell", k: "sell.exhRsi", zh: "转弱 RSI ≥", en: "Exhaustion RSI ≥", min: 40, max: 90, step: 1 },
    { tab: "sell", k: "sell.exhDD", zh: "距 52 周高点 ≤ %", en: "From 52w high ≤ %", min: -30, max: 0, step: 1 },
    { tab: "sell", k: "sell.d5Max", zh: "距 5 日线 ≤ %", en: "Below 5DMA ≤ %", min: -5, max: 3, step: 0.5 }
  ];

  const SCR_DEFAULTS = {
    buy: { d20Max: -2.5, rsiMax: 42, ddMax: -18, posMax: 30, lowRise: 3, d5Min: 0 },
    sell: { rsiP: 73, pos52: 78, d200Min: 5, exhRsi: 58, exhDD: -12, d5Max: 0 },
    gate: {},
    limit: 50
  };

  function scrLoad() {
    try {
      const raw = localStorage.getItem(SCR_KEY);
      if (raw) {
        const o = JSON.parse(raw);
        return {
          buy: Object.assign({}, SCR_DEFAULTS.buy, o.buy || {}),
          sell: Object.assign({}, SCR_DEFAULTS.sell, o.sell || {}),
          gate: Object.assign({}, SCR_DEFAULTS.gate, o.gate || {}),
          limit: o.limit || SCR_DEFAULTS.limit
        };
      }
    } catch (e) { /* ignore */ }
    return JSON.parse(JSON.stringify(SCR_DEFAULTS));
  }
  let scrCfg = scrLoad();
  let scrTab = "all";

  function scrSave() {
    try { localStorage.setItem(SCR_KEY, JSON.stringify(scrCfg)); } catch (e) { /* ignore */ }
  }
  function scrGet(path) { return path.split(".").reduce((o, k) => (o == null ? o : o[k]), scrCfg); }
  function scrSet(path, v) {
    const p = path.split(".");
    let o = scrCfg;
    for (let i = 0; i < p.length - 1; i++) o = o[p[i]];
    o[p[p.length - 1]] = v;
  }
  function scrDef(k) { return SCR_DEFS.find((d) => d.k === k) || { min: 0, max: 100, step: 1, zh: k, en: k }; }

  function scrDefaultOf(k) {
    return k.split(".").reduce((o, p) => (o == null ? o : o[p]), SCR_DEFAULTS);
  }
  function scrResetPaths(paths) {
    paths.forEach((k) => {
      const dv = scrDefaultOf(k);
      if (dv !== undefined) scrSet(k, dv);
    });
    scrSave();
  }
  /* true when any of the given paths differ from the shipped default */
  function scrDirty(paths) {
    return paths.some((k) => scrGet(k) !== scrDefaultOf(k));
  }

  const RESET_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true">' +
    '<path d="M3.2 6.4A5.2 5.2 0 1 1 3 9.4"/><path d="M3 2.9v3.7h3.7"/></svg>';

  function scrParams(tab) {
    return SCR_DEFS.filter((d) => d.tab === tab);
  }

  /* Rule definitions: weight, chip text, config paths, pass test.
     The rules describe the SETUP only; the turn confirmation is a gate, so a
     row that shows up here has already printed the confirming session. */
  function scrRules(tab) {
    const c = scrActive || scrCfg;
    if (tab === "buy") return [
      { w: 50, kind: "dip", p: ["buy.d20Max", "buy.rsiMax"],
        chip: (s) => pctS(s.d20, 1) + " " + L2("对 20 日线", "vs 20D"),
        pass: (s) => s.d20 != null && s.d20 <= c.buy.d20Max &&
          s.rsi != null && s.rsi <= c.buy.rsiMax },
      { w: 50, kind: "rev", p: ["buy.ddMax", "buy.posMax"],
        chip: (s) => "DD " + pctS(s.dd52, 1) + " · " + L2("区间 ", "range ") +
          (s.pos52 == null ? "—" : Math.round(s.pos52)),
        pass: (s) => s.dd52 != null && s.dd52 <= c.buy.ddMax &&
          s.pos52 != null && s.pos52 <= c.buy.posMax }
    ];
    return [
      { w: 50, kind: "over", p: ["sell.rsiP", "sell.pos52", "sell.d200Min"],
        chip: (s) => "RSI " + s.rsi + " · " + pctS(s.d200, 1) + " " + L2("对 200 日线", "vs 200D"),
        pass: (s) => s.rsiP != null && s.rsiP >= c.sell.rsiP &&
          s.pos52 != null && s.pos52 >= c.sell.pos52 &&
          s.d200 != null && s.d200 >= c.sell.d200Min },
      { w: 50, kind: "weak", p: ["sell.exhRsi", "sell.exhDD"],
        chip: (s) => L2("距高点 ", "from high ") + pctS(s.dd52, 1),
        pass: (s) => s.rsi != null && s.rsi >= c.sell.exhRsi &&
          s.dd52 != null && s.dd52 >= c.sell.exhDD }
    ];
  }

  /* The confirmation gate: a setup alone is not a signal — the tape has to
     turn first. This is what stops the list filling up mid-decline. */
  function scrGatePass(s, tab, ignoreRegime) {
    // daySnap() has no ticker; keep the rule set already chosen by the caller
    if (s && s.t) scrActive = cfgFor(s.t);
    const c = scrActive || scrCfg;
    if (tab === "buy") {
      if (s.chg == null || s.chg <= 0) return false;
      if (s.d5 == null || s.d5 < c.buy.d5Min) return false;
      if (s.offLow == null || s.offLow < c.buy.lowRise) return false;
      return true;
    }
    if (s.chg == null || s.chg >= 0) return false;
    if (s.d5 == null || s.d5 > c.sell.d5Max) return false;
    return true;
  }

  function scrScore(s, tab) {
    if (s && s.t) scrActive = cfgFor(s.t);
    if (tab === "all") {
      const passed = [];
      [["buy"], ["sell"]].forEach(([side]) => {
        if (!scrGatePass(s, side)) return;
        const r = scrScore(s, side);
        if (r.score >= MARKER_MIN) passed.push.apply(passed, r.passed);
      });
      return { score: passed.length ? 100 : 0, passed: passed, rules: [] };
    }
    const rules = scrRules(tab);
    let got = 0, all = 0;
    const passed = [];
    rules.forEach((r) => {
      all += r.w;
      if (r.pass(s)) { got += r.w; passed.push(r); }
    });
    return { score: all ? Math.round((got / all) * 100) : 0, passed: passed, rules: rules };
  }

  /* the signal badge: which setup produced this row */
  function sigBadge(kind, tab) {
    const map = {
      dip: ["scr.sig.dip", "up"], rev: ["scr.sig.rev", "up"],
      over: ["scr.sig.over", "down"], weak: ["scr.sig.weak", "down"]
    };
    const m = map[kind];
    if (!m) return '<span class="muted">—</span>';
    return '<span class="sig-tag ' + m[1] + '">' + esc(t(m[0])) + "</span>";
  }

  /* In the modal the score is binary now, so show the signal instead of a bar. */
  function sigStateHTML(sc, tab) {
    if (!sc || sc.score < MARKER_MIN) return '<span class="sig-none">' + esc(t("scr.sig.none")) + "</span>";
    return sc.passed.slice(0, tab === "buy" ? 2 : 1)
      .map((x) => sigBadge(x.kind, tab)).join(" ");
  }

  function scoreBarHTML(score) {
    const col = score >= 80 ? "#0f7a5a" : score >= 60 ? "#b08a1e" : "#78828f";
    return '<span class="scr-score"><span class="scr-bar"><i style="width:' + score +
      "%;background:" + col + '"></i></span>' + score + "</span>";
  }

  const SCR_GROUPS = [["all", "scr.grp.all"], ["sp500", "scr.grp.sp500"], ["ndx", "scr.grp.ndx"],
                      ["r1000", "scr.grp.r1000"], ["r2000", "scr.grp.r2000"],
                      ["etf", "scr.grp.etf"], ["reddit", "scr.grp.reddit"]];
  const GRP_BADGE = { sp500: "S&P", ndx: "NDX", etf: "ETF", reddit: "Reddit" };

  function renderScrGroups() {
    const box = $("#scr-groups");
    if (!box) return;
    // count from the merged pool so a stock in two groups is counted once
    // per group, and ETF / Reddit chips get their real numbers too
    const counts = { all: SCR_ROWS.length };
    SCR_ROWS.forEach((s) => new Set(s.g || []).forEach((g) => {
      if (g !== "all") counts[g] = (counts[g] || 0) + 1;
    }));
    box.innerHTML = SCR_GROUPS.map((g) => {
      const n = g[0] === "all" ? SCR_ROWS.length : (counts[g[0]] || 0);
      return '<button data-g="' + g[0] + '" class="' + (g[0] === state.scrGroup ? "active" : "") +
        '">' + t(g[1]) + '<em>' + n + "</em></button>";
    }).join("");
    box.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => {
        state.scrGroup = b.dataset.g;
        box.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
        renderScrEvidence();
        renderWatchStrip();
        paintScreener();
      });
    });
  }

  function renderScrSearch() {
    const inp = $("#scr-search");
    if (!inp || inp.dataset.bound) return;
    inp.dataset.bound = "1";
    const clear = $("#scr-search-clear");
    inp.value = state.scrQ;
    const sync = () => {
      state.scrQ = inp.value.trim();
      if (clear) clear.hidden = !state.scrQ;
      paintScreener();
    };
    inp.addEventListener("input", sync);
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { inp.value = ""; sync(); inp.blur(); }
    });
    if (clear) {
      clear.addEventListener("click", () => { inp.value = ""; sync(); inp.focus(); });
    }
  }

  /* ETF rows replay the same rules but have their own pooled track record;
     showing the individual-stock evidence under the ETF chip would be wrong. */
  function renderExtEvidence(box) {
    const ev = EXTRA && EXTRA.evidence;
    if (state.scrGroup === "reddit" || !ev || !ev.summary) {
      box.hidden = false;
      box.innerHTML = '<span class="scr-ev-head">' +
        t(state.scrGroup === "reddit" ? "scr.grp.reddit" : "scr.grp.etf") + '</span>' +
        '<span class="scr-ev-note">' +
        L2("沿用个股的冻结参数与买卖规则；回测口径见「全部」分组，信号仅作状态标注，不构成买卖建议。",
           "Same frozen rules as individual stocks; see the All tab for the backtest. "
           + "Signals are status labels, not recommendations.") + '</span>';
      return;
    }
    const b = ev.baseline || {};
    const num = (v) => (v == null ? "—" : (v > 0 ? "+" : "") + v.toFixed(2) + "%");
    const sides = scrTab === "all" ? ["buy", "sell"] : [scrTab];
    const rows = sides.filter((k) => ev.summary[k]).map((k) => {
      const s = ev.summary[k];
      const gap = (b.win20 != null) ? (s.win20 - b.win20) : null;
      return '<div class="scr-ev-stats">' +
        (scrTab === "all" ? '<span class="scr-ev-side">' +
          esc(t(k === "buy" ? "scr.buy" : "scr.sell")) + "</span>" : "") +
        '<span><em>' + t("scr.ev.n") + '</em><b>' + s.signals.toLocaleString() + "</b></span>" +
        '<span><em>' + L2("20 日胜率", "20d win") + '</em><b>' + s.win20 + "%</b>" +
        (gap == null ? "" : '<em> (' + L2("基准 ", "base ") + b.win20 + "%, " +
          (gap > 0 ? "+" : "") + gap.toFixed(1) + "pp)</em>") + "</span>" +
        '<span><em>' + L2("20 日中位", "20d median") + '</em><b>' + num(s.med20) + "</b></span>" +
        "</div>";
    });
    if (!rows.length) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<span class="scr-ev-head">' +
      L2("ETF 历史回测（合并口径，样本内）", "ETF backtest (pooled, in-sample)") + "</span>" +
      rows.join("") +
      '<span class="scr-ev-note">' +
      L2("把每只 ETF 的每次信号合在一起统计；按 ETF 逐个平均会把小样本放大。严格复核未发现可利用的 edge，信号仅作状态标注。",
         "Pooled across every signal; averaging per-ETF inflates small samples. "
         + "Validation found no usable edge, so marks are status labels only.") + "</span>";
  }

  function renderScrEvidence() {
    const box = $("#scr-evidence");
    if (!box) return;
    if (state.scrGroup === "etf" || state.scrGroup === "reddit") {
      renderExtEvidence(box);
      return;
    }
    const tabs = SCR_EV && SCR_EV.tabs;
    if (!tabs) { box.hidden = true; return; }
    const b = SCR_EV.baseline || {};
    const num = (v) => (v == null ? "—" : (v > 0 ? "+" : "") + v.toFixed(2) + "%");
    const seg = (label, v, base) => {
      const better = (base == null || v == null) ? 0 : (v > base ? 1 : v < base ? -1 : 0);
      const cls = better > 0 ? "up" : better < 0 ? "down" : "";
      return "<span><em>" + label + '</em><b class="' + cls + '">' + num(v) + "</b>" +
        (base == null ? "" : '<em> (' + L2("基准 ", "base ") + num(base) + ")</em>") + "</span>";
    };
    const md = (v, base) => {
      const cls = (base == null || v == null) ? "" : (v > base ? "up" : "down");
      return "<span><em>" + t("scr.ev.mdd") + '</em><b class="' + cls + '">' +
        (v == null ? "—" : v.toFixed(1) + "%") + "</b>" +
        (base == null ? "" : '<em> (' + L2("基准 ", "base ") + base.toFixed(1) + "%)</em>") +
        "</span>";
    };
    const statsOf = (ev) =>
      "<span><em>" + t("scr.ev.n") + '</em><b>' + ev.n.toLocaleString() + "</b></span>" +
      seg(t("scr.ev.a20"), ev.a20, b.a20) +
      seg(t("scr.ev.a60"), ev.a60, b.a60) +
      md(ev.mdd, b.mdd) +
      "<span><em>" + t("scr.ev.capture") + "</em><b>" +
        (ev.capture == null ? "—" : ev.capture.toFixed(0) + "%") + "</b>" +
        (ev.turns ? "<em> (" + (ev.caught || 0).toLocaleString() + "/" +
          ev.turns.toLocaleString() + ")</em>" : "") + "</span>";

    /* "all" shows both sides, otherwise the evidence would vanish from the default view */
    const sides = scrTab === "all" ? ["buy", "sell"] : [scrTab];
    const rows = sides.filter((k) => tabs[k]).map((k) =>
      '<div class="scr-ev-stats">' +
        (scrTab === "all"
          ? '<span class="scr-ev-side">' + esc(t(k === "buy" ? "scr.buy" : "scr.sell")) + "</span>"
          : "") +
        statsOf(tabs[k]) + "</div>");
    if (!rows.length) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML =
      '<span class="scr-ev-head">' + t("scr.evidence") + "</span>" + rows.join("") +
      '<span class="scr-ev-note">' +
        (scrTab === "all" ? "" : esc(t(scrTab === "sell" ? "scr.ev.sell" : "scr.ev.buy")) + " ") +
        esc(t("scr.ev.warn")) + " " + esc(t("scr.ev.note")) +
      "</span>";
  }

  /* One deduplicated universe: individual stocks, ETFs and the Reddit top-100
     share a ticker key, so SPY (Reddit + ETF) is one row, not two. ETF buy/sell
     marks are status labels - the clustered bootstrap found no usable edge. */
  let ETF_LIST = null, ETF_SIG = null, WATCH = null, EXT_LOADING = false;
  /* ~1 MB of external data is injected only when the screener page opens. */
  function ensureExtData(cb) {
    if (WATCH) { cb(); return; }
    if (EXT_LOADING) return;
    EXT_LOADING = true;
    const files = ["watchlist.js", "etf_list.js", "etf_signals.js"];
    let left = files.length;
    const done = () => {
      if (--left) return;
      WATCH = window.SIGNALYST_WATCH || null;
      ETF_LIST = window.SIGNALYST_ETFLIST || null;
      ETF_SIG = window.SIGNALYST_ETF || null;
      EXT_LOADING = false;
      cb();
    };
    files.forEach((f) => {
      const sc = document.createElement("script");
      sc.src = "data/" + f;
      sc.onload = done;
      sc.onerror = done;     // a missing file must not leave the panel stuck
      document.head.appendChild(sc);
    });
  }

  function renderWatchStrip() {
    const box = $("#scr-etf");
    if (!box) return;
    if (!WATCH) { box.hidden = true; return; }
    box.hidden = false;
    const o = WATCH.overlap || {}, s = WATCH.sources || {};
    const buys = (WATCH.etf_today || {}).buy || [];
    const sells = (WATCH.etf_today || {}).sell || [];
    const base = ETF_SIG && ETF_SIG.baseline ? ETF_SIG.baseline.win20 : null;
    const buyWin = ETF_SIG && ETF_SIG.summary && ETF_SIG.summary.buy
      ? ETF_SIG.summary.buy.win20 : null;
    const redditRows = SCR_ROWS.filter((x) => (x.g || []).includes("reddit")).length;
    const etfRows = SCR_ROWS.filter((x) => (x.g || []).includes("etf")).length;
    const listed = (ETF_LIST && ETF_LIST.listed_count) || 0;
    box.innerHTML =
      '<span class="scr-ev-head">' + L2("外部清单与信号", "External lists & signals") + '</span>' +
      '<span>' + L2("Reddit 热议 100 只，", "Reddit top 100, ") + redditRows +
        L2(" 只有行情可出信号", " with price history for signals") + '</span>' +
      '<span>' + L2("主流 ETF ", "Mainstream ETFs ") + etfRows +
        L2(" 只 · 今日买入 ", " · today buy ") + (buys.length ? buys.join(", ") : "—") +
        L2(" · 卖出 ", " · sell ") + (sells.length ? sells.join(", ") : "—") + '</span>' +
      '<span>' + L2("去重后 ", "deduped ") + (o.dedup_total || 0).toLocaleString() +
        L2(" 只（去掉 ", " · removed ") + (o.removed_duplicates || 0) +
        L2(" 个重复）", " duplicates") + '</span>' +
      '<button type="button" class="ghost-btn" id="etf-open">' +
        L2("查看清单与信号", "Open lists & signals") + '</button>' +
      '<span class="scr-ev-note">' +
        L2("Nasdaq 接口返回 ", "Nasdaq's screener returns ") + listed.toLocaleString() +
        L2(" 条「交易所交易产品」，混有 ETN、单股 2X/3X 杠杆与结构化票据；行业口径的真实美股 ETF 约 3,600–4,200 只。",
           " exchange-traded products, mixing ETNs, single-stock 2x/3x and structured notes; the industry count of real US ETFs is ~3,600-4,200.") +
        L2("本站只保留按净资产与成交量核验过的 ", " We keep only ") + etfRows +
        L2(" 只主流品种。", " size-verified mainstream funds.") +
        L2(" ETF 买入信号合并胜率 ", " ETF buy pooled win ") +
        (buyWin == null ? "—" : buyWin + "%") + L2(" vs 随机日 ", " vs random day ") +
        (base == null ? "—" : base + "%") +
        L2("；复核无可利用的 edge，信号仅作状态标注。",
           "; validation found no usable edge, marks are status labels only.") +
      '</span>';
    const btn = $("#etf-open");
    if (btn) btn.onclick = openWatchPanel;
  }

  function openWatchPanel() {
    $("#modal").hidden = false;
    document.body.style.overflow = "hidden";
    $("#btnFull").style.display = "none";
    $("#sheetTitle").textContent = L2("清单与信号（已去重）", "Lists & signals (deduped)");
    $("#sheetMeta").innerHTML = "<span>" + esc(WATCH.as_of || "") + "</span><span>" +
      (WATCH.count || 0).toLocaleString() + L2(" 只", " tickers") + "</span>";
    const tabs = [["all", L2("全部（去重）", "All (deduped)")],
                  ["reddit", L2("Reddit 100", "Reddit 100")],
                  ["etf", L2("ETF 信号", "ETF signals")]];
    $("#sheetBody").innerHTML =
      '<div class="stk-bar">' +
        '<div class="seg-tabs mini" id="watch-tabs"></div>' +
        '<label class="scr-q"><input type="search" id="watch-q" autocomplete="off" placeholder="' +
          L2("搜索代码或名称", "Search ticker or name") + '"></label>' +
        '<span class="muted" id="watch-count"></span>' +
      '</div>' +
      '<div class="table-wrap" id="watch-table"></div>' +
      '<p class="note">' +
        L2("三个来源按代码合并去重：同一只股票只占一行，来源列标明它出现在哪里。"
           + "ETF 的买入/卖出沿用个股那套规则试跑；严格复核未发现可利用的 edge，"
           + "仅作状态标注，不构成买卖建议。",
           "Sources are merged by ticker; each instrument appears once, with source badges. "
           + "ETF marks reuse the stock rule; strict validation found no usable edge, so they "
           + "are status labels, not recommendations.") +
      '</p>';
    let view = "all";
    const tb = $("#watch-tabs");
    const paintTabs = () => {
      tb.innerHTML = tabs.map((x) => '<button data-v="' + x[0] + '" class="' +
        (x[0] === view ? "active" : "") + '">' + esc(x[1]) + '</button>').join("");
      tb.querySelectorAll("button").forEach((b) => {
        b.onclick = () => { view = b.dataset.v; paintTabs(); paint(); };
      });
    };
    const badge = (src) => {
      const parts = [];
      if (src & 1) parts.push(L2("个股", "Stock"));
      if (src & 2) parts.push("ETF");
      if (src & 4) parts.push("Reddit");
      return parts.map((p) => '<em class="mb">' + esc(p) + '</em>').join("");
    };
    const sigTag = (v) => v === "b"
      ? '<span class="sig-tag up">' + L2("买入", "Buy") + '</span>'
      : v === "s" ? '<span class="sig-tag down">' + L2("卖出", "Sell") + '</span>' : "—";
    const stats = WATCH.etf_stats || {};
    const paint = () => {
      const q = (($("#watch-q") || {}).value || "").trim().toLowerCase();
      let list = (WATCH.items || []).filter((e) => !q ||
        e[0].toLowerCase().indexOf(q) >= 0 || (e[1] || "").toLowerCase().indexOf(q) >= 0);
      if (view === "reddit") {
        list = list.filter((e) => e[2] & 4)
          .sort((a, b) => (a[3] == null ? 9999 : a[3]) - (b[3] == null ? 9999 : b[3]));
      } else if (view === "etf") {
        list = list.filter((e) => e[2] & 2).sort((a, b) => {
          const sa = stats[a[0]] || {}, sb = stats[b[0]] || {};
          return (b[6] ? 1 : 0) - (a[6] ? 1 : 0) ||
            (sb.trig || 0) - (sa.trig || 0);
        });
      }
      const top = list.slice(0, 100);
      $("#watch-count").textContent = L2("显示 ", "showing ") + top.length + " / " +
        list.length.toLocaleString();
      $("#watch-table").innerHTML = '<table class="scr"><thead><tr>' +
        '<th>' + L2("代码", "Ticker") + '</th><th>' + L2("名称", "Name") + '</th>' +
        '<th>' + L2("来源", "Sources") + '</th><th>' + L2("今日信号", "Today") + '</th>' +
        '<th>' + L2("Reddit 排名", "Reddit #") + '</th><th>' + L2("提及", "Mentions") + '</th>' +
        '<th>' + L2("24h 前", "24h ago") + '</th>' +
        '<th>' + L2("ETF 20 日胜率", "ETF 20d win") + '</th>' +
        '</tr></thead><tbody>' + top.map((e) => {
          const st = stats[e[0]];
          return '<tr><td><span class="scr-tick">' + esc(e[0]) + '</span></td>' +
            '<td class="scr-name">' + esc(e[1] || "") + '</td>' +
            '<td>' + badge(e[2]) + '</td>' +
            '<td>' + sigTag(e[6]) + '</td>' +
            '<td>' + (e[3] == null ? "—" : e[3]) + '</td>' +
            '<td>' + (e[4] == null ? "—" : e[4]) + '</td>' +
            '<td>' + (e[5] == null ? "—" : e[5]) + '</td>' +
            '<td>' + (st && st.win != null ? st.win.toFixed(0) + "%" : "—") + '</td></tr>';
        }).join("") + '</tbody></table>';
    };
    const inp = $("#watch-q");
    if (inp) inp.addEventListener("input", paint);
    paintTabs();
    paint();
  }

  function renderScreener() {
    if (!SCR) return;
    const tabs = [["all", "scr.tab.all"], ["buy", "scr.buy"], ["sell", "scr.sell"]];
    const tb = $("#scr-tabs");
    tb.innerHTML = tabs.map((x) => '<button data-tab="' + x[0] + '" class="' + (x[0] === scrTab ? "active" : "") + '">' + t(x[1]) + "</button>").join("");
    tb.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => { scrTab = b.dataset.tab; renderScreener(); });
    });

    $("#scr-settings-btn").onclick = () => {
      const box = $("#scr-settings");
      box.hidden = !box.hidden;
      if (!box.hidden) renderScrParams();
    };
    renderScrParams();

    const gate2 = $("#scr-gate2-wrap");
    if (scrTab === "buy") {
      gate2.style.display = "";
      const g2 = $("#scr-gate2");
      g2.checked = !!scrCfg.gate.regime;
      g2.onchange = () => { scrCfg.gate.regime = g2.checked; scrSave(); paintScreener(); };
    } else {
      gate2.style.display = "none";
    }

    renderScrEvidence();
    ensureExtData(renderWatchStrip);

    /* the old per-tab gate no longer exists: confirmation is part of the rule */
    const gateWrap = $("#scr-gate-wrap");
    if (gateWrap) gateWrap.style.display = "none";

    const lim = $("#scr-limit");
    lim.value = String(scrCfg.limit);
    lim.onchange = () => { scrCfg.limit = +lim.value; scrSave(); paintScreener(); };

    renderScrGroups();
    renderScrSearch();
    paintScreener();
  }

  function renderScrParams() {
    const box = $("#scr-params");
    if (!box) return;
    const radios = document.querySelectorAll('input[name="scrmode"]');
    radios.forEach((r) => {
      r.checked = r.value === scrCfg.mode;
      r.onchange = () => { scrCfg.mode = r.value; scrSave(); renderScrParams(); paintScreener(); };
    });
    box.innerHTML = scrParams(scrTab).map((p) =>
      '<label class="scr-field"><span>' + esc(L2(p.zh, p.en)) + "</span>" +
      '<input type="number" data-k="' + p.k + '" min="' + p.min + '" max="' + p.max +
      '" step="' + p.step + '" value="' + scrGet(p.k) + '"></label>').join("");
    box.querySelectorAll("input").forEach((inp) => {
      inp.onchange = () => {
        const v = parseFloat(inp.value);
        if (!isNaN(v)) { scrSet(inp.dataset.k, v); scrSave(); paintScreener(); }
      };
    });
    $("#scr-reset").onclick = () => {
      scrCfg = JSON.parse(JSON.stringify(SCR_DEFAULTS));
      scrSave(); renderScrParams(); renderScreener();
    };
  }

  function scrMatch(s) {
    if (state.scrGroup !== "all" && !(s.g || []).includes(state.scrGroup)) return false;
    if (!state.scrQ) return true;
    const q = state.scrQ.toLowerCase();
    return s.t.toLowerCase().includes(q) || (s.n || "").toLowerCase().includes(q);
  }

  function grpBadges(s) {
    return (s.g || []).filter((g) => GRP_BADGE[g])
      .map((g) => '<em class="mb">' + GRP_BADGE[g] + "</em>").join("");
  }

  function paintScreener() {
    if (!SCR) return;
    const tab = scrTab;
    const rows = [];
    const looking = !!state.scrQ;
    SCR_ROWS.forEach((s) => {
      if (!scrMatch(s)) return;
      const r = scrScore(s, tab);
      // a search is a lookup, so it also returns names that fail the current screen
      if (!looking) {
        if (tab === "all") {
          if (!r.passed.length) return;    // neither side has a confirmed signal
        } else {
          if (!scrGatePass(s, tab)) return;
          if (r.score < 50) return;        // no setup, no signal
        }
      }
      rows.push({ s: s, score: r.score, passed: r.passed, rules: r.rules });
    });
    rows.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (tab === "sell") return (b.s.dd52 || 0) - (a.s.dd52 || 0);
      return (a.s.dd52 || 0) - (b.s.dd52 || 0);
    });
    // a search is an explicit request for specific names, so do not truncate it hard
    const cap = state.scrQ ? Math.max(scrCfg.limit, 200) : scrCfg.limit;
    const top = rows.slice(0, cap);

    const asof = $("#scr-asof");
    if (asof) {
      const inGroup = state.scrGroup === "all" ? SCR_ROWS.length :
        SCR_ROWS.filter((s) => (s.g || []).includes(state.scrGroup)).length;
      asof.textContent = SCR.as_of + " · " + rows.length + " / " + inGroup + " " +
        L2("只", "instruments");
    }

    if (!top.length) {
      $("#scr-table").innerHTML = '<p class="note">' + t("scr.empty") + "</p>";
      return;
    }

    $("#scr-table").innerHTML = '<table class="scr"><thead><tr>' +
      '<th class="scr-rank"></th><th>' + t("scr.col.stock") + "</th><th>" + t("scr.col.sector") + "</th>" +
      "<th>" + t("scr.col.price") + "</th><th>" + t("scr.col.chg") + "</th><th>" + t("scr.col.signal") + "</th>" +
      "<th>" + t("scr.col.signals") + "</th><th>" + t("scr.col.trend") + "</th></tr></thead><tbody>" +
      top.map((r, i) => {
        const s = r.s;
        const chips = r.passed.slice(0, 4).map((x) => '<span class="scr-chip on">' + esc(x.chip(s)) + "</span>").join("");
        return '<tr data-t="' + s.t + '">' +
          '<td class="scr-rank">' + (i + 1) + "</td>" +
          "<td><span class=\"scr-tick\">" + esc(s.t) + "</span>" + grpBadges(s) +
          '<span class="scr-name">' + esc(s.n) + "</span></td>" +
          '<td class="scr-sector">' + esc(sectorName(s.s)) + "</td>" +
          "<td>" + s.px.toFixed(2) + "</td>" +
          '<td class="' + clsOf(s.chg) + '">' + pctS(s.chg, 2) + "</td>" +
          "<td>" + r.passed.slice(0, tab === "buy" ? 2 : 1)
            .map((x) => sigBadge(x.kind, tab)).join(" ") + "</td>" +
          '<td><div class="scr-chips">' + chips + "</div></td>" +
          '<td class="scr-spark">' + sparkline(s.spark, { tone: (s.chg || 0) >= 0 ? 1 : -1 }) + "</td></tr>";
      }).join("") + "</tbody></table>";

    $("#scr-table").querySelectorAll("tr[data-t]").forEach((tr) => {
      tr.addEventListener("click", () => {
        const s = SCR_ROWS.find((x) => x.t === tr.dataset.t);
        if (s) openStockModal(s, tab);
      });
    });
  }

  /* ------------------------------------------------------- stock detail + backtest */
  const PX_CACHE = window.SIGNALYST_PX || (window.SIGNALYST_PX = {});
  const STK_RANGES = [["1Y", 1], ["3Y", 3], ["5Y", 5], ["MAX", 0]];
  const MARKER_MIN = 50;

  const PX_DECODED = {};

  /* Price files store dates as day offsets from a base date (see pxstore.py). */
  function decodePx(raw) {
    if (!raw) return null;
    if (raw.d && typeof raw.d[0] === "string") return raw;   // legacy ISO form
    if (!raw.b || !raw.d) return null;
    const base = Date.parse(raw.b + "T00:00:00Z");
    const d = raw.d.map((o) => new Date(base + o * 86400000).toISOString().slice(0, 10));
    return { d: d, c: raw.c, v: (raw.v || []).map((x) => x * 1000) };
  }

  function loadPx(t, cb) {
    if (PX_DECODED[t]) { cb(PX_DECODED[t]); return; }
    if (PX_CACHE[t]) {
      PX_DECODED[t] = decodePx(PX_CACHE[t]);
      cb(PX_DECODED[t]);
      return;
    }
    const sc = document.createElement("script");
    sc.src = "data/px/" + t + ".js";
    sc.onload = () => {
      PX_DECODED[t] = decodePx(PX_CACHE[t]);
      cb(PX_DECODED[t]);
    };
    sc.onerror = () => cb(null);
    document.head.appendChild(sc);
  }

  function smaArr(v, n) {
    const out = new Array(v.length).fill(null);
    let s = 0;
    for (let i = 0; i < v.length; i++) {
      s += v[i];
      if (i >= n) s -= v[i - n];
      if (i >= n - 1) out[i] = s / n;
    }
    return out;
  }

  function rsiArr(v, n) {
    const out = new Array(v.length).fill(null);
    if (v.length <= n) return out;
    let g = 0, l = 0;
    for (let i = 1; i <= n; i++) {
      const ch = v[i] - v[i - 1];
      g += Math.max(ch, 0); l += Math.max(-ch, 0);
    }
    let ag = g / n, al = l / n;
    out[n] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
    for (let i = n + 1; i < v.length; i++) {
      const ch = v[i] - v[i - 1];
      ag = (ag * (n - 1) + Math.max(ch, 0)) / n;
      al = (al * (n - 1) + Math.max(-ch, 0)) / n;
      out[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
    }
    return out;
  }

  function volArr(v, n) {
    const out = new Array(v.length).fill(null);
    const r = [null];
    for (let i = 1; i < v.length; i++) r.push(v[i - 1] ? Math.log(v[i] / v[i - 1]) : 0);
    for (let i = n; i < v.length; i++) {
      let s = 0, k = 0;
      for (let j = i - n + 1; j <= i; j++) { if (r[j] != null) { s += r[j] * r[j]; k++; } }
      if (k >= n - 2) out[i] = Math.sqrt(s / k) * Math.sqrt(252) * 100;
    }
    return out;
  }

  function expandingPct(vals) {
    const sorted = [], out = new Array(vals.length).fill(null);
    for (let i = 0; i < vals.length; i++) {
      const v = vals[i];
      if (v == null) continue;
      let lo = 0, hi = sorted.length;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (sorted[mid] < v) lo = mid + 1; else hi = mid; }
      sorted.splice(lo, 0, v);
      out[i] = sorted.length > 1 ? Math.round((lo / (sorted.length - 1)) * 1000) / 10 : 50;
    }
    return out;
  }

  function buildCtx(px, bench) {
    const d = px.d, c = px.c, v = px.v || [];
    const ma5 = smaArr(c, 5), ma20 = smaArr(c, 20), ma50 = smaArr(c, 50), ma200 = smaArr(c, 200);
    const rsi = rsiArr(c, 14), vol = volArr(c, 20);
    const n = c.length;
    const d20 = new Array(n).fill(null), d200 = new Array(n).fill(null);
    const d5 = new Array(n).fill(null), offLow = new Array(n).fill(null);
    const dd52 = new Array(n).fill(null), pos52 = new Array(n).fill(null);
    const vr = new Array(n).fill(null), slope200 = new Array(n).fill(null);

    for (let i = 0; i < n; i++) {
      if (ma20[i]) d20[i] = (c[i] / ma20[i] - 1) * 100;
      if (ma5[i]) d5[i] = (c[i] / ma5[i] - 1) * 100;
      if (ma200[i]) d200[i] = (c[i] / ma200[i] - 1) * 100;
      const j0 = Math.max(0, i - 251);
      let hi = -Infinity, lo = Infinity;
      for (let j = j0; j <= i; j++) { if (c[j] > hi) hi = c[j]; if (c[j] < lo) lo = c[j]; }
      let lo20 = Infinity;
      for (let j = Math.max(0, i - 19); j <= i; j++) if (c[j] < lo20) lo20 = c[j];
      if (isFinite(lo20) && lo20 > 0) offLow[i] = (c[i] / lo20 - 1) * 100;
      dd52[i] = (c[i] / hi - 1) * 100;
      pos52[i] = hi > lo ? (c[i] - lo) / (hi - lo) * 100 : 50;
      if (i >= 49) {
        let a5 = 0, a50 = 0;
        for (let j = i - 4; j <= i; j++) a5 += v[j];
        for (let j = i - 49; j <= i; j++) a50 += v[j];
        if (a50 > 0) vr[i] = (a5 / 5) / (a50 / 50);
      }
      if (i >= 20 && ma200[i] && ma200[i - 20]) slope200[i] = (ma200[i] / ma200[i - 20] - 1) * 100;
    }

    const bmap = {};
    (bench || []).forEach((x) => { bmap[x[0]] = x[1]; });
    const rs3m = new Array(n).fill(null);
    for (let i = 63; i < n; i++) {
      const d0 = d[i - 63];
      if (!bmap[d[i]] || !bmap[d0]) continue;
      rs3m[i] = (c[i] / c[i - 63] - 1) * 100 - (bmap[d[i]] / bmap[d0] - 1) * 100;
    }

    return {
      d: d, c: c, v: v, n: n, ma5: ma5, ma20: ma20, ma50: ma50, ma200: ma200,
      rsi: rsi, vol: vol, d20: d20, d5: d5, offLow: offLow,
      d200: d200, dd52: dd52, pos52: pos52,
      vr: vr, slope200: slope200, rs3m: rs3m,
      pct: { rsi: expandingPct(rsi), d20: expandingPct(d20), d200: expandingPct(d200), vol: expandingPct(vol) }
    };
  }

  function daySnap(ctx, i) {
    return {
      rsi: ctx.rsi[i] == null ? null : Math.round(ctx.rsi[i] * 10) / 10,
      rsiP: ctx.pct.rsi[i],
      d20: ctx.d20[i], d20P: ctx.pct.d20[i],
      d5: ctx.d5[i], offLow: ctx.offLow[i],
      chg: i ? (ctx.c[i] / ctx.c[i - 1] - 1) * 100 : null,
      d200: ctx.d200[i], d200P: ctx.pct.d200[i],
      dd52: ctx.dd52[i], pos52: ctx.pos52[i],
      rs3m: ctx.rs3m[i], vr: ctx.vr[i],
      vol: ctx.vol[i] == null ? null : Math.round(ctx.vol[i] * 10) / 10,
      volP: ctx.pct.vol[i],
      slope200: ctx.slope200[i],
      ma50gt200: (ctx.ma50[i] && ctx.ma200[i] && ctx.ma50[i] > ctx.ma200[i]) ? 1 : 0
    };
  }

  const BENCH_IDX = {};
  (function () {
    (SCR && SCR.bench ? SCR.bench : []).forEach((b, i) => { BENCH_IDX[b[0]] = i; });
  })();

  /* Replay the live rule over one stock's history. A signal is the session
     where the setup is already in place AND the tape confirms the turn; one
     signal per episode, so a long decline cannot spam the chart. */
  /* one entry point for the three tabs: "all" merges both sides */
  function stockSignals(ctx, tab) {
    const res = { buy: null, sell: null, hits: [] };
    if (tab === "all" || tab === "buy") res.buy = backtest(ctx, "buy");
    if (tab === "all" || tab === "sell") res.sell = backtest(ctx, "sell");
    if (res.buy) res.buy.hits.forEach((i) => res.hits.push({ i: i, type: "buy" }));
    if (res.sell) res.sell.hits.forEach((i) => res.hits.push({ i: i, type: "sell" }));
    res.hits.sort((a, b) => a.i - b.i);
    return res;
  }

  function backtest(ctx, tab) {
    const hits = [];
    let cool = -99;
    // daySnap() carries no ticker, so pin the frozen rule set for this stock
    // before replaying its history.
    scrActive = cfgFor(state.stock ? state.stock.t : "");
    const coolDays = scrActive.cooldown || 10;
    for (let i = 210; i < ctx.n; i++) {
      const snap = daySnap(ctx, i);
      if (!scrGatePass(snap, tab, true)) continue;   // regime filter is a live-only toggle
      const r = scrScore(snap, tab);
      if (r.score < MARKER_MIN) continue;
      if (i - cool <= coolDays) continue;            // per-stock frozen cooldown
      hits.push(i);
      cool = i;
    }
    const bench = (SCR && SCR.bench) || [];
    // excess over the index: what the stock did that the market did not
    const excess = (h, k) => {
      if (h + k >= ctx.n) return null;
      const bi = BENCH_IDX[ctx.d[h]];
      if (bi == null || bi + k >= bench.length) return null;
      const s = (ctx.c[h + k] / ctx.c[h] - 1) * 100;
      const m = (bench[bi + k][1] / bench[bi][1] - 1) * 100;
      const v = s - m;
      return (v < -90 || v > 300) ? null : v;
    };
    const stat = (k) => {
      const rs = hits.map((h) => excess(h, k)).filter((x) => x != null);
      if (!rs.length) return null;
      rs.sort((a, b) => a - b);
      const med = rs.length % 2 ? rs[(rs.length - 1) / 2]
        : (rs[rs.length / 2 - 1] + rs[rs.length / 2]) / 2;
      return { n: rs.length, med: med, win: (rs.filter((x) => x > 0).length / rs.length) * 100 };
    };
    return { hits: hits, s20: stat(20), s60: stat(60) };
  }

  function stockRangeCut(dates, key) {
    const yrs = (STK_RANGES.find((r) => r[0] === key) || STK_RANGES[1])[1];
    if (!yrs) return 0;
    const last = Date.parse(dates[dates.length - 1] + "T00:00:00Z");
    const cut = new Date(last - yrs * 365 * 86400000).toISOString().slice(0, 10);
    let i = 0;
    while (i < dates.length && dates[i] < cut) i++;
    return Math.max(0, i);
  }

  function paintStockChart(s, tab, ctx, sig) {
    const host = $("#chart");
    if (!host) return;
    if (!ctx) {
      host.innerHTML = '<div class="chart-empty">' +
        L2("这只股票没有可用的历史数据（可能已退市或代码变更）。",
           "No price history available for this ticker.") + "</div>";
      return;
    }
    const start = stockRangeCut(ctx.d, state.stockRange);
    const pts = [];
    for (let i = start; i < ctx.n; i++) pts.push([ctx.d[i], ctx.c[i]]);
    const markers = sig.hits.filter((h) => h.i >= start)
      .map((h) => ({ d: ctx.d[h.i], type: h.type }));
    /* a stock's price line is neutral: colour only marks signals and ranges */
    drawChart(host, pts, { id: s.t, name: s.t, dec: 2, tone: 1 },
      { height: 300, markers: markers, noWatermark: true, lineColor: "neutral" });
  }

  function renderBtStats(s, tab, sig) {
    const box = $("#bt-stats");
    if (!box) return;
    const fmt = (x) => (x == null ? "—" : (x.med > 0 ? "+" : "") + x.med.toFixed(1) + "%");
    const col = (x) => (x == null ? "" : x.med > 0 ? "up" : "down");
    const seg = (label, st) => st
      ? '<span class="bt-seg"><em>' + label + '</em><b class="' + col(st) + '">' + fmt(st) +
        "</b><small>" + st.win.toFixed(0) + "% · n=" + st.n + "</small></span>"
      : "";
    const row = (label, bt) => {
      if (!bt) return "";
      if (!bt.hits.length) {
        return '<div class="bt-row"><span class="bt-label">' + label + "</span>" +
          '<span class="muted">' + L2("该参数下历史没有触发点。", "No historical triggers under these parameters.") +
          "</span></div>";
      }
      return '<div class="bt-row"><span class="bt-label">' + label + "</span>" +
        '<span class="bt-count">' + L2("触发 ", "Triggers ") + bt.hits.length + L2(" 次", "") + "</span>" +
        seg(L2("之后 20 日超额", "20d excess"), bt.s20) +
        seg(L2("之后 60 日超额", "60d excess"), bt.s60) + "</div>";
    };
    const body = tab === "all"
      ? row(t("scr.buy"), sig.buy) + row(t("scr.sell"), sig.sell)
      : row("", tab === "sell" ? sig.sell : sig.buy);
    box.innerHTML = body +
      '<span class="bt-note">' + L2("超额 = 相对标普 500；条件成立且当日确认转向才记为触发；▲ = 买入，▼ = 卖出",
        "Excess is vs the S&P 500; a signal needs the setup plus same-day confirmation; up triangle = buy, down = sell") + "</span>";
  }

  /* "all" is a view, not a rule set: it shows both sides stacked */
  function scrRulesFor(tab) {
    return tab === "all" ? scrRules("buy").concat(scrRules("sell")) : scrRules(tab);
  }

  function renderStockRules(s, tab) {
    const box = $("#stk-rules");
    if (!box) return;
    scrActive = cfgFor(s.t);
    const rules = scrRulesFor(tab);
    const rows = rules.map((r, i) => {
      const ok = r.pass(s);
      const inputs = r.p.map((k) => {
        const d = scrDef(k);
        return '<label class="rk-f"><span>' + esc(L2(d.zh, d.en)) + "</span>" +
          '<input type="number" data-k="' + k + '" min="' + d.min + '" max="' + d.max +
          '" step="' + d.step + '" value="' + scrGet(k) + '"></label>';
      }).join("");
      const dirty = scrDirty(r.p);
      return '<tr data-i="' + i + '">' +
        '<td class="rk-chip">' + esc(r.chip(s)) + "</td>" +
        '<td class="rk-param">' + inputs + "</td>" +
        '<td class="rk-state ' + (ok ? "scr-ok" : "scr-no") + '">' + (ok ? "✓" : "✗") + "</td>" +
        '<td class="rk-reset"><button type="button" class="icon-btn sm' + (dirty ? " dirty" : "") +
          '" data-i="' + i + '" title="' + esc(t("scr.resetOne")) + '"' +
          (dirty ? "" : " disabled") + ">" + RESET_ICON + "</button></td></tr>";
    }).join("");
    box.innerHTML = '<table class="scr-rule-tbl rk"><thead><tr><th>' + t("scr.col.signals") +
      "</th><th>" + t("scr.threshold") + "</th><th></th><th></th></tr></thead><tbody>" + rows + "</tbody></table>";
    box.querySelectorAll("input").forEach((inp) => {
      inp.addEventListener("input", () => {
        const v = parseFloat(inp.value);
        if (isNaN(v)) return;
        scrSet(inp.dataset.k, v);
        scrSave();
        markDirtyRow(inp.closest("tr"), rules[+inp.closest("tr").dataset.i].p);
        refreshStock(s);
      });
    });
    box.querySelectorAll(".rk-reset button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = +btn.dataset.i;
        scrResetPaths(rules[i].p);
        renderStockRules(s, state.stockTab);
        renderStockResetState();
        refreshStock(s);
      });
    });
  }

  function markDirtyRow(tr, paths) {
    if (!tr) return;
    const btn = tr.querySelector(".rk-reset button");
    if (!btn) return;
    const dirty = scrDirty(paths);
    btn.disabled = !dirty;
    btn.classList.toggle("dirty", dirty);
  }

  /* enable/disable the modal-wide reset icon */
  function renderStockResetState() {
    const btn = $("#stk-reset");
    if (!btn) return;
    const keys = SCR_DEFS.filter((d) => state.stockTab === "all" || d.tab === state.stockTab)
      .map((d) => d.k);
    const dirty = scrDirty(keys);
    btn.disabled = !dirty;
    btn.classList.toggle("dirty", dirty);
  }

  function renderStockMode(s) {
    const box = $("#stk-mode");
    if (!box) return;
    /* the percentile/absolute switch is gone: every threshold is now explicit */
    box.style.display = "none";
    return;
    const ad = scrCfg.mode === "adaptive";
    box.innerHTML = '<button data-m="adaptive" class="' + (ad ? "active" : "") + '">' + L2("分位", "pct") + "</button>" +
      '<button data-m="absolute" class="' + (!ad ? "active" : "") + '">' + L2("绝对", "abs") + "</button>";
    box.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        scrCfg.mode = btn.dataset.m;
        scrSave();
        renderStockMode(s);
        renderStockRules(s, state.stockTab);
        renderStockResetState();
        refreshStock(s);
      });
    });
  }

  function renderStockTabs(s) {
    const tb = $("#stk-tabs");
    if (!tb) return;
    const tabs = [["all", "scr.tab.all"], ["buy", "scr.buy"], ["sell", "scr.sell"]];
    tb.innerHTML = tabs.map((x) => '<button data-tab="' + x[0] + '" class="' +
      (x[0] === state.stockTab ? "active" : "") + '">' + t(x[1]) + "</button>").join("");
    tb.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.stockTab = btn.dataset.tab;
        tb.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === btn));
        renderStockRules(s, state.stockTab);
        renderStockResetState();
        refreshStock(s);
      });
    });
  }

  /* recompute score / ticks / chart / stats without rebuilding the inputs */
  function refreshStock(s) {
    const tab = state.stockTab;
    scrActive = cfgFor(s.t);
    const rules = scrRulesFor(tab);
    const rows = document.querySelectorAll("#stk-rules tbody tr");
    rules.forEach((r, i) => {
      const tr = rows[i];
      if (!tr) return;
      const chip = tr.querySelector(".rk-chip");
      if (chip) chip.textContent = r.chip(s);
      const st = tr.querySelector(".rk-state");
      const ok = r.pass(s);
      if (st) { st.className = "rk-state " + (ok ? "scr-ok" : "scr-no"); st.textContent = ok ? "✓" : "✗"; }
    });
    const box = $("#stk-score");
    if (box) {
      if (tab === "all") {
        const parts = [sigStateHTML(scrScore(s, "buy"), "buy"),
                       sigStateHTML(scrScore(s, "sell"), "sell")]
          .filter((h) => h.indexOf("sig-none") < 0);
        box.innerHTML = parts.length ? parts.join(" ")
          : '<span class="sig-none">' + esc(t("scr.sig.none")) + "</span>";
      } else {
        box.innerHTML = sigStateHTML(scrScore(s, tab), tab);
      }
    }
    renderStockResetState();
    if (state.stockCtx) {
      const sig = stockSignals(state.stockCtx, tab);
      state.stockSig = sig;
      paintStockChart(s, tab, state.stockCtx, sig);
      renderBtStats(s, tab, sig);
    }
  }

  function openStockModal(s, tab) {
    state.current = null;
    state.market = null;
    state.marketKind = null;
    state.stock = s;
    state.stockTab = "all";        /* both sides by default, as asked */
    if (!state.stockRange) state.stockRange = "3Y";
    $("#modal").hidden = false;
    document.body.style.overflow = "hidden";
    $("#btnFull").style.display = "none";
    $("#sheetTitle").textContent = s.t + " · " + s.n;
    $("#sheetMeta").innerHTML = "<span>" + esc(sectorName(s.s)) + "</span><span>" + esc(SCR.as_of) + "</span>";

    const sc = scrScore(s, state.stockTab);
    $("#sheetBody").innerHTML =
      '<div class="sheet-top">' +
        '<div class="sheet-val">' + s.px.toFixed(2) + "<small>USD</small></div>" +
        '<div class="sheet-chg">' +
          '<span class="' + clsOf(s.chg) + '"><em>1D</em>' + pctS(s.chg, 2) + "</span>" +
          '<span class="' + clsOf(s.r1m) + '"><em>1M</em>' + pctS(s.r1m, 1) + "</span>" +
          '<span class="' + clsOf(s.r3m) + '"><em>3M</em>' + pctS(s.r3m, 1) + "</span>" +
          '<span class="' + clsOf(s.r12m) + '"><em>1Y</em>' + pctS(s.r12m, 1) + "</span>" +
        "</div>" +
        '<div id="stk-score">' + sigStateHTML(sc, state.stockTab) + "</div>" +
        '<div class="ranges" id="stk-ranges"></div>' +
      "</div>" +
      '<div class="stk-bar">' +
        '<div class="seg-tabs" id="stk-tabs"></div>' +
        '<div class="stk-tools">' +
          '<div class="rk-mode" id="stk-mode"></div>' +
          '<button type="button" class="icon-btn" id="stk-reset" title="' + esc(t("scr.resetAll")) + '">' +
            RESET_ICON + "</button>" +
        "</div>" +
      "</div>" +
      '<div class="chart-box" id="chart"></div>' +
      '<div class="bt-stats" id="bt-stats"></div>' +
      '<div class="rk-head"><h4 class="sub-h">' + t("scr.detail") + "</h4>" +
        '<span class="muted">' + L2("改参数即时生效，并同步到筛选表", "Edits apply instantly and sync to the screener") + "</span></div>" +
      '<div id="stk-rules"></div>' +
      '<div class="sheet-foot"><span>' + esc(s.s) + "</span><span>" +
      L2("历史 ", "history ") + s.hist + L2(" 个交易日", " sessions") + "</span></div>";

    const rb = $("#stk-ranges");
    rb.innerHTML = STK_RANGES.map((r) => '<button class="range-btn' +
      (r[0] === state.stockRange ? " active" : "") + '" data-r="' + r[0] + '">' + r[0] + "</button>").join("");
    rb.querySelectorAll(".range-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.stockRange = btn.dataset.r;
        rb.querySelectorAll(".range-btn").forEach((x) => x.classList.remove("active"));
        btn.classList.add("active");
        if (state.stockSig) paintStockChart(s, state.stockTab, state.stockCtx, state.stockSig);
      });
    });

    renderStockTabs(s);
    renderStockMode(s);
    renderStockRules(s, state.stockTab);
    renderStockResetState();

    const resetBtn = $("#stk-reset");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        scrResetPaths(SCR_DEFS.filter((d) => state.stockTab === "all" || d.tab === state.stockTab)
          .map((d) => d.k));
        renderStockRules(s, state.stockTab);
        renderStockResetState();
        refreshStock(s);
      });
    }

    $("#chart").innerHTML = '<div class="chart-empty">' + t("modal.loading") + "</div>";
    loadPx(s.t, (px) => {
      if (!px) { paintStockChart(s, state.stockTab, null, null); return; }
      state.stockCtx = buildCtx(px, SCR.bench);
      refreshStock(s);
    });
  }

  /* ---------------------------------------------------------------- theme */
  const THEME_KEY = "signalyst.theme";
  const isDark = () => document.documentElement.dataset.theme === "dark";

  function themePref() {
    try { return localStorage.getItem(THEME_KEY) || "system"; } catch (e) { return "system"; }
  }
  function resolvedTheme(pref) {
    if (pref === "light" || pref === "dark") return pref;
    return (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches)
      ? "dark" : "light";
  }
  function applyTheme(pref, rerender) {
    document.documentElement.dataset.theme = resolvedTheme(pref);
    const sel = $("#theme");
    if (sel && sel.value !== pref) sel.value = pref;
    if (!rerender) return;
    Object.keys(rendered).forEach((k) => { delete rendered[k]; });
    showRoute(routeFromHash());
    if (!$("#modal").hidden) {
      if (state.current) renderSheet(BY_ID[state.current]);
      else if (state.market) openMarketModal(state.market, state.marketKind);
      else if (state.stock) {
        /* the chart paints its own colours, so it has to be redrawn; rebuilding
           the whole sheet would throw away the tab and the range the user picked */
        if (state.stockSig) paintStockChart(state.stock, state.stockTab, state.stockCtx, state.stockSig);
      } else openCompositeInfo();
    }
  }

  /* ---------------------------------------------------------------- boot */
  function boot() {
    const sel = $("#lang");
    LOCALES.forEach((l) => {
      const o = document.createElement("option");
      o.value = l.code;
      o.textContent = l.label;
      if (l.code === loc) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener("change", (e) => setLocale(e.target.value));

    renderAll();

    const input = $("#search");
    let timer = null;
    input.addEventListener("input", (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        state.q = e.target.value.trim();
        renderSections();
      }, 140);
    });

    $("#closeModal").addEventListener("click", closeModal);
    $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });
    $("#subInfo").addEventListener("click", openCompositeInfo);

    $("#btnFull").addEventListener("click", () => {
      state.full = !state.full;
      $("#sheet").classList.toggle("full", state.full);
      $("#btnFull").title = state.full ? t("modal.exit") : t("modal.full");
      $("#btnFull").setAttribute("aria-label", $("#btnFull").title);
      if (state.current) paintChart();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !$("#modal").hidden) closeModal();
      if (e.key === "/" && document.activeElement !== input) { e.preventDefault(); input.focus(); }
    });
    window.addEventListener("resize", () => {
      if (state.full && state.current) paintChart();
    });

    const pref = themePref();
    applyTheme(pref, false);
    const themeSel = $("#theme");
    if (themeSel) {
      themeSel.value = pref;
      themeSel.addEventListener("change", (e) => {
        const v = e.target.value;
        try { localStorage.setItem(THEME_KEY, v); } catch (err) { /* ignore */ }
        applyTheme(v, true);
      });
    }
    if (window.matchMedia) {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const onSys = () => { if (themePref() === "system") applyTheme("system", true); };
      if (mq.addEventListener) mq.addEventListener("change", onSys);
      else if (mq.addListener) mq.addListener(onSys);
    }

    showRoute(routeFromHash());
    window.addEventListener("hashchange", () => showRoute(routeFromHash()));

    const hash = (location.hash || "").replace(/^#\/?/, "");
    if (hash && BY_ID[hash]) setTimeout(() => openModal(hash), 60);
  }

  boot();
})();
