/* Figures the way the page's language writes them: 1,234.56 in English, 1.234,56 in German, Dutch and
   Spanish, 1 234,56 in French. Takes a figure written the English way, also one with a sign or a unit
   around it. pipeline/localize.py does the same for the figures that are in the HTML. */
window.DIPGOD_NUM = function (text, lang) {
  var s = { de: ".,", nl: ".,", es: ".,", fr: "\u202f," }[lang || document.documentElement.lang];
  return s ? String(text).replace(/(\d)([.,])(?=\d)/g, function (m, d, c) { return d + s[c === "," ? 0 : 1]; }) : String(text);
};
