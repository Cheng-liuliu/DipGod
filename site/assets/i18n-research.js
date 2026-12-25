/* Research tools, recent signals, what follows a pattern and holder sorting, in every language. */
(function () {
  var I = window.I18N;
  var KEYS = ("sig.today sig.week sig.month sig.date sig.since sig.none " +
    "pat.new pat.done pat.goal pat.fail pat.odds pat.reached pat.failed pat.neither pat.noedge pat.h.goal pat.h.fail pat.h.any " +
    "h.sort h.s.value h.s.chg h.s.count h.s.conc h.s.name h.anysize h.nomatch " +
    "r.falls r.years r.hold r.events r.levels r.season r.compare r.price " +
    "r.y.rose r.y.avg r.y.avgdd r.y.best r.y.worst r.y.year r.y.ret r.y.low r.y.sofar r.y.grid r.y.avgrow " +
    "r.h.once r.h.monthly r.h.from r.h.to r.h.put r.h.final r.h.gain r.h.ann r.h.fall r.h.value r.h.held r.h.up r.h.worst r.h.mid r.h.best r.h.any " +
    "r.e.event r.e.n r.e.last r.e.any r.e.drop3 r.e.gain3 r.e.down5 r.e.week5 r.e.off10 r.e.off20 r.e.high r.e.golden r.e.death r.e.vix30 r.e.date " +
    "r.c.add r.c.remove r.c.vol r.c.fall r.c.ret r.c.now").split(" ");
  var L = {
    en: `Today|1 week|1 month|Signal date|Since signal|No signal in the past month
New breakouts|60 days later|Target|Fails at|Target first {n}%, random day {m}%|Reached the target after {n} days|Failed after {n} days|Neither within 60 days|The target is one pattern height past the breakout. In past data no pattern reached it reliably more often than a random day.|Target first|Failed first|Target first, random day
Sort by|Portfolio size|Quarter change|Number of holdings|Largest position|Name|Any size|No holder fits.
Falls|Year by year|Buy and hold|What came next|By indicator level|Months|Compare|Price only, no dividends
Years that rose|Average year|Average deepest fall in a year|Best year|Worst year|Year|Full year|Deepest fall|so far|Every month|Average
Invest once|Add every month|From|To|Paid in|Value at the end|Gain|Per year|Deepest fall on the way|Value|Held for|Ended higher|Worst|Middle|Best|Per year, every possible start since {y}
Event|Times|Last time|Any day|Fell 3% or more in a day|Rose 3% or more in a day|Fell five days in a row|Fell 5% or more in a week|First close 10% below the high|First close 20% below the high|First new high in six months|50-day average crossed above the 200-day|50-day average crossed below the 200-day|VIX rose above 30|Date
Add a stock or ETF|Remove|Volatility|Deepest fall|Return|Price`,
    "zh-TW": `今天|近 1 週|近 1 個月|訊號日期|訊號後漲跌|近一個月沒有訊號
剛突破|60 天後|目標|失效|先到目標 {n}%，隨機日 {m}%|{n} 天後到達目標|{n} 天後失效|60 天內都沒到|目標為突破後再走一個型態高度。過去資料中，沒有任何型態能穩定地比隨機一天更常到達目標。|先到目標|先失效|隨機日先到目標
排序|持倉規模|季度變動|持股檔數|最大持股占比|名稱|不限規模|沒有符合的機構。
歷次下跌|逐年漲跌|買入持有|之後怎麼走|按指標位置|月份規律|走勢對比|僅計價格，不含股息
上漲年份|平均每年|年內最深跌幅平均|最好的一年|最差的一年|年份|全年|年內最深|至今|每個月的漲跌|平均
一次投入|每月追加|開始|結束|投入總額|期末價值|獲利|年化|途中最深跌幅|價值|持有時間|最後上漲|最差|中位|最好|年化報酬，{y} 年以來每一個可能的起點
事件|次數|上一次|任意一天|單日跌 3% 以上|單日漲 3% 以上|連跌五天|一週跌 5% 以上|收盤首次低於高點 10%|收盤首次低於高點 20%|半年來首次創新高|50 日均線升破 200 日均線|50 日均線跌破 200 日均線|VIX 升破 30|日期
加入股票或 ETF|移除|波動率|最深跌幅|報酬|價格`,
    ja: `今日|1週間|1か月|シグナル日|シグナル後|過去1か月にシグナルなし
ブレイク直後|60日後|目標|失敗ライン|目標先着 {n}%、任意の日 {m}%|{n}日後に目標到達|{n}日後に失敗|60日以内にどちらも未到達|目標はブレイクからパターンの高さ1つ分先。過去のデータでは、任意の日より安定して高い確率で目標に届いたパターンはありません。|目標に先着|先に失敗|任意の日の目標先着
並べ替え|運用額|四半期の増減|銘柄数|最大ポジション|名前|規模を問わない|該当する保有者はいません。
下落局面|年ごとの騰落|長期保有|その後の動き|指標の水準別|月別の傾向|比較|価格のみ、配当は含まず
上昇した年|1年の平均|年内最大下落の平均|最高の年|最悪の年|年|年間|年内最大下落|現時点|月ごとの騰落|平均
一括投資|毎月の積立|開始|終了|投資総額|最終評価額|利益|年率|途中の最大下落|評価額|保有期間|上昇で終了|最悪|中央値|最高|年率、{y}年以降のすべての開始時点
イベント|回数|前回|任意の日|1日で3%以上下落|1日で3%以上上昇|5日続落|1週間で5%以上下落|高値から10%下で初めて引け|高値から20%下で初めて引け|半年ぶりの高値更新|50日線が200日線を上抜け|50日線が200日線を下抜け|VIXが30を上抜け|日付
株式・ETFを追加|削除|変動率|最大下落|リターン|価格`,
    ko: `오늘|1주|1개월|신호일|신호 이후|최근 한 달간 신호 없음
새 돌파|60일 후|목표|실패선|목표 선도달 {n}%, 임의의 날 {m}%|{n}일 후 목표 도달|{n}일 후 실패|60일 내 둘 다 미도달|목표는 돌파 후 패턴 높이만큼 더 간 가격입니다. 과거 데이터에서 임의의 날보다 안정적으로 더 자주 목표에 도달한 패턴은 없습니다.|목표 먼저 도달|먼저 실패|임의의 날 목표 선도달
정렬|포트폴리오 규모|분기 변동|보유 종목 수|최대 비중 종목|이름|규모 무관|해당하는 보유자가 없습니다.
하락 구간|연도별 등락|매수 후 보유|그 후의 흐름|지표 수준별|월별 경향|비교|가격 기준, 배당 제외
상승한 해|연평균|연중 최대 낙폭 평균|최고의 해|최악의 해|연도|연간|연중 최대 낙폭|현재까지|월별 등락|평균
일시 투자|매월 추가|시작|종료|투입 총액|최종 가치|수익|연환산|기간 중 최대 낙폭|가치|보유 기간|상승 마감|최저|중간|최고|연환산, {y}년 이후 모든 시작 시점
사건|횟수|마지막|임의의 날|하루 3% 이상 하락|하루 3% 이상 상승|5일 연속 하락|일주일 5% 이상 하락|고점 대비 10% 아래 첫 마감|고점 대비 20% 아래 첫 마감|6개월 만의 신고가|50일선이 200일선 상향 돌파|50일선이 200일선 하향 돌파|VIX 30 상향 돌파|날짜
주식 또는 ETF 추가|삭제|변동성|최대 낙폭|수익률|가격`,
    de: `Heute|1 Woche|1 Monat|Signaltag|Seit dem Signal|Kein Signal im letzten Monat
Neue Ausbrüche|60 Tage später|Ziel|Gescheitert bei|Ziel zuerst {n} %, beliebiger Tag {m} %|Ziel nach {n} Tagen erreicht|Nach {n} Tagen gescheitert|Keines in 60 Tagen|Das Ziel liegt eine Musterhöhe hinter dem Ausbruch. In den bisherigen Daten erreichte es kein Muster verlässlich öfter als ein beliebiger Tag.|Ziel zuerst|Zuerst gescheitert|Ziel zuerst, beliebiger Tag
Sortieren|Depotgröße|Veränderung im Quartal|Anzahl Positionen|Größte Position|Name|Jede Größe|Kein Halter passt.
Rückgänge|Jahr für Jahr|Kaufen und halten|Was danach kam|Nach Indikatorstand|Monate|Vergleich|Nur Kurs, ohne Dividenden
Jahre mit Plus|Durchschnittsjahr|Ø tiefster Rückgang im Jahr|Bestes Jahr|Schlechtestes Jahr|Jahr|Gesamtjahr|Tiefster Rückgang|bisher|Jeder Monat|Durchschnitt
Einmal anlegen|Monatlich dazu|Von|Bis|Eingezahlt|Endwert|Gewinn|Pro Jahr|Tiefster Rückgang unterwegs|Wert|Haltedauer|Im Plus beendet|Schlechteste|Mittlere|Beste|Pro Jahr, jeder mögliche Start seit {y}
Ereignis|Anzahl|Zuletzt|Beliebiger Tag|3 % oder mehr Minus an einem Tag|3 % oder mehr Plus an einem Tag|Fünf Verlusttage in Folge|5 % oder mehr Minus in einer Woche|Erstmals 10 % unter dem Hoch|Erstmals 20 % unter dem Hoch|Erstes neues Hoch seit sechs Monaten|50-Tage-Linie steigt über die 200-Tage-Linie|50-Tage-Linie fällt unter die 200-Tage-Linie|VIX steigt über 30|Datum
Aktie oder ETF hinzufügen|Entfernen|Volatilität|Tiefster Rückgang|Rendite|Kurs`,
    fr: `Aujourd'hui|1 semaine|1 mois|Date du signal|Depuis le signal|Aucun signal depuis un mois
Nouvelles cassures|60 jours après|Objectif|Échec à|Objectif d'abord {n} %, jour quelconque {m} %|Objectif atteint après {n} jours|Échec après {n} jours|Ni l'un ni l'autre en 60 jours|L'objectif est à une hauteur de figure au-delà de la cassure. Dans les données passées, aucune figure ne l'atteint de façon fiable plus souvent qu'un jour quelconque.|Objectif d'abord|Échec d'abord|Objectif d'abord, jour quelconque
Trier par|Taille du portefeuille|Variation trimestrielle|Nombre de lignes|Première position|Nom|Toutes tailles|Aucun détenteur ne correspond.
Baisses|Année par année|Acheter et conserver|Et ensuite ?|Par niveau d'indicateur|Mois|Comparer|Cours seuls, hors dividendes
Années en hausse|Année moyenne|Repli annuel maximal moyen|Meilleure année|Pire année|Année|Année entière|Repli maximal|à ce jour|Chaque mois|Moyenne
Versement unique|Ajout mensuel|De|À|Total versé|Valeur finale|Gain|Par an|Repli maximal en route|Valeur|Durée|Terminé en hausse|Pire|Médiane|Meilleur|Par an, tous les départs possibles depuis {y}
Événement|Fois|Dernière fois|Jour quelconque|Baisse de 3 % ou plus en un jour|Hausse de 3 % ou plus en un jour|Cinq baisses de suite|Baisse de 5 % ou plus en une semaine|Première clôture 10 % sous le sommet|Première clôture 20 % sous le sommet|Premier sommet en six mois|La moyenne 50 j passe au-dessus de la 200 j|La moyenne 50 j passe sous la 200 j|Le VIX dépasse 30|Date
Ajouter une action ou un ETF|Retirer|Volatilité|Repli maximal|Performance|Cours`,
    nl: `Vandaag|1 week|1 maand|Signaaldatum|Sinds signaal|Geen signaal in de afgelopen maand
Nieuwe uitbraken|60 dagen later|Doel|Mislukt bij|Doel eerst {n}%, willekeurige dag {m}%|Doel bereikt na {n} dagen|Mislukt na {n} dagen|Geen van beide in 60 dagen|Het doel ligt één patroonhoogte voorbij de uitbraak. In eerdere data haalde geen patroon dat betrouwbaar vaker dan een willekeurige dag.|Doel eerst|Eerst mislukt|Doel eerst, willekeurige dag
Sorteren op|Portefeuillegrootte|Kwartaalmutatie|Aantal posities|Grootste positie|Naam|Elke grootte|Geen houder past.
Dalingen|Jaar na jaar|Kopen en houden|Wat erna kwam|Per indicatorniveau|Maanden|Vergelijken|Alleen koers, zonder dividend
Jaren met winst|Gemiddeld jaar|Gemiddeld diepste daling per jaar|Beste jaar|Slechtste jaar|Jaar|Heel jaar|Diepste daling|tot nu toe|Elke maand|Gemiddeld
Eenmalige inleg|Maandelijks erbij|Van|Tot|Ingelegd|Eindwaarde|Winst|Per jaar|Diepste daling onderweg|Waarde|Aangehouden|Hoger geëindigd|Slechtste|Midden|Beste|Per jaar, elk mogelijk begin sinds {y}
Gebeurtenis|Keren|Laatste keer|Willekeurige dag|Daalde 3% of meer op een dag|Steeg 3% of meer op een dag|Vijf dagen op rij gedaald|Daalde 5% of meer in een week|Eerste slot 10% onder de top|Eerste slot 20% onder de top|Eerste nieuwe top in zes maanden|50-daags gemiddelde boven het 200-daagse|50-daags gemiddelde onder het 200-daagse|VIX boven 30|Datum
Aandeel of ETF toevoegen|Verwijderen|Volatiliteit|Diepste daling|Rendement|Koers`,
    es: `Hoy|1 semana|1 mes|Fecha de la señal|Desde la señal|Sin señales en el último mes
Nuevas rupturas|60 días después|Objetivo|Falla en|Objetivo antes {n} %, día cualquiera {m} %|Objetivo alcanzado tras {n} días|Falló tras {n} días|Ninguno en 60 días|El objetivo está a una altura del patrón más allá de la ruptura. En los datos pasados, ningún patrón lo alcanzó con fiabilidad más a menudo que un día cualquiera.|Objetivo antes|Falla antes|Objetivo antes, día cualquiera
Ordenar por|Tamaño de la cartera|Cambio trimestral|Número de posiciones|Mayor posición|Nombre|Cualquier tamaño|Ningún titular encaja.
Caídas|Año a año|Comprar y mantener|Qué pasó después|Por nivel de indicador|Meses|Comparar|Solo precio, sin dividendos
Años al alza|Año medio|Caída máxima anual media|Mejor año|Peor año|Año|Año completo|Caída máxima|hasta ahora|Cada mes|Media
Inversión única|Aporte mensual|Desde|Hasta|Total aportado|Valor final|Ganancia|Al año|Caída máxima en el camino|Valor|Duración|Terminó al alza|Peor|Mediana|Mejor|Al año, todos los inicios posibles desde {y}
Evento|Veces|Última vez|Cualquier día|Cayó un 3 % o más en un día|Subió un 3 % o más en un día|Cinco días seguidos a la baja|Cayó un 5 % o más en una semana|Primer cierre un 10 % bajo el máximo|Primer cierre un 20 % bajo el máximo|Primer máximo en seis meses|La media de 50 días supera la de 200|La media de 50 días cae bajo la de 200|El VIX supera 30|Fecha
Añadir acción o ETF|Quitar|Volatilidad|Caída máxima|Rentabilidad|Precio`
  };
  Object.keys(L).forEach(function (loc) {
    var v = L[loc].split(/[|\n]/), ex = I.extra[loc] || (I.extra[loc] = {});
    if (v.length !== KEYS.length) throw new Error("i18n-research " + loc + ": " + v.length + " of " + KEYS.length);
    KEYS.forEach(function (k, i) { ex[k] = v[i]; });
  });
})();
