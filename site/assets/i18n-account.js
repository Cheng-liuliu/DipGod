/* My stocks page: watchlist, account, alerts, broker holdings. */
(function () {
  var I = window.I18N;
  I.extra = I.extra || {};
  var KEYS = ["nav.mine", "mine.list", "mine.add", "mine.empty", "mine.local", "mine.synced", "mine.nodata", "mine.watch", "mine.unwatch",
    "mine.signin", "mine.google", "mine.privacy", "mine.terms", "mine.retry",
    "mine.a.title", "mine.a.why", "mine.a.sync", "mine.a.alerts", "mine.a.out", "mine.a.del", "mine.a.delSure", "mine.a.gone",
    "mine.b.title", "mine.b.signin", "mine.b.note", "mine.b.connect", "mine.b.reconnect", "mine.b.broken", "mine.b.cut", "mine.b.cutSure",
    "mine.b.none", "mine.b.failed", "mine.b.value", "mine.b.gain", "mine.b.units", "mine.b.cost",
    "mine.e.any", "mine.e.full", "mine.e.busy", "mine.e.max"];
  var TEXT = {
    en: ["My stocks", "Watchlist", "Add a ticker or company", "No stocks yet. Search above, or press the star next to any stock.", "Saved in this browser only.", "Synced to your account.", "No current data for this ticker", "Add {t} to watchlist", "Remove {t} from watchlist",
      "Sign in", "Continue with Google", "Privacy", "Terms", "Try again",
      "Account and alerts", "Sign in to keep your watchlist on every device and get an email when one of its stocks has a new signal.", "Sign in to keep your watchlist on every device.", "Email me when a stock on my watchlist has a new signal (at most one email per trading day)", "Sign out", "Delete account", "Press again to delete your account and its data", "Your account was deleted. The watchlist is still in this browser.",
      "Broker holdings", "Sign in to connect a broker and see today's signals next to your holdings.", "Read-only, through SnapTrade: DipGod cannot trade and never sees your broker password. Holdings are fetched when you open this page and are not stored by DipGod.", "Connect a broker", "Reconnect", "The broker ended this connection. Reconnect to update the figures.", "Disconnect", "Press again to disconnect",
      "No positions in this account.", "This account could not be loaded. Try again later.", "Value", "Gain", "Units", "Avg. cost",
      "Something went wrong. Please try again.", "Broker connections are full for now. Please try again later.", "The broker service is busy. Try again in a minute.", "The watchlist holds up to {n} stocks."],
    "zh-TW": ["我的股票", "自選股", "加入代碼或公司名", "還沒有自選股。可在上方搜尋，或點任一股票旁的星號。", "只保存在這個瀏覽器。", "已同步到你的帳號。", "這個代碼目前沒有資料", "把 {t} 加入自選股", "把 {t} 移出自選股",
      "登入", "使用 Google 登入", "隱私權政策", "服務條款", "重試",
      "帳號與提醒", "登入後，自選股會在各裝置同步；出現新訊號時會寄信通知你。", "登入後，自選股會在各裝置同步。", "自選股出現新訊號時寄信給我（每個交易日最多一封）", "登出", "刪除帳號", "再按一次，刪除帳號與資料", "帳號已刪除。自選股仍保存在這個瀏覽器。",
      "券商持倉", "登入後可連接券商，在持倉旁查看今日訊號。", "透過 SnapTrade 唯讀連接：DipGod 無法下單，也看不到你的券商密碼。持倉在開啟本頁時讀取，DipGod 不會保存。", "連接券商", "重新連接", "券商已中斷這個連接，重新連接後才會更新。", "中斷連接", "再按一次，中斷連接",
      "這個帳戶沒有持倉。", "暫時無法載入這個帳戶，請稍後再試。", "市值", "損益", "數量", "平均成本",
      "發生錯誤，請再試一次。", "券商連接名額已滿，請稍後再試。", "券商服務忙碌中，請一分鐘後再試。", "自選股最多 {n} 檔。"],
    ja: ["マイ銘柄", "ウォッチリスト", "ティッカーまたは会社名を追加", "まだ銘柄がありません。上で検索するか、銘柄の横の星を押してください。", "このブラウザにのみ保存されます。", "アカウントに同期済み。", "この銘柄の現在のデータはありません", "{t} をウォッチリストに追加", "{t} をウォッチリストから削除",
      "ログイン", "Google でログイン", "プライバシー", "利用規約", "再試行",
      "アカウントと通知", "ログインすると、ウォッチリストが全端末で同期され、新しいシグナルをメールで受け取れます。", "ログインすると、ウォッチリストが全端末で同期されます。", "ウォッチリストの銘柄に新しいシグナルが出たらメールで知らせる（1 取引日に最大 1 通）", "ログアウト", "アカウントを削除", "もう一度押すとアカウントとデータを削除します", "アカウントを削除しました。ウォッチリストはこのブラウザに残っています。",
      "証券口座の保有銘柄", "ログインして証券口座を連携すると、保有銘柄の横に本日のシグナルが表示されます。", "SnapTrade 経由の読み取り専用です。DipGod は取引できず、証券口座のパスワードも見えません。保有銘柄はこのページを開いたときに取得し、DipGod には保存しません。", "証券口座を連携", "再連携", "証券会社側で連携が切れました。更新するには再連携してください。", "連携を解除", "もう一度押すと連携を解除します",
      "この口座に保有銘柄はありません。", "この口座を読み込めませんでした。後でもう一度お試しください。", "評価額", "損益", "数量", "平均取得単価",
      "エラーが発生しました。もう一度お試しください。", "現在、証券口座の連携枠が埋まっています。後でもう一度お試しください。", "証券サービスが混み合っています。1 分後にお試しください。", "ウォッチリストは最大 {n} 銘柄です。"],
    ko: ["내 종목", "관심 종목", "티커 또는 회사명 추가", "아직 종목이 없습니다. 위에서 검색하거나 종목 옆의 별을 누르세요.", "이 브라우저에만 저장됩니다.", "계정에 동기화되었습니다.", "이 티커의 현재 데이터가 없습니다", "{t} 관심 종목에 추가", "{t} 관심 종목에서 제거",
      "로그인", "Google로 로그인", "개인정보 처리방침", "이용약관", "다시 시도",
      "계정 및 알림", "로그인하면 관심 종목이 모든 기기에서 동기화되고, 새 신호가 나오면 이메일로 알려 드립니다.", "로그인하면 관심 종목이 모든 기기에서 동기화됩니다.", "관심 종목에 새 신호가 나오면 이메일로 알림 (거래일당 최대 1통)", "로그아웃", "계정 삭제", "한 번 더 누르면 계정과 데이터가 삭제됩니다", "계정이 삭제되었습니다. 관심 종목은 이 브라우저에 남아 있습니다.",
      "증권사 보유 종목", "로그인 후 증권사를 연결하면 보유 종목 옆에 오늘의 신호가 표시됩니다.", "SnapTrade를 통한 읽기 전용 연결입니다. DipGod는 거래할 수 없고 증권사 비밀번호도 볼 수 없습니다. 보유 종목은 이 페이지를 열 때 가져오며 DipGod에 저장되지 않습니다.", "증권사 연결", "다시 연결", "증권사에서 연결을 종료했습니다. 업데이트하려면 다시 연결하세요.", "연결 해제", "한 번 더 누르면 연결이 해제됩니다",
      "이 계좌에 보유 종목이 없습니다.", "이 계좌를 불러올 수 없습니다. 나중에 다시 시도하세요.", "평가액", "손익", "수량", "평균 단가",
      "문제가 발생했습니다. 다시 시도하세요.", "현재 증권사 연결 한도가 찼습니다. 나중에 다시 시도하세요.", "증권사 서비스가 혼잡합니다. 1분 후 다시 시도하세요.", "관심 종목은 최대 {n}개입니다."],
    de: ["Meine Aktien", "Watchlist", "Ticker oder Firma hinzufügen", "Noch keine Aktien. Suche oben oder klicke auf den Stern neben einer Aktie.", "Nur in diesem Browser gespeichert.", "Mit deinem Konto synchronisiert.", "Keine aktuellen Daten zu diesem Ticker", "{t} zur Watchlist hinzufügen", "{t} aus der Watchlist entfernen",
      "Anmelden", "Mit Google anmelden", "Datenschutz", "Nutzungsbedingungen", "Erneut versuchen",
      "Konto und Hinweise", "Melde dich an, um deine Watchlist auf allen Geräten zu haben und bei neuen Signalen eine E-Mail zu bekommen.", "Melde dich an, um deine Watchlist auf allen Geräten zu haben.", "E-Mail bei neuem Signal einer Aktie auf meiner Watchlist (höchstens eine pro Handelstag)", "Abmelden", "Konto löschen", "Noch einmal klicken, um Konto und Daten zu löschen", "Dein Konto wurde gelöscht. Die Watchlist bleibt in diesem Browser.",
      "Depotbestände", "Melde dich an, um dein Depot zu verbinden und die heutigen Signale neben deinen Beständen zu sehen.", "Nur Lesezugriff über SnapTrade: DipGod kann nicht handeln und sieht dein Depot-Passwort nie. Bestände werden beim Öffnen dieser Seite abgerufen und von DipGod nicht gespeichert.", "Depot verbinden", "Neu verbinden", "Der Broker hat die Verbindung beendet. Verbinde neu, um die Werte zu aktualisieren.", "Trennen", "Noch einmal klicken, um zu trennen",
      "Keine Positionen in diesem Konto.", "Dieses Konto konnte nicht geladen werden. Versuche es später erneut.", "Wert", "Gewinn", "Stück", "Ø Einstand",
      "Etwas ist schiefgelaufen. Bitte versuche es erneut.", "Derzeit sind alle Depotverbindungen belegt. Bitte versuche es später erneut.", "Der Brokerdienst ist ausgelastet. Versuche es in einer Minute erneut.", "Die Watchlist fasst bis zu {n} Aktien."],
    fr: ["Mes actions", "Liste de suivi", "Ajouter un symbole ou une société", "Aucune action pour l'instant. Cherchez ci-dessus ou cliquez sur l'étoile à côté d'une action.", "Enregistrée dans ce navigateur uniquement.", "Synchronisée avec votre compte.", "Pas de données actuelles pour ce symbole", "Ajouter {t} à la liste", "Retirer {t} de la liste",
      "Se connecter", "Continuer avec Google", "Confidentialité", "Conditions", "Réessayer",
      "Compte et alertes", "Connectez-vous pour retrouver votre liste sur tous vos appareils et recevoir un e-mail à chaque nouveau signal.", "Connectez-vous pour retrouver votre liste sur tous vos appareils.", "M'envoyer un e-mail quand une action de ma liste a un nouveau signal (un par jour de bourse au maximum)", "Se déconnecter", "Supprimer le compte", "Cliquez encore pour supprimer le compte et ses données", "Votre compte a été supprimé. La liste reste dans ce navigateur.",
      "Positions chez le courtier", "Connectez-vous pour relier un courtier et voir les signaux du jour à côté de vos positions.", "Lecture seule, via SnapTrade : DipGod ne peut pas passer d'ordre et ne voit jamais votre mot de passe. Les positions sont lues à l'ouverture de cette page et ne sont pas conservées par DipGod.", "Relier un courtier", "Reconnecter", "Le courtier a mis fin à cette connexion. Reconnectez-la pour actualiser les chiffres.", "Déconnecter", "Cliquez encore pour déconnecter",
      "Aucune position sur ce compte.", "Impossible de charger ce compte. Réessayez plus tard.", "Valeur", "Gain", "Quantité", "Prix moyen",
      "Une erreur s'est produite. Veuillez réessayer.", "Toutes les connexions courtier sont prises pour le moment. Réessayez plus tard.", "Le service du courtier est occupé. Réessayez dans une minute.", "La liste contient au plus {n} actions."],
    nl: ["Mijn aandelen", "Volglijst", "Ticker of bedrijf toevoegen", "Nog geen aandelen. Zoek hierboven of klik op de ster naast een aandeel.", "Alleen in deze browser opgeslagen.", "Gesynchroniseerd met je account.", "Geen actuele gegevens voor deze ticker", "{t} toevoegen aan volglijst", "{t} verwijderen uit volglijst",
      "Inloggen", "Doorgaan met Google", "Privacy", "Voorwaarden", "Opnieuw proberen",
      "Account en meldingen", "Log in om je volglijst op elk apparaat te hebben en een e-mail te krijgen bij een nieuw signaal.", "Log in om je volglijst op elk apparaat te hebben.", "E-mail mij als een aandeel op mijn volglijst een nieuw signaal heeft (hooguit één per handelsdag)", "Uitloggen", "Account verwijderen", "Klik nogmaals om je account en gegevens te verwijderen", "Je account is verwijderd. De volglijst staat nog in deze browser.",
      "Posities bij je broker", "Log in om een broker te koppelen en de signalen van vandaag naast je posities te zien.", "Alleen-lezen, via SnapTrade: DipGod kan niet handelen en ziet je brokerwachtwoord nooit. Posities worden opgehaald als je deze pagina opent en niet door DipGod bewaard.", "Broker koppelen", "Opnieuw koppelen", "De broker heeft deze koppeling beëindigd. Koppel opnieuw om de cijfers bij te werken.", "Ontkoppelen", "Klik nogmaals om te ontkoppelen",
      "Geen posities in deze rekening.", "Deze rekening kon niet worden geladen. Probeer het later opnieuw.", "Waarde", "Winst", "Aantal", "Gem. kostprijs",
      "Er ging iets mis. Probeer het opnieuw.", "Alle brokerkoppelingen zijn nu bezet. Probeer het later opnieuw.", "De brokerdienst is druk. Probeer het over een minuut opnieuw.", "De volglijst bevat maximaal {n} aandelen."],
    es: ["Mis acciones", "Lista de seguimiento", "Añadir símbolo o empresa", "Aún no hay acciones. Busca arriba o pulsa la estrella junto a una acción.", "Guardada solo en este navegador.", "Sincronizada con tu cuenta.", "Sin datos actuales para este símbolo", "Añadir {t} a la lista", "Quitar {t} de la lista",
      "Iniciar sesión", "Continuar con Google", "Privacidad", "Términos", "Reintentar",
      "Cuenta y avisos", "Inicia sesión para tener tu lista en todos tus dispositivos y recibir un correo cuando haya una señal nueva.", "Inicia sesión para tener tu lista en todos tus dispositivos.", "Enviarme un correo cuando una acción de mi lista tenga una señal nueva (máximo uno por día de bolsa)", "Cerrar sesión", "Eliminar cuenta", "Pulsa otra vez para eliminar la cuenta y sus datos", "Tu cuenta se eliminó. La lista sigue en este navegador.",
      "Posiciones en tu bróker", "Inicia sesión para conectar un bróker y ver las señales de hoy junto a tus posiciones.", "Solo lectura, a través de SnapTrade: DipGod no puede operar ni ve nunca tu contraseña del bróker. Las posiciones se leen al abrir esta página y DipGod no las guarda.", "Conectar bróker", "Reconectar", "El bróker cerró esta conexión. Reconéctala para actualizar las cifras.", "Desconectar", "Pulsa otra vez para desconectar",
      "No hay posiciones en esta cuenta.", "No se pudo cargar esta cuenta. Inténtalo más tarde.", "Valor", "Ganancia", "Unidades", "Coste medio",
      "Algo salió mal. Inténtalo de nuevo.", "Ahora mismo no quedan conexiones de bróker. Inténtalo más tarde.", "El servicio del bróker está ocupado. Inténtalo en un minuto.", "La lista admite hasta {n} acciones."]
  };
  Object.keys(TEXT).forEach(function (l) {
    if (TEXT[l].length !== KEYS.length) throw new Error("i18n-account: " + l + " has " + TEXT[l].length + " strings, expected " + KEYS.length);
    var ui = I.ui[l] || (I.ui[l] = {}), ex = I.extra[l] || (I.extra[l] = {});
    KEYS.forEach(function (k, i) { (ui[k] != null ? ui : ex)[k] = TEXT[l][i]; });
  });
})();
