/* the site's colours, for the extension's own pages */
document.adoptedStyleSheets = [DipGodCard.sheet(`:root { ${DipGodCard.LIGHT} } @media (prefers-color-scheme: dark) { :root { ${DipGodCard.DARK} } }` + DipGodCard.CSS)];
