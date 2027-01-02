/* Insider trades and company figures, in every language. */
(function () {
  var I = window.I18N;
  var KEYS = ("nav.insiders ins.title ins.big ins.share ins.buy ins.sell ins.people ins.value ins.last ins.any ins.n ins.sectors ins.none " +
    "ins.trades ins.type ins.bought ins.sold ins.shares ins.date ins.plan " +
    "role.ceo role.cfo role.coo role.pres role.chair role.officer role.director " +
    "fin.title fin.a fin.q fin.rev fin.net fin.fcf fin.grow fin.five fin.margin fin.year scr.filters scr.clear key.five key.among").split(" ");
  var L = {
    en: `Insiders|What insiders buy and sell|Largest purchases this month|Share of companies with insiders buying|Buying|Selling|People|Value|Latest|Any number of people|{n} or more people|All sectors|No stock fits.
Insider trades|Trade|Bought|Sold|Shares|Date|planned
CEO|CFO|COO|President|Chair|Officer|Director
Financials|Annual|Quarterly|Revenue|Net income|Free cash flow|Revenue growth|Growth per year, 5 years|Net margin|Year to|Filters|Clear|5-year median {v}|Above {v}% of companies`,
    "zh-TW": `內部人|高層買了什麼、賣了什麼|本月最大買入|有內部人買入的公司占比|買入|賣出|人數|金額|最近|不限人數|{n} 人以上|所有板塊|沒有符合的股票。
內部人交易|交易|買入|賣出|股數|日期|預定計畫
執行長|財務長|營運長|總裁|董事長|高階主管|董事
公司財務|年度|季度|營收|淨利|自由現金流|營收成長|5 年平均年成長|淨利率|截至|篩選|清除|5 年中位數 {v}|高於 {v}% 的公司`,
    ja: `インサイダー|役員の売買|今月の大口買い|役員が買った企業の割合|買い|売り|人数|金額|直近|人数を問わない|{n}人以上|全セクター|該当する銘柄はありません。
役員の売買|売買|買い|売り|株数|日付|計画済み
CEO|CFO|COO|社長|会長|役員|取締役
業績|年次|四半期|売上高|純利益|フリーCF|売上高成長率|5年間の年平均成長率|純利益率|決算期|絞り込み|クリア|5年中央値 {v}|{v}%の企業より上`,
    ko: `내부자|내부자가 사고판 주식|이달의 최대 매수|내부자가 매수한 기업 비율|매수|매도|인원|금액|최근|인원 무관|{n}명 이상|모든 섹터|해당하는 종목이 없습니다.
내부자 거래|거래|매수|매도|주식 수|날짜|사전 계획
CEO|CFO|COO|사장|의장|임원|이사
재무|연간|분기|매출|순이익|잉여현금흐름|매출 성장률|5년 연평균 성장률|순이익률|결산|필터|초기화|5년 중앙값 {v}|기업 {v}%보다 높음`,
    de: `Insider|Was Insider kaufen und verkaufen|Größte Käufe des Monats|Anteil der Firmen mit Insiderkäufen|Käufe|Verkäufe|Personen|Wert|Zuletzt|Beliebig viele Personen|Ab {n} Personen|Alle Sektoren|Keine Aktie passt.
Insidergeschäfte|Geschäft|Kauf|Verkauf|Aktien|Datum|geplant
CEO|CFO|COO|Präsident|Vorsitz|Führungskraft|Direktor
Finanzen|Jährlich|Quartal|Umsatz|Nettogewinn|Freier Cashflow|Umsatzwachstum|Wachstum pro Jahr, 5 Jahre|Nettomarge|Jahr bis|Filter|Zurücksetzen|5-Jahres-Median {v}|Höher als {v} % der Firmen`,
    fr: `Initiés|Ce que les initiés achètent et vendent|Plus gros achats du mois|Part des sociétés avec achats d’initiés|Achats|Ventes|Personnes|Montant|Dernier|Toutes|{n} personnes ou plus|Tous les secteurs|Aucune action ne correspond.
Opérations d’initiés|Opération|Achat|Vente|Actions|Date|planifiée
CEO|CFO|COO|Directeur général délégué|Président|Dirigeant|Administrateur
Finances|Annuel|Trimestriel|Chiffre d’affaires|Résultat net|Flux de trésorerie libre|Croissance du CA|Croissance par an, 5 ans|Marge nette|Exercice clos|Filtres|Effacer|Médiane sur 5 ans {v}|Devant {v} % des sociétés`,
    nl: `Insiders|Wat insiders kopen en verkopen|Grootste aankopen deze maand|Aandeel bedrijven met insideraankopen|Kopen|Verkopen|Personen|Waarde|Laatste|Elk aantal personen|{n} of meer personen|Alle sectoren|Geen aandeel past.
Insidertransacties|Transactie|Gekocht|Verkocht|Aandelen|Datum|gepland
CEO|CFO|COO|President|Voorzitter|Bestuurder|Commissaris
Financieel|Jaar|Kwartaal|Omzet|Nettowinst|Vrije kasstroom|Omzetgroei|Groei per jaar, 5 jaar|Nettomarge|Jaar tot|Filters|Wissen|Mediaan 5 jaar {v}|Hoger dan {v}% van de bedrijven`,
    es: `Directivos|Qué compran y venden los directivos|Mayores compras del mes|Porcentaje de empresas con compras de directivos|Compras|Ventas|Personas|Importe|Último|Cualquier número de personas|{n} o más personas|Todos los sectores|Ninguna acción encaja.
Operaciones de directivos|Operación|Compra|Venta|Acciones|Fecha|planificada
CEO|CFO|COO|Presidente ejecutivo|Presidente|Directivo|Consejero
Finanzas|Anual|Trimestral|Ingresos|Beneficio neto|Flujo de caja libre|Crecimiento de ingresos|Crecimiento anual, 5 años|Margen neto|Ejercicio hasta|Filtros|Borrar|Mediana de 5 años {v}|Por encima del {v} % de las empresas`
  };
  Object.keys(L).forEach(function (loc) {
    var v = L[loc].split(/[|\n]/), ex = I.extra[loc] || (I.extra[loc] = {});
    if (v.length !== KEYS.length) throw new Error("i18n-company " + loc + ": " + v.length + " of " + KEYS.length);
    KEYS.forEach(function (k, i) { ex[k] = v[i]; });
  });
})();
