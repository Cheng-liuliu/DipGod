# Chrome Web Store 填写内容

开发者后台每一栏照抄即可。改了插件的权限、网站名单或数据请求方式时，这里和网站隐私政策（`site/privacy.html` 的 Chrome extension 一节）要一起改。

## 上传包

运行 `extension/pack.sh`，上传 `dist/dipgod-<版本>.zip`。每次重新上传前先调高 `manifest.json` 里的 `version`。

## Store listing

**Title、Summary**：自动取自 `_locales/` 里各语言的 `name` 和 `about`，不用填。

**Description**

```
DipGod shows you the latest buy or sell signal of the stocks you are reading about, right on the page.

ON THE PAGE
Tickers get a small badge as you read: a green B for a buy signal in the past month, an orange S for a sell signal. Click it, or point at the ticker, to see its price, its latest signal, how far it has moved since, and a one-year chart with every signal marked.

ON THE ICON
A number tells you how many stocks on the page had a recent signal. Pin DipGod to your toolbar so you see it.

IN THE SIDE PANEL
Click the icon for every stock on the page, with the ones that just gave a signal first. Search more than 3,000 US stocks and ETFs by ticker or company name.

WHERE IT WORKS
By itself on popular social, market and news sites. On any other site, click the icon, or turn on all sites in the settings. Major brokers and banks are read only when you click.

PRIVATE
No account needed. Pages are read inside your browser and their text is never sent anywhere.

Signals are calculated from daily closing prices and updated every trading day by dipgod.com. They are information, not investment advice.
```

- **Category**：Tools（若有 Finance 类的选项，以后台显示的为准）
- **Language**：English 为默认，另有 7 种语言，介绍见 `listing-languages.md`
- **Store icon**：`extension/icons/128.png`
- **Screenshots**：`extension/store/1-hover.png`、`2-panel.png`、`3-badge.png`、`4-history.png`（1280×800）
- **Small promo tile**：`extension/store/promo-440x280.png`
- **Homepage URL**：https://dipgod.com/
- **Support URL**：https://dipgod.com/faq.html

## Privacy practices

**Single purpose**

```
Show the latest buy or sell signal from dipgod.com for the stocks mentioned on the page the user is viewing.
```

**activeTab**

```
When the user clicks the toolbar icon on a site that is not on the extension's list, activeTab lets it find the stock tickers on that one page and list them in the side panel.
```

**scripting**

```
Runs the extension's own packaged script and style sheet, which find and underline stock tickers, on the page where the user clicked the icon, and on all sites if the user has granted that optional permission.
```

**sidePanel**

```
The side panel lists the stocks found on the current page with their latest signals, and has the stock search.
```

**Host permission**（包括网站名单和可选的所有网站权限）

```
The listed social, market and news sites are where people read about stocks. The extension finds tickers in the page text there, marks them and shows a card on hover or click. Page text is processed locally and never transmitted. Access to all sites is optional, off by default, and requested only when the user presses "Turn on for all sites"; major brokers and banks are excluded from it and are read only after a click on the icon.
```

**Remote code**：选 **No, I am not using remote code**。插件从 dipgod.com 下载的是数据：`.json` 文件，以及扩展名为 `.js` 的价格文件，后者用 `JSON.parse` 读取，不会执行。若审核问起，回复：

```
The extension runs only packaged code. Files under https://dipgod.com/data/px/ have a .js extension because the website also uses them, but the extension fetches them as text and reads the JSON inside with JSON.parse (stock.js). They are never executed.
```

**Data usage**：只勾 **Website content**。页面文字不离开浏览器，但打开卡片或侧边栏时，请求的文件名里带有页面上找到的股票代码，如实勾选最稳妥。其余各项不勾，下面三条声明都勾选。

**Privacy policy URL**：https://dipgod.com/privacy.html#extension （这一节要先随网站上线）

## Distribution

- **Visibility**：先选 **Unlisted**，只有拿到链接的人能装；买卖信号规则定稿后改为 Public。
- **Regions**：All regions
- **Pricing**：Free

## Test instructions（给审核人员）

```
No account is needed.
1. Open https://finance.yahoo.com/quote/NVDA/ . Tickers are underlined and have a small badge; click a badge or point at a ticker to see the card.
2. Click the DipGod icon. The side panel lists the stocks on the page and has a search box.
3. Open any other page that mentions a stock, for example https://en.wikipedia.org/wiki/Nvidia , and click the icon to read that page.
4. The settings icon in the side panel opens the settings page with the optional "all sites" switch.
```

## Microsoft Edge

在 Partner Center（https://partner.microsoft.com/dashboard/microsoftedge ）提交，用同一个 zip，文案、截图和隐私说明与上面相同。
