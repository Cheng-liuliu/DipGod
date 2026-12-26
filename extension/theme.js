/* the site's colours and the browser's language, for the extension's own pages */
document.adoptedStyleSheets = [DipGodCard.sheet(`:root { ${DipGodCard.LIGHT} } @media (prefers-color-scheme: dark) { :root { ${DipGodCard.DARK} } }` + DipGodCard.CSS)];
document.documentElement.lang = DipGodCard.t("lang");
document.querySelectorAll("[data-t]").forEach((e) => { e.textContent = DipGodCard.t(e.dataset.t); });
document.querySelectorAll("[data-label]").forEach((e) => {
  const text = DipGodCard.t(e.dataset.label);
  e.setAttribute("aria-label", text);
  if (e.title) e.title = text;
  if (e.placeholder) e.placeholder = text;
});
