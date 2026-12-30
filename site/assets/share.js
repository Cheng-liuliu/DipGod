/* The share window: a picture of the open chart with its name, value, signal and our address, to copy,
   save or send. app.js loads this file with the first press and hands over what the panel shows. */
(function () {
  "use strict";
  const A = () => window.DIPGOD_APP, W = 720, H = 405, SCALE = 2.5, PAD = 24;
  const TEXT = {
    en: ["Share", "Copy image", "Copied", "Save image", "More apps", "Image copied. Paste it into your post.", "The image could not be copied. Save it instead.", "Close", "Not investment advice"],
    "zh-TW": ["分享", "複製圖片", "已複製", "儲存圖片", "更多應用程式", "圖片已複製，貼到貼文裡即可。", "無法複製圖片，請改用儲存。", "關閉", "不構成投資建議"],
    ja: ["シェア", "画像をコピー", "コピーしました", "画像を保存", "その他のアプリ", "画像をコピーしました。投稿に貼り付けてください。", "画像をコピーできませんでした。保存してご利用ください。", "閉じる", "投資助言ではありません"],
    ko: ["공유", "이미지 복사", "복사됨", "이미지 저장", "다른 앱", "이미지를 복사했습니다. 게시물에 붙여넣으세요.", "이미지를 복사할 수 없습니다. 저장해서 사용하세요.", "닫기", "투자 조언이 아닙니다"],
    de: ["Teilen", "Bild kopieren", "Kopiert", "Bild speichern", "Weitere Apps", "Bild kopiert. Füge es in deinen Beitrag ein.", "Das Bild konnte nicht kopiert werden. Speichere es stattdessen.", "Schließen", "Keine Anlageberatung"],
    fr: ["Partager", "Copier l'image", "Copié", "Enregistrer l'image", "Autres applis", "Image copiée. Collez-la dans votre publication.", "Impossible de copier l'image. Enregistrez-la plutôt.", "Fermer", "Pas un conseil en investissement"],
    nl: ["Delen", "Afbeelding kopiëren", "Gekopieerd", "Afbeelding opslaan", "Meer apps", "Afbeelding gekopieerd. Plak hem in je bericht.", "De afbeelding kon niet worden gekopieerd. Sla hem op.", "Sluiten", "Geen beleggingsadvies"],
    es: ["Compartir", "Copiar imagen", "Copiada", "Guardar imagen", "Más apps", "Imagen copiada. Pégala en tu publicación.", "No se pudo copiar la imagen. Guárdala en su lugar.", "Cerrar", "No es asesoramiento de inversión"]
  };
  const e = encodeURIComponent;
  /* the sites take a link and some take words; none takes a picture, so that goes to the clipboard */
  const SITES = [
    ["X", '<path d="M215,219.85a8,8,0,0,1-7,4.15H160a8,8,0,0,1-6.75-3.71l-40.49-63.63L53.92,221.38a8,8,0,0,1-11.84-10.76l61.77-68L41.25,44.3A8,8,0,0,1,48,32H96a8,8,0,0,1,6.75,3.71l40.49,63.63,58.84-64.72a8,8,0,0,1,11.84,10.76l-61.77,67.95,62.6,98.38A8,8,0,0,1,215,219.85Z"/>', (u, w) => "https://x.com/intent/post?text=" + e(w) + "&url=" + e(u)],
    ["Facebook", '<path d="M232,128a104.16,104.16,0,0,1-91.55,103.26,4,4,0,0,1-4.45-4V152h24a8,8,0,0,0,8-8.53,8.17,8.17,0,0,0-8.25-7.47H136V112a16,16,0,0,1,16-16h16a8,8,0,0,0,8-8.53A8.17,8.17,0,0,0,167.73,80H152a32,32,0,0,0-32,32v24H96a8,8,0,0,0-8,8.53A8.17,8.17,0,0,0,96.27,152H120v75.28a4,4,0,0,1-4.44,4A104.15,104.15,0,0,1,24.07,124.09c2-54,45.74-97.9,99.78-100A104.12,104.12,0,0,1,232,128Z"/>', (u) => "https://www.facebook.com/sharer/sharer.php?u=" + e(u)],
    ["Reddit", '<path d="M248,104a32,32,0,0,0-52.94-24.19c-16.75-8.9-36.76-14.28-57.66-15.53l5.19-31.17,17.72,2.72a24,24,0,1,0,2.87-15.74l-26-4a8,8,0,0,0-9.11,6.59L121.2,64.16c-21.84.94-42.82,6.38-60.26,15.65a32,32,0,0,0-42.59,47.74A59,59,0,0,0,16,144c0,21.93,12,42.35,33.91,57.49C70.88,216,98.61,224,128,224s57.12-8,78.09-22.51C228,186.35,240,165.93,240,144a59,59,0,0,0-2.35-16.45A32.16,32.16,0,0,0,248,104ZM72,128a16,16,0,1,1,16,16A16,16,0,0,1,72,128Zm91.75,55.07a76.18,76.18,0,0,1-71.5,0,8,8,0,1,1,7.5-14.14,60.18,60.18,0,0,0,56.5,0,8,8,0,1,1,7.5,14.14ZM168,144a16,16,0,1,1,16-16A16,16,0,0,1,168,144Z"/>', (u, w) => "https://www.reddit.com/submit?url=" + e(u) + "&title=" + e(w)],
    ["LinkedIn", '<path d="M216,24H40A16,16,0,0,0,24,40V216a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V40A16,16,0,0,0,216,24ZM96,176a8,8,0,0,1-16,0V112a8,8,0,0,1,16,0ZM88,96a12,12,0,1,1,12-12A12,12,0,0,1,88,96Zm96,80a8,8,0,0,1-16,0V140a20,20,0,0,0-40,0v36a8,8,0,0,1-16,0V112a8,8,0,0,1,15.79-1.78A36,36,0,0,1,184,140Z"/>', (u) => "https://www.linkedin.com/sharing/share-offsite/?url=" + e(u)],
    ["WhatsApp", '<path d="M152.58,145.23l23,11.48A24,24,0,0,1,152,176a72.08,72.08,0,0,1-72-72A24,24,0,0,1,99.29,80.46l11.48,23L101,118a8,8,0,0,0-.73,7.51,56.47,56.47,0,0,0,30.15,30.15A8,8,0,0,0,138,155ZM232,128A104,104,0,0,1,79.12,219.82L45.07,231.17a16,16,0,0,1-20.24-20.24l11.35-34.05A104,104,0,1,1,232,128Zm-40,24a8,8,0,0,0-4.42-7.16l-32-16a8,8,0,0,0-8,.5l-14.69,9.8a40.55,40.55,0,0,1-16-16l9.8-14.69a8,8,0,0,0,.5-8l-16-32A8,8,0,0,0,104,64a40,40,0,0,0-40,40,88.1,88.1,0,0,0,88,88A40,40,0,0,0,192,152Z"/>', (u, w) => "https://wa.me/?text=" + e(w + " " + u)],
    ["Telegram", '<path d="M228.88,26.19a9,9,0,0,0-9.16-1.57L17.06,103.93a14.22,14.22,0,0,0,2.43,27.21L72,141.45V200a15.92,15.92,0,0,0,10,14.83,15.91,15.91,0,0,0,17.51-3.73l25.32-26.26L165,220a15.88,15.88,0,0,0,10.51,4,16.3,16.3,0,0,0,5-.79,15.85,15.85,0,0,0,10.67-11.63L231.77,35A9,9,0,0,0,228.88,26.19ZM175.53,208,92.85,135.5l119-85.29Z"/>', (u, w) => "https://t.me/share/url?url=" + e(u) + "&text=" + e(w)]
  ];

  const image = (src) => new Promise((res) => {
    if (!src) { res(null); return; }
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });

  /* the chart again at the picture's size, as a file of its own: colours and font written out */
  function chartImage(o, h, css, font) {
    const host = document.createElement("div");
    host.style.cssText = "position:fixed;left:-9999px;top:0;visibility:hidden;width:" + (W - PAD * 2) + "px";
    document.body.appendChild(host);
    try {
      o.draw(host, h);
      const svg = host.querySelector("svg");
      svg.querySelectorAll("#sel, #hover, #hit, .ping").forEach((n) => n.remove());
      svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      svg.setAttribute("width", (W - PAD * 2) * SCALE);
      svg.setAttribute("height", h * SCALE);
      svg.style.fontFamily = font;
      return image("data:image/svg+xml;charset=utf-8," + e(new XMLSerializer().serializeToString(svg).replace(/var\((--[\w-]+)\)/g, (m, k) => css(k))));
    } finally { host.remove(); }
  }

  async function picture(o) {
    const st = getComputedStyle(document.documentElement), css = (k) => st.getPropertyValue(k).trim(), font = getComputedStyle(document.body).fontFamily;
    const top = 108, foot = 40, h = H - top - foot;
    const [chart, pic] = await Promise.all([chartImage(o, h, css, font), image(o.pic)]);
    if (!chart) throw new Error("chart");
    const cv = document.createElement("canvas"), g = cv.getContext("2d");
    cv.width = W * SCALE; cv.height = Math.round(H * SCALE);
    g.scale(SCALE, SCALE);
    g.fillStyle = css("--bg"); g.fillRect(0, 0, W, H);
    const put = (s, x, y, size, weight, color, right) => {
      g.font = weight + " " + size + "px " + font; g.fillStyle = css(color); g.textAlign = right ? "right" : "left";
      g.fillText(s, x, y);
      return g.measureText(s).width;
    };
    const fit = (s, size, weight, room) => {
      g.font = weight + " " + size + "px " + font;
      if (g.measureText(s).width <= room) return s;
      while (s && g.measureText(s + "…").width > room) s = s.slice(0, -1);
      return s.trimEnd() + "…";
    };

    let x = PAD;
    if (pic) {
      const r = Math.min(32 / pic.width, 32 / pic.height), w = pic.width * r, ph = pic.height * r;
      if (!o.round) { g.fillStyle = "#fff"; g.fillRect(x, 20, 32, 32); }
      g.drawImage(pic, x, 20 + (32 - ph) / 2, w, ph);
      if (/\/flags\//.test(o.pic)) { g.strokeStyle = css("--line"); g.lineWidth = 1; g.strokeRect(x, 20 + (32 - ph) / 2, w, ph); }
      x += w + 11;
    }
    /* the signal stands at the right end of the first line, as it does on the panel */
    let end = W - PAD;
    if (o.sig) {
      if (o.sig[2]) end -= put(o.sig[2], end, 42, 15, 400, "--muted", true) + 9;
      g.font = "700 16px " + font;
      const w = g.measureText(o.sig[0]).width + 20;
      g.fillStyle = css("--" + o.sig[1]);
      g.beginPath(); g.roundRect ? g.roundRect(end - w, 23, w, 27, 4) : g.rect(end - w, 23, w, 27); g.fill();
      put(o.sig[0], end - 10, 42, 16, 700, "--pin", true);
      end -= w + 16;
    }
    x += put(fit(o.title, 22, 700, end - x), x, 44, 22, 700, "--ink") + 10;
    if (o.name && end - x > 60) put(fit(o.name, 16, 400, end - x), x, 44, 16, 400, "--muted");

    x = PAD + put(o.val, PAD, 90, 30, 700, "--ink") + 7;
    if (o.unit) x += put(o.unit, x, 90, 14, 400, "--muted");
    x += 24;
    o.chg.forEach((c) => {
      x += put(c[0], x, 90, 15, 400, "--muted") + 5;
      x += put(c[1], x, 90, 15, 600, c[2] === "up" ? "--bull" : c[2] === "down" ? "--bear" : "--muted") + 16;
    });

    g.drawImage(chart, PAD, top, W - PAD * 2, h);

    const y = H - foot + 5;
    g.save(); g.translate(PAD, y); g.scale(.55, .55);
    g.fillStyle = css("--ink"); g.fillRect(0, 0, 40, 40);
    g.lineWidth = 4.4;
    g.strokeStyle = css("--bg"); g.beginPath(); g.moveTo(7, 11); g.lineTo(18, 28); g.stroke();
    g.strokeStyle = "#00c104"; g.beginPath(); g.moveTo(16.2, 30); g.lineTo(33, 10); g.stroke();
    g.restore();
    const mark = PAD + 30 + put("DipGod.com", PAD + 30, y + 17, 17, 700, "--ink") + 14;
    const when = put([o.range, o.date].filter(Boolean).join(" · "), W - PAD, y + 16.5, 14, 400, "--muted", true);
    put(fit((TEXT[A().lang()] || TEXT.en)[8], 14, 400, W - PAD - when - 14 - mark), mark, y + 16.5, 14, 400, "--muted");
    return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("picture"))), "image/png"));
  }

  window.DIPGOD_SHARE = function (o) {
    const T = TEXT[A().lang()] || TEXT.en, esc = A().esc, from = document.activeElement;
    const words = [o.title + (o.name ? " · " + o.name : ""), o.val + (o.unit ? " " + o.unit : ""), o.sig ? o.sig[0] + (o.sig[2] ? " " + o.sig[2] : "") : ""].filter(Boolean).join(" · ");
    const box = document.createElement("dialog");
    box.className = "share";
    box.setAttribute("aria-label", T[0]);
    box.innerHTML = `<div class="share-head"><h2>${esc(T[0])}</h2><button type="button" class="icon-btn" data-do="close" aria-label="${esc(T[7])}"><svg viewBox="0 0 18 18"><path d="M4.5 4.5l9 9M13.5 4.5l-9 9"/></svg></button></div>` +
      `<div class="share-pic"></div><div class="share-acts"><button type="button" class="btn btn-primary" data-do="copy" disabled>${esc(T[1])}</button>` +
      `<button type="button" class="btn" data-do="save" disabled>${esc(T[3])}</button><button type="button" class="btn" data-do="more" hidden>${esc(T[4])}</button></div>` +
      `<div class="share-to">${SITES.map((s, i) => `<button type="button" data-site="${i}"><svg viewBox="0 0 256 256" aria-hidden="true">${s[1]}</svg>${s[0]}</button>`).join("")}</div><p class="share-msg" role="status"></p>`;
    document.body.appendChild(box);
    const at = (k) => box.querySelector(`[data-do="${k}"]`), say = (s) => { box.querySelector(".share-msg").textContent = s; };
    let blob = null, file = null, src = null;

    const copy = async () => {
      if (!blob || !window.ClipboardItem || !navigator.clipboard) return false;
      try { await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); return true; } catch (err) { return false; }
    };
    box.addEventListener("click", async (ev) => {
      if (ev.target === box) { box.close(); return; }          // the dark area around it
      const b = ev.target.closest("button"), k = b && b.dataset.do;
      if (!b) return;
      if (k === "close") box.close();
      else if (k === "copy") {
        const ok = await copy();
        say(ok ? "" : T[6]);
        if (ok) { b.textContent = T[2]; setTimeout(() => { b.textContent = T[1]; }, 2000); }
      } else if (k === "save") {
        const a = document.createElement("a");
        a.href = src; a.download = file.name; a.click();
      } else if (k === "more") navigator.share({ files: [file], text: words + " " + o.url }).catch(() => {});
      else {
        const s = SITES[+b.dataset.site], ok = await copy();
        say(ok ? T[5] : "");
        window.open(s[2](o.url, words), "_blank", "noopener");
      }
    });
    box.addEventListener("keydown", (ev) => ev.stopPropagation());   // Escape closes this window, not the panel under it
    box.addEventListener("close", () => { if (src) URL.revokeObjectURL(src); box.remove(); if (from && from.focus) from.focus({ preventScroll: true }); });
    box.showModal();

    picture(o).then((b) => {
      blob = b;
      file = new File([b], "DipGod-" + String(o.id).replace(/[^\w.-]/g, "") + ".png", { type: "image/png" });
      src = URL.createObjectURL(b);
      const im = new Image();
      im.src = src; im.alt = words;
      box.querySelector(".share-pic").appendChild(im);
      at("copy").disabled = at("save").disabled = false;
      at("more").hidden = !(navigator.canShare && navigator.canShare({ files: [file] }));
    }).catch(() => say(T[6]));
  };
})();
