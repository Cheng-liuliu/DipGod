/* Copy shared by the landing page, FAQ, About and 404: one line per key, in every language. */
(function () {
  var KEYS = ("s.signin s.account s.open s.signals s.home s.faq s.about s.contact mine.privacy mine.terms footer.disc a11y.skip mod.fin faq.short faq.all q1 a1 q2 a2 q3 a3 q4 a4 q5 a5 f.about f.rights w.buy w.sell " +
    "n.features n.tools n.learn n.all n.h n.p n.g.main n.g.market n.g.ref n.overview n.screener n.patterns n.mine n.indicators n.sectors n.global n.crypto n.holdings n.insiders n.research d.overview d.screener d.patterns d.mine d.indicators d.sectors d.global d.crypto d.holdings d.insiders d.research f.ind").split(" ");
  var L = {
    en: `Sign in
Account
Open DipGod
See the latest signals
Home
FAQ
About
Contact
Privacy
Terms
For research and learning only. Not investment advice.
Skip to content
Revenue, profit and cash flow
Common questions
All questions
What are your signals?
Relatively good moments to buy or sell a stock. For each one we combine how far and how fast the price has moved, how much it normally swings, and where it stands against its past highs and lows.
How often does a stock get a signal?
Rarely. Most stocks get one to three signals a year.
When do new signals appear?
Once per trading day, usually within a few hours of the US market close. Prices are closing prices, not live quotes.
Should I buy every time there is a buy signal?
No. A signal describes the price, not the company, and a stock that has fallen hard can keep falling. Open the chart, see how its past signals turned out, and decide for yourself.
Is it free, and do I need an account?
DipGod is free, and you can use it without an account. Sign in with Google to keep your watchlist on every device and get email alerts.
Buy and sell signals for thousands of stocks and ETFs, new every trading day.
All rights reserved.
after buy signal
after sell signal
Features
Tools
Learn
All features
Stock signals and market data
Updated every trading day. Free.
Essentials
Market
Reference
Overview
Signals
Chart patterns
My stocks
Indicators
Sectors
Global
Crypto
Holdings
Insiders
Research
Is the market bullish or bearish today?
Good times to buy and sell
Breakouts with a price target
Your watchlist, with email alerts
Rates, inflation, jobs and volatility
Best and worst sectors today
World stock markets and currencies
Crypto Fear and Greed Index
What Buffett and top funds buy
When CEOs buy their own stock
Every market crash since 1928
All indicators`,
    "zh-TW": `登入
個人中心
開啟 DipGod
查看最新訊號
首頁
常見問題
關於我們
聯絡我們
隱私權政策
服務條款
僅供研究與學習，不構成投資建議。
跳到主要內容
營收、獲利與現金流
常見問題
查看全部問題
你們的訊號是什麼？
是我們算出來、相對較好的買點和賣點。每檔股票都會綜合漲跌的幅度和速度、平常的波動大小，以及目前價格相對過去高低點的位置。
一檔股票多久會出一次訊號？
不常出現。大多數股票一年只有一到三次。
新訊號什麼時候更新？
每個交易日一次，通常在美股收盤後幾小時內。顯示的是收盤價，不是即時報價。
出現買進訊號就該買嗎？
不是。訊號看的是價格，不是公司好壞，大跌的股票還可能繼續跌。先打開走勢圖，看看它過去的訊號結果如何，再自己決定。
要付費嗎？需要註冊嗎？
DipGod 免費，不註冊也能用。用 Google 登入後，自選股會在所有裝置同步，還能收到郵件提醒。
數千檔股票和 ETF 的買賣訊號，每個交易日更新。
版權所有。
買入訊號後
賣出訊號後
功能
工具
學堂
所有功能
股票買賣訊號與市場數據
每個交易日更新，完全免費。
核心功能
市場
資料
概覽
訊號
型態選股
我的股票
指標
板塊
全球
加密
持倉
內部人
研究
今天股市偏多還是偏空？
相對較好的買點和賣點
剛突破的股票，附目標價
自選清單與郵件提醒
利率、通膨、就業與波動率
今天最強與最弱的板塊
全球股市與匯率
加密貨幣恐懼與貪婪指數
巴菲特與頂級基金買了什麼
執行長何時買進自家股票
1928 年以來的每次大跌
所有指標`,
    ja: `ログイン
マイページ
DipGod を開く
最新のシグナルを見る
ホーム
よくある質問
DipGod について
お問い合わせ
プライバシー
利用規約
調査・学習用です。投資助言ではありません。
本文へ移動
売上、利益、キャッシュフロー
よくある質問
すべての質問を見る
シグナルとは何ですか？
比較的よい買いどき・売りどきを計算したものです。銘柄ごとに、値動きの大きさと速さ、ふだんの変動幅、過去の高値・安値に対する位置を組み合わせて判定します。
シグナルはどのくらいの頻度で出ますか？
多くはありません。ほとんどの銘柄で年に 1〜3 回です。
新しいシグナルはいつ出ますか？
取引日ごとに 1 回、通常は米国市場の引け後数時間以内です。表示しているのは終値で、リアルタイムの株価ではありません。
買いシグナルが出たら必ず買うべきですか？
いいえ。シグナルが示すのは株価の状態で、会社の良し悪しではありません。大きく下げた銘柄がさらに下がることもあります。チャートで過去のシグナルの結果を確かめ、ご自身で判断してください。
無料ですか？アカウントは必要ですか？
DipGod は無料で、アカウントなしでも使えます。Google でログインすると、ウォッチリストをすべての端末で同期でき、メール通知も受け取れます。
数千の株式と ETF の売買シグナルを、取引日ごとに更新。
無断転載を禁じます。
買いシグナル後
売りシグナル後
機能
ツール
学ぶ
すべての機能
株の売買シグナルと市場データ
取引日ごとに更新。無料。
基本
市場
資料
概要
シグナル
チャートパターン
マイ銘柄
指標
セクター
世界
暗号資産
保有銘柄
インサイダー
リサーチ
今日の相場は強気か弱気か
買い時と売り時
目標価格つきのブレイクアウト
ウォッチリストとメール通知
金利、物価、雇用、変動率
好調なセクターと不調なセクター
世界の株価指数と為替
仮想通貨の恐怖強欲指数
バフェットや有力ファンドの売買
CEO が自社株を買ったとき
1928年以降のすべての暴落
すべての指標`,
    ko: `로그인
마이페이지
DipGod 열기
최신 신호 보기
홈
자주 묻는 질문
DipGod 소개
문의
개인정보 처리방침
이용약관
연구와 학습용이며 투자 조언이 아닙니다.
본문으로 이동
매출, 이익, 현금흐름
자주 묻는 질문
모든 질문 보기
신호란 무엇인가요?
비교적 사기 좋은 때와 팔기 좋은 때를 계산한 것입니다. 종목마다 가격이 움직인 폭과 속도, 평소 변동 폭, 과거 고점과 저점 대비 위치를 종합합니다.
신호는 얼마나 자주 나오나요?
드뭅니다. 대부분의 종목은 1년에 한 번에서 세 번입니다.
새 신호는 언제 나오나요?
거래일마다 한 번, 보통 미국 장 마감 후 몇 시간 안에 나옵니다. 표시되는 가격은 실시간 시세가 아니라 종가입니다.
매수 신호가 나올 때마다 사야 하나요?
아닙니다. 신호는 회사가 아니라 가격의 상태를 말해 주며, 크게 떨어진 종목이 더 떨어질 수도 있습니다. 차트에서 과거 신호의 결과를 확인하고 직접 판단하세요.
무료인가요? 계정이 필요한가요?
DipGod은 무료이며 계정 없이도 쓸 수 있습니다. Google로 로그인하면 모든 기기에서 관심 목록이 동기화되고 이메일 알림을 받을 수 있습니다.
수천 개 주식과 ETF의 매수·매도 신호를 거래일마다 새로 제공합니다.
모든 권리 보유.
매수 신호 후
매도 신호 후
기능
도구
배우기
모든 기능
주식 매매 신호와 시장 데이터
거래일마다 업데이트. 무료.
핵심
시장
자료
개요
신호
차트 패턴
내 종목
지표
섹터
글로벌
암호화폐
보유 종목
내부자
리서치
오늘 시장은 강세일까, 약세일까
사고팔기 좋은 시점
목표가가 있는 돌파 종목
관심 종목과 이메일 알림
금리, 물가, 고용, 변동성
오늘 강한 섹터와 약한 섹터
세계 증시와 환율
암호화폐 공포·탐욕 지수
버핏과 유명 펀드가 산 종목
CEO가 자사주를 살 때
1928년 이후 모든 폭락
모든 지표`,
    de: `Anmelden
Mein Konto
DipGod öffnen
Aktuelle Signale ansehen
Startseite
Häufige Fragen
Über uns
Kontakt
Datenschutz
Nutzungsbedingungen
Nur für Forschung und Lehre. Keine Anlageberatung.
Zum Inhalt
Umsatz, Gewinn und Cashflow
Häufige Fragen
Alle Fragen
Was sind eure Signale?
Vergleichsweise gute Zeitpunkte, um eine Aktie zu kaufen oder zu verkaufen. Für jede Aktie verbinden wir, wie weit und wie schnell sich der Kurs bewegt hat, wie stark er üblicherweise schwankt und wo er im Vergleich zu früheren Hochs und Tiefs steht.
Wie oft bekommt eine Aktie ein Signal?
Selten. Bei den meisten Aktien sind es ein bis drei Signale im Jahr.
Wann erscheinen neue Signale?
Einmal pro Handelstag, meist wenige Stunden nach dem US-Börsenschluss. Angezeigt werden Schlusskurse, keine Echtzeitkurse.
Soll ich bei jedem Kaufsignal kaufen?
Nein. Ein Signal beschreibt den Kurs, nicht das Unternehmen, und eine stark gefallene Aktie kann weiter fallen. Öffne den Chart, sieh dir an, was aus früheren Signalen wurde, und entscheide selbst.
Kostet es etwas, und brauche ich ein Konto?
DipGod ist kostenlos und funktioniert ohne Konto. Wenn du dich mit Google anmeldest, hast du deine Watchlist auf jedem Gerät und bekommst Hinweise per E-Mail.
Kauf- und Verkaufssignale für Tausende Aktien und ETFs, neu an jedem Handelstag.
Alle Rechte vorbehalten.
nach Kaufsignal
nach Verkaufssignal
Funktionen
Tools
Wissen
Alle Funktionen
Aktiensignale und Marktdaten
An jedem Handelstag aktualisiert. Kostenlos.
Das Wichtigste
Markt
Hintergrund
Überblick
Signale
Chartmuster
Meine Aktien
Indikatoren
Sektoren
Global
Krypto
Bestände
Insider
Research
Ist der Markt heute bullisch oder bärisch?
Gute Zeitpunkte zum Kaufen und Verkaufen
Ausbrüche mit Kursziel
Deine Watchlist mit E-Mail-Alarm
Zinsen, Inflation, Jobs und Volatilität
Die stärksten und schwächsten Sektoren
Weltbörsen und Währungen
Krypto Fear and Greed Index
Was Buffett und Top-Fonds kaufen
Wenn CEOs eigene Aktien kaufen
Jeder Börsencrash seit 1928
Alle Indikatoren`,
    fr: `Se connecter
Mon compte
Ouvrir DipGod
Voir les derniers signaux
Accueil
Questions fréquentes
À propos
Contact
Confidentialité
Conditions
À but de recherche et d'apprentissage. Pas un conseil en investissement.
Aller au contenu
Chiffre d'affaires, bénéfice et trésorerie
Questions fréquentes
Toutes les questions
Que sont vos signaux ?
Des moments relativement favorables pour acheter ou vendre une action. Pour chacune, nous combinons l'ampleur et la vitesse du mouvement, ses variations habituelles et sa position par rapport à ses anciens sommets et creux.
À quelle fréquence une action donne-t-elle un signal ?
Rarement. La plupart des actions en donnent un à trois par an.
Quand les nouveaux signaux paraissent-ils ?
Une fois par jour de bourse, en général quelques heures après la clôture américaine. Les prix affichés sont des cours de clôture, pas des cours en direct.
Faut-il acheter à chaque signal d'achat ?
Non. Un signal décrit le cours, pas l'entreprise, et une action qui a beaucoup baissé peut baisser encore. Ouvrez le graphique, regardez ce qu'ont donné les signaux passés, puis décidez vous-même.
Est-ce gratuit, et faut-il un compte ?
DipGod est gratuit et s'utilise sans compte. Connectez-vous avec Google pour retrouver votre liste sur tous vos appareils et recevoir les alertes par e-mail.
Des signaux d'achat et de vente pour des milliers d'actions et d'ETF, chaque jour de bourse.
Tous droits réservés.
après signal d'achat
après signal de vente
Fonctionnalités
Outils
Apprendre
Toutes les fonctionnalités
Signaux boursiers et données de marché
Mis à jour chaque jour de bourse. Gratuit.
L'essentiel
Marché
Références
Vue d'ensemble
Signaux
Figures chartistes
Mes actions
Indicateurs
Secteurs
Monde
Crypto
Portefeuilles
Initiés
Recherche
Le marché est-il haussier ou baissier ?
Les bons moments pour acheter et vendre
Des cassures avec objectif de cours
Votre liste, avec alertes e-mail
Taux, inflation, emploi et volatilité
Les secteurs les plus forts et les plus faibles
Bourses mondiales et devises
Indice Fear and Greed crypto
Ce qu'achètent Buffett et les grands fonds
Quand les PDG achètent leurs actions
Chaque krach depuis 1928
Tous les indicateurs`,
    nl: `Inloggen
Mijn account
Open DipGod
Bekijk de nieuwste signalen
Home
Veelgestelde vragen
Over ons
Contact
Privacy
Voorwaarden
Alleen voor onderzoek en leren. Geen beleggingsadvies.
Naar de inhoud
Omzet, winst en kasstroom
Veelgestelde vragen
Alle vragen
Wat zijn jullie signalen?
Relatief goede momenten om een aandeel te kopen of te verkopen. Per aandeel combineren we hoe ver en hoe snel de koers is bewogen, hoeveel die normaal schommelt en waar die staat ten opzichte van eerdere toppen en dalen.
Hoe vaak krijgt een aandeel een signaal?
Zelden. De meeste aandelen krijgen er één tot drie per jaar.
Wanneer verschijnen nieuwe signalen?
Eén keer per handelsdag, meestal binnen een paar uur na het slot van de Amerikaanse beurs. Je ziet slotkoersen, geen realtime koersen.
Moet ik kopen bij elk koopsignaal?
Nee. Een signaal beschrijft de koers, niet het bedrijf, en een aandeel dat hard is gedaald kan verder dalen. Open de grafiek, kijk hoe eerdere signalen afliepen en beslis zelf.
Is het gratis, en heb ik een account nodig?
DipGod is gratis en werkt zonder account. Log in met Google om je volglijst op elk apparaat te hebben en meldingen per e-mail te krijgen.
Koop- en verkoopsignalen voor duizenden aandelen en ETF's, elke handelsdag nieuw.
Alle rechten voorbehouden.
na koopsignaal
na verkoopsignaal
Functies
Tools
Leren
Alle functies
Aandelensignalen en marktdata
Elke handelsdag bijgewerkt. Gratis.
Het belangrijkste
Markt
Achtergrond
Overzicht
Signalen
Grafiekpatronen
Mijn aandelen
Indicatoren
Sectoren
Wereld
Crypto
Posities
Insiders
Onderzoek
Is de markt vandaag bullish of bearish?
Goede momenten om te kopen en verkopen
Uitbraken met een koersdoel
Je watchlist, met e-mailalerts
Rente, inflatie, banen en volatiliteit
De sterkste en zwakste sectoren
Wereldwijde beurzen en valuta
Crypto Fear and Greed Index
Wat Buffett en topfondsen kopen
Als CEO's eigen aandelen kopen
Elke beurskrach sinds 1928
Alle indicatoren`,
    es: `Iniciar sesión
Mi cuenta
Abrir DipGod
Ver las últimas señales
Inicio
Preguntas frecuentes
Quiénes somos
Contacto
Privacidad
Términos
Solo para investigación y aprendizaje. No es asesoramiento de inversión.
Ir al contenido
Ingresos, beneficio y flujo de caja
Preguntas frecuentes
Todas las preguntas
¿Qué son vuestras señales?
Momentos relativamente buenos para comprar o vender una acción. En cada una combinamos cuánto y con qué rapidez se ha movido el precio, cuánto suele oscilar y dónde está frente a sus máximos y mínimos anteriores.
¿Cada cuánto da señal una acción?
Pocas veces. La mayoría da entre una y tres señales al año.
¿Cuándo aparecen las señales nuevas?
Una vez por día de bolsa, normalmente pocas horas después del cierre en EE. UU. Los precios son de cierre, no en tiempo real.
¿Debo comprar con cada señal de compra?
No. Una señal describe el precio, no la empresa, y una acción que ha caído mucho puede seguir cayendo. Abre el gráfico, mira cómo acabaron sus señales pasadas y decide por tu cuenta.
¿Es gratis? ¿Necesito una cuenta?
DipGod es gratis y puedes usarlo sin cuenta. Inicia sesión con Google para tener tu lista en todos tus dispositivos y recibir alertas por correo.
Señales de compra y venta para miles de acciones y ETF, nuevas cada día de bolsa.
Todos los derechos reservados.
tras señal de compra
tras señal de venta
Funciones
Herramientas
Aprender
Todas las funciones
Señales de acciones y datos del mercado
Actualizado cada día de bolsa. Gratis.
Lo esencial
Mercado
Referencia
Resumen
Señales
Patrones gráficos
Mis acciones
Indicadores
Sectores
Global
Cripto
Carteras
Directivos
Análisis
¿El mercado está alcista o bajista hoy?
Buenos momentos para comprar y vender
Rupturas con precio objetivo
Tu lista, con alertas por correo
Tipos, inflación, empleo y volatilidad
Los sectores más fuertes y más débiles
Bolsas mundiales y divisas
Índice de miedo y codicia cripto
Qué compran Buffett y los grandes fondos
Cuando los CEO compran sus acciones
Todos los desplomes desde 1928
Todos los indicadores`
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
