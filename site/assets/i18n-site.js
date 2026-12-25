/* Copy shared by the landing page, FAQ, About and 404: one line per key, in every language. */
(function () {
  var KEYS = ("s.signin s.open s.signals s.home s.faq s.about s.contact mine.privacy mine.terms footer.disc theme.system theme.light theme.dark a11y.skip " +
    "how.h how.1h how.1p how.2h how.2p how.3h how.3p mod.insiders mod.patterns mod.fin " +
    "faq.short faq.all q1 a1 q2 a2 q3 a3 q4 a4 q5 a5").split(" ");
  var L = {
    en: `Sign in
Open DipGod
See the latest signals
Home
FAQ
About
Contact
Privacy
Terms
For research and learning only. Not investment advice.
System
Light
Dark
Skip to content
How it works
See what just signaled
New buy and sell signals are in after each close.
Open the chart
Find every past signal on it, and how each one turned out.
Star it
Get an email the day it signals again.
What executives and directors buy and sell in their own company.
Stocks breaking out right now, with a target price.
Revenue, profit and cash flow, year by year.
Common questions
All questions
What do “Oversold” and “Overheated” mean?
Oversold is a buy signal: the price has fallen hard and closed at its lowest in about six months. Overheated is a sell signal: it has climbed hard and closed at its highest in about a year. “Hard” is measured against how much that stock usually moves.
How often does a stock get a signal?
Rarely. Most stocks get one to three signals a year.
When do new signals appear?
Once per trading day, usually within a few hours of the US market close. Prices are closing prices, not live quotes.
Should I buy every time there is a buy signal?
No. A signal describes the price, not the company, and a stock that has fallen hard can keep falling. Open the chart, see how its past signals turned out, and decide for yourself.
Is it free, and do I need an account?
DipGod is free, and you can use it without an account. Sign in with Google to keep your watchlist on every device and get email alerts.`,
    "zh-TW": `登入
開啟 DipGod
查看最新訊號
首頁
常見問題
關於我們
聯絡我們
隱私權政策
服務條款
僅供研究與學習，不構成投資建議。
跟隨系統
淺色
深色
跳到主要內容
三步就上手
看看誰剛出訊號
每天收盤後更新買點和賣點。
打開走勢圖
過去每一次訊號和後來的結果都在圖上。
加上星號
下次再出訊號，當天就寄信給你。
高階主管和董事買賣自家股票的紀錄。
正在突破的股票，附上目標價。
逐年的營收、獲利與現金流。
常見問題
查看全部問題
「超跌」和「過熱」是什麼意思？
超跌是買進訊號：股價大跌，收在約半年來的最低點。過熱是賣出訊號：股價大漲，收在約一年來的最高點。漲跌算不算「大」，是跟這檔股票平常的波動相比。
一檔股票多久會出一次訊號？
不常出現。大多數股票一年只有一到三次。
新訊號什麼時候更新？
每個交易日一次，通常在美股收盤後幾小時內。顯示的是收盤價，不是即時報價。
出現買進訊號就該買嗎？
不是。訊號看的是價格，不是公司好壞，大跌的股票還可能繼續跌。先打開走勢圖，看看它過去的訊號結果如何，再自己決定。
要付費嗎？需要註冊嗎？
DipGod 免費，不註冊也能用。用 Google 登入後，自選股會在所有裝置同步，還能收到郵件提醒。`,
    ja: `ログイン
DipGod を開く
最新のシグナルを見る
ホーム
よくある質問
DipGod について
お問い合わせ
プライバシー
利用規約
調査・学習用です。投資助言ではありません。
システム
ライト
ダーク
本文へ移動
使い方は 3 ステップ
シグナルが出た銘柄を見る
毎日の引け後に、新しい売買シグナルが出そろいます。
チャートを開く
過去のシグナルとその後の結果がすべてわかります。
星をつける
次にシグナルが出た日にメールが届きます。
役員や取締役による自社株の売買。
いまブレイクしている銘柄と目標株価。
売上、利益、キャッシュフローの推移を年ごとに。
よくある質問
すべての質問を見る
「売られすぎ」「過熱」とは何ですか？
「売られすぎ」は買いシグナルで、株価が大きく下げ、約半年ぶりの安値で引けた状態です。「過熱」は売りシグナルで、大きく上げ、約 1 年ぶりの高値で引けた状態です。大きいかどうかは、その銘柄のふだんの値動きを基準に判断します。
シグナルはどのくらいの頻度で出ますか？
多くはありません。ほとんどの銘柄で年に 1〜3 回です。
新しいシグナルはいつ出ますか？
取引日ごとに 1 回、通常は米国市場の引け後数時間以内です。表示しているのは終値で、リアルタイムの株価ではありません。
買いシグナルが出たら必ず買うべきですか？
いいえ。シグナルが示すのは株価の状態で、会社の良し悪しではありません。大きく下げた銘柄がさらに下がることもあります。チャートで過去のシグナルの結果を確かめ、ご自身で判断してください。
無料ですか？アカウントは必要ですか？
DipGod は無料で、アカウントなしでも使えます。Google でログインすると、ウォッチリストをすべての端末で同期でき、メール通知も受け取れます。`,
    ko: `로그인
DipGod 열기
최신 신호 보기
홈
자주 묻는 질문
DipGod 소개
문의
개인정보 처리방침
이용약관
연구와 학습용이며 투자 조언이 아닙니다.
시스템
라이트
다크
본문으로 이동
세 단계면 됩니다
방금 신호가 뜬 종목 보기
장 마감 후 매일 새 매수·매도 신호가 올라옵니다.
차트 열기
과거의 모든 신호와 그 결과를 확인하세요.
별표 누르기
다시 신호가 뜨는 날 이메일로 알려 드립니다.
임원과 이사가 자사 주식을 사고판 기록.
지금 돌파 중인 종목과 목표가.
연도별 매출, 이익, 현금흐름.
자주 묻는 질문
모든 질문 보기
‘과매도’와 ‘과열’은 무슨 뜻인가요?
과매도는 매수 신호로, 주가가 크게 떨어져 약 6개월 만의 최저가로 마감했다는 뜻입니다. 과열은 매도 신호로, 크게 올라 약 1년 만의 최고가로 마감했다는 뜻입니다. 크게 움직였는지는 그 종목의 평소 변동 폭을 기준으로 판단합니다.
신호는 얼마나 자주 나오나요?
드뭅니다. 대부분의 종목은 1년에 한 번에서 세 번입니다.
새 신호는 언제 나오나요?
거래일마다 한 번, 보통 미국 장 마감 후 몇 시간 안에 나옵니다. 표시되는 가격은 실시간 시세가 아니라 종가입니다.
매수 신호가 나올 때마다 사야 하나요?
아닙니다. 신호는 회사가 아니라 가격의 상태를 말해 주며, 크게 떨어진 종목이 더 떨어질 수도 있습니다. 차트에서 과거 신호의 결과를 확인하고 직접 판단하세요.
무료인가요? 계정이 필요한가요?
DipGod은 무료이며 계정 없이도 쓸 수 있습니다. Google로 로그인하면 모든 기기에서 관심 목록이 동기화되고 이메일 알림을 받을 수 있습니다.`,
    de: `Anmelden
DipGod öffnen
Aktuelle Signale ansehen
Startseite
Häufige Fragen
Über uns
Kontakt
Datenschutz
Nutzungsbedingungen
Nur für Forschung und Lehre. Keine Anlageberatung.
System
Hell
Dunkel
Zum Inhalt
So funktioniert es
Sieh, was gerade ein Signal hat
Neue Kauf- und Verkaufssignale stehen nach jedem Börsenschluss bereit.
Öffne den Chart
Dort findest du jedes frühere Signal und was daraus wurde.
Setze einen Stern
Du bekommst eine E-Mail, sobald es wieder ein Signal gibt.
Was Vorstände und Aufsichtsräte an eigenen Aktien kaufen und verkaufen.
Aktien, die gerade ausbrechen, mit Kursziel.
Umsatz, Gewinn und Cashflow, Jahr für Jahr.
Häufige Fragen
Alle Fragen
Was bedeuten „Überverkauft“ und „Überhitzt“?
Überverkauft ist ein Kaufsignal: Der Kurs ist stark gefallen und schließt so tief wie seit rund sechs Monaten nicht. Überhitzt ist ein Verkaufssignal: Der Kurs ist stark gestiegen und schließt so hoch wie seit rund einem Jahr nicht. Was „stark“ heißt, richtet sich nach den üblichen Schwankungen der Aktie.
Wie oft bekommt eine Aktie ein Signal?
Selten. Bei den meisten Aktien sind es ein bis drei Signale im Jahr.
Wann erscheinen neue Signale?
Einmal pro Handelstag, meist wenige Stunden nach dem US-Börsenschluss. Angezeigt werden Schlusskurse, keine Echtzeitkurse.
Soll ich bei jedem Kaufsignal kaufen?
Nein. Ein Signal beschreibt den Kurs, nicht das Unternehmen, und eine stark gefallene Aktie kann weiter fallen. Öffne den Chart, sieh dir an, was aus früheren Signalen wurde, und entscheide selbst.
Kostet es etwas, und brauche ich ein Konto?
DipGod ist kostenlos und funktioniert ohne Konto. Wenn du dich mit Google anmeldest, hast du deine Watchlist auf jedem Gerät und bekommst Hinweise per E-Mail.`,
    fr: `Se connecter
Ouvrir DipGod
Voir les derniers signaux
Accueil
Questions fréquentes
À propos
Contact
Confidentialité
Conditions
À but de recherche et d'apprentissage. Pas un conseil en investissement.
Système
Clair
Sombre
Aller au contenu
Comment ça marche
Voyez ce qui vient de donner un signal
Les nouveaux signaux d'achat et de vente arrivent après chaque clôture.
Ouvrez le graphique
Tous les signaux passés y figurent, avec leur résultat.
Ajoutez une étoile
Vous recevez un e-mail le jour du prochain signal.
Ce que les dirigeants et administrateurs achètent et vendent dans leur propre société.
Les actions en pleine cassure, avec un objectif de cours.
Chiffre d'affaires, bénéfice et trésorerie, année par année.
Questions fréquentes
Toutes les questions
Que veulent dire « Survendu » et « Surchauffe » ?
Survendu est un signal d'achat : le cours a fortement baissé et clôture au plus bas depuis environ six mois. Surchauffe est un signal de vente : il a fortement monté et clôture au plus haut depuis environ un an. « Fortement » se mesure par rapport aux variations habituelles de l'action.
À quelle fréquence une action donne-t-elle un signal ?
Rarement. La plupart des actions en donnent un à trois par an.
Quand les nouveaux signaux paraissent-ils ?
Une fois par jour de bourse, en général quelques heures après la clôture américaine. Les prix affichés sont des cours de clôture, pas des cours en direct.
Faut-il acheter à chaque signal d'achat ?
Non. Un signal décrit le cours, pas l'entreprise, et une action qui a beaucoup baissé peut baisser encore. Ouvrez le graphique, regardez ce qu'ont donné les signaux passés, puis décidez vous-même.
Est-ce gratuit, et faut-il un compte ?
DipGod est gratuit et s'utilise sans compte. Connectez-vous avec Google pour retrouver votre liste sur tous vos appareils et recevoir les alertes par e-mail.`,
    nl: `Inloggen
Open DipGod
Bekijk de nieuwste signalen
Home
Veelgestelde vragen
Over ons
Contact
Privacy
Voorwaarden
Alleen voor onderzoek en leren. Geen beleggingsadvies.
Systeem
Licht
Donker
Naar de inhoud
Zo werkt het
Zie wat net een signaal gaf
Nieuwe koop- en verkoopsignalen staan klaar na elk slot.
Open de grafiek
Je vindt er elk eerder signaal en hoe het afliep.
Geef een ster
Je krijgt een e-mail op de dag van het volgende signaal.
Wat bestuurders en commissarissen kopen en verkopen in hun eigen bedrijf.
Aandelen die nu uitbreken, met een koersdoel.
Omzet, winst en kasstroom, jaar na jaar.
Veelgestelde vragen
Alle vragen
Wat betekenen ‘Oververkocht’ en ‘Oververhit’?
Oververkocht is een koopsignaal: de koers is hard gedaald en sluit op het laagste punt in ongeveer zes maanden. Oververhit is een verkoopsignaal: de koers is hard gestegen en sluit op het hoogste punt in ongeveer een jaar. Wat ‘hard’ is, hangt af van hoeveel het aandeel normaal beweegt.
Hoe vaak krijgt een aandeel een signaal?
Zelden. De meeste aandelen krijgen er één tot drie per jaar.
Wanneer verschijnen nieuwe signalen?
Eén keer per handelsdag, meestal binnen een paar uur na het slot van de Amerikaanse beurs. Je ziet slotkoersen, geen realtime koersen.
Moet ik kopen bij elk koopsignaal?
Nee. Een signaal beschrijft de koers, niet het bedrijf, en een aandeel dat hard is gedaald kan verder dalen. Open de grafiek, kijk hoe eerdere signalen afliepen en beslis zelf.
Is het gratis, en heb ik een account nodig?
DipGod is gratis en werkt zonder account. Log in met Google om je volglijst op elk apparaat te hebben en meldingen per e-mail te krijgen.`,
    es: `Iniciar sesión
Abrir DipGod
Ver las últimas señales
Inicio
Preguntas frecuentes
Quiénes somos
Contacto
Privacidad
Términos
Solo para investigación y aprendizaje. No es asesoramiento de inversión.
Sistema
Claro
Oscuro
Ir al contenido
Cómo funciona
Mira qué acaba de dar señal
Las nuevas señales de compra y venta llegan tras cada cierre.
Abre el gráfico
Verás todas las señales pasadas y cómo acabó cada una.
Márcala con una estrella
Recibirás un correo el día que vuelva a dar señal.
Lo que directivos y consejeros compran y venden de su propia empresa.
Acciones que están rompiendo ahora, con precio objetivo.
Ingresos, beneficio y flujo de caja, año a año.
Preguntas frecuentes
Todas las preguntas
¿Qué significan «Sobrevendido» y «Sobrecalentado»?
Sobrevendido es una señal de compra: el precio ha caído con fuerza y cierra en su nivel más bajo en unos seis meses. Sobrecalentado es una señal de venta: ha subido con fuerza y cierra en su nivel más alto en alrededor de un año. «Con fuerza» se mide según lo que suele moverse esa acción.
¿Cada cuánto da señal una acción?
Pocas veces. La mayoría da entre una y tres señales al año.
¿Cuándo aparecen las señales nuevas?
Una vez por día de bolsa, normalmente pocas horas después del cierre en EE. UU. Los precios son de cierre, no en tiempo real.
¿Debo comprar con cada señal de compra?
No. Una señal describe el precio, no la empresa, y una acción que ha caído mucho puede seguir cayendo. Abre el gráfico, mira cómo acabaron sus señales pasadas y decide por tu cuenta.
¿Es gratis? ¿Necesito una cuenta?
DipGod es gratis y puedes usarlo sin cuenta. Inicia sesión con Google para tener tu lista en todos tus dispositivos y recibir alertas por correo.`
  };
  window.DIPGOD_SITE = window.DIPGOD_SITE || {};
  window.DIPGOD_SITE_ADD = function (keys, packs) {
    Object.keys(packs).forEach(function (loc) {
      var v = packs[loc].split("\n"), out = window.DIPGOD_SITE[loc] || (window.DIPGOD_SITE[loc] = {});
      if (v.length !== keys.length) throw new Error("site copy " + loc + ": " + v.length + " of " + keys.length);
      keys.forEach(function (k, i) { out[k] = v[i]; });
    });
  };
  window.DIPGOD_SITE_ADD(KEYS, L);
})();
