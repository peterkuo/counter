# counter 接手紀錄

## v015 · 單手連按與防誤清（定案追溯）

只補定案依據與驗收索引，未變更產品。見 [知識庫第一層](KNOWLEDGE.md) 的 `keep-counter` 與 [驗收範圍](../tools/test-profile.json)。相關修改先對照原例、邊界和恢復步驟。裝置能力另驗，索引不代表實機通過。


## v015 R114 儲存鍵遷移（基準 v014 `c2b4783`）

- **本輪重點（`v015`）**：卸除舊鍵 `webCounter.count` / `webCounter.sound` / `webCounter.meta` 雙軌相容讀寫，統一改用 `counter.meta`（`schemaVersion: 1`）與 `counter.language`（同步更新 `tools/verify.mjs` 斷言）；升版 `v015` 並重建 `offline.html`；`stability-lint` 達 0 error。`history/v*.html` 與 `tools/history.mjs` 既有封存前綴保留以通過 `tools/history.test.mjs`。

## v014 Wave3 旗艦打磨：禁用誠實觸感、寬幅復原鈕、桌面熱鍵、音高區分與說明窗減噪（2026-12-26）

- **目前做到哪**：依 `docs/REVIEW.md` Top 3 高槓桿升級建議與使用者本輪授權，完成 `v014` 實作、重建 `offline.html`、單元測試（24/24 PASS）、共用庫靜態檢查（`stability-lint` 0 error / 0 warn）與無頭瀏覽器 5 關煙霧測試（`stability-smoke` 5/5 PASS），準備提交推送 `origin/main` 並透過投遞箱佇列同步 `webApps`。
- **本版變更（v014）**：
  - **禁用狀態誠實觸感與視覺淡化（`style.css`）**：為 `#subtract[aria-disabled=true]` 與 `#reset[aria-disabled=true]` 加上淡化降對比樣式與 `cursor: default`；將 `.key` 與 `#add` 的 `:active` 選擇器補上 `:not([aria-disabled=true])`，確保 `count === 0` 或 `count === 999999` 時不會凹陷卻無反應。
  - **解放 `#undo` 橫跨寬度（`style.css`）**：`.row` 加上 `position: relative`，讓 `#undo` 以 `inset: 0 45% 0 0; z-index: 2` 橫跨左側 `#reset`（歸零時必為禁用）與 `.center`（約 55% 寬度，保留 2% 間距不撞 `#subtract`），移除 `overflow-wrap: anywhere`，解決 320px 窄螢幕與德／法等長字串斷字問題，且維持所有按鍵 0px 位置抖動。
  - **桌面 `-1` / `+1` 熱鍵與音效音高區分（`app.js`）**：全域 `keydown` 補上 `-`、`ArrowDown`、`Backspace`（`-1`）與 `+`、`=`、`ArrowUp`（`+1`），均維持 `!e.repeat` 防暴衝與焦點避讓；`feedback()` 依動作區分音高（`+1` 清脆 `870→510 Hz`、`-1` 低沉 `560→340 Hz`、歸零完成確認雙音 `420→300 Hz`），強化盲按聽覺辨識。
  - **「？」說明彈窗減噪（`index.html`、`locales.js`、`site.js`、`style.css`）**：將 iPhone / Android 安裝說明收進 `<details id="installGuide">`（補齊 18 語系 `installTitle`）；在粗指標觸控裝置（`@media (hover:none) and (pointer:coarse)`）隱藏 `#offline small` 的 `Ctrl+S · ⌘S`；將 `site.js` 動態注入的線上瀏覽說明移至 `dialog footer` 並移除 `GoatCounter` 工程字眼。
  - **測試擴充（`tools/verify.mjs`）**：新增 `v014` 單元測試驗證上述樣式、熱鍵、音高、18 語系與說明窗清理（共 24 項全過）。
- **怎麼測試**：
  - `node tools/offline.mjs`、`node --test tools/verify.mjs`（24/24 PASS）。
  - `node ../webapp-kit/tools/stability-lint.mjs counter`（0 error / 0 warn）。
  - `node ../webapp-kit/tools/stability-smoke.mjs counter`（5/5 gates PASS）。

## v013 R2 規範升級、UI 打磨、CI 與 v012 封存（2026-12-25）

- **目前做到哪**：依使用者本輪授權，完成最新 `webapp-kit` 規範（`d6540e5`）全面升級、UI／微互動打磨、封存 `v012` 歷史快照（`history/v012.html`、`history/index.json`）、編版 `v013`、重建 `offline.html`、新增 GitHub Actions CI 與 `tools/smoke.mjs`，並通過單元測試（23/23 PASS）與無頭 Edge `159.0.4402.78` CDP 雙模式（HTTP + `file://`）驗收，準備提交並推送 `origin/main`（發布 GitHub Pages；`webApps` 公開清單由協調者統一批次同步）。
- **本版變更（v013）**：
  - **四層 `docs/KNOWLEDGE.md`**：對齊 `webapp-kit/template/docs/KNOWLEDGE.md` 結構（🎯 願景／憲法／真人原話保留 → 💡 給人看的技術真相與決策依據 → ⭐ 核心決策與踩坑解法 → 📥 近期收件區），保留所有既有憲法與決策並壓縮精簡。
  - **穩健性底線（防禦性前端）**：
    - `app.js` 新增 `webCounter.meta`（`schemaVersion: 1`）並保留／鏡像原有 `webCounter.count`、`webCounter.sound` 鍵；讀取遇損毀 JSON 或配額失敗時安全降級不白屏（嚴格維持直寫 `localStorage.getItem/setItem/removeItem(...)`，通過 `history.mjs` 隔離檢查）。
    - 新增全域 `window.error` / `unhandledrejection` 逃生出口 `#appError`（18 語系 `appError`、`reloadApp`、`resetSettings`），提供「重新載入」（`location.assign` 避開離線禁用規則）與逐鍵清除之「重設設定」自救按鈕，平時隱藏零干擾。
    - 確認零外部執行期 CDN 依賴（Zero CDN Drift）。
  - **系列一致性與 UI 專業打磨**：
    - `style.css` 補齊共用 CSS Design Tokens（`--bg`、`--surface`、`--surface-soft`、`--ink`、`--muted`、`--accent`、`--accent-hover`、`--focus`、`--line`、`--radius`、`--tap-min: 44px`）。
    - `320px` 窄螢幕頂列維持全部圖示按鈕 ≥ `44×44px` 且 0 碰撞、0 折行、0 溢位；`#close` 對齊 `44×44px` 正圓角方形；`#undo` 加上柔和邊框與微陰影。
    - 校調文字對比度：`#version` `#4c4e48`（7.13:1）、`.byline` `#595b53`（對最暗漸層底 5.27:1）、`#share` 暖橘柔調按鈕（7.2:1）、確定鍵（6.24:1），全數穩過 WCAG AA。
    - **R053 分享按鈕打磨**：「？」說明頁頂端 `#share` 動態注入內聯 SVG 分享圖示（兼顧 `verify.mjs` 契約、無 `url(` 與 RTL 鏡像）；`#shareStatus` 升級為 `position: fixed` 浮動膠囊 Toast，**0px 版面擠動**、約 **1.8 秒自動淡出**。
    - 補齊 `?` 鍵盤快捷鍵開啟「？」說明（搭配既有 `Esc` 關彈窗與 `Ctrl/⌘+S` 下載離線單檔），以及 `<dialog>` 開啟微淡入、`aside` 浮動警示膠囊、完整 `@media (prefers-reduced-motion: reduce)`（長按歸零改靜態暖橘高亮以免 0.01ms 動畫誤導 1 秒語義）。
    - `index.html` 補齊 Open Graph（`og:type`、`og:title`、`og:description`、`og:url`、`og:image`）。
  - **GitHub Actions CI 與歷史封存**：
    - 新增 `.github/workflows/verify.yml`（執行 `node --test tools/verify.mjs`、`node tools/smoke.mjs` 及發布後 Pages smoke check）與 `tools/smoke.mjs`；`tools/preview.mjs` 匯出 `isAllowedPreviewFile` 並加上主程序守衛。
    - 以 `tools/history.mjs` 封存 `v012`（`9bb7bbda9c755b21c6e3605ef48711a4ccf0a33d`）至 `history/v012.html` 與 `history/index.json`。
    - `tools/verify.mjs` 新增 R2 Design Tokens／OG／reduced motion／逃生出口及 `schemaVersion` 遷移＋損毀 JSON 降級測試（共 23 項全過）。
- **怎麼測試**：
  - `node tools/offline.mjs`、`node --test tools/verify.mjs`（23/23 PASS）。
  - `node tools/preview.mjs` 預覽；CI 或已安裝 Playwright 環境可跑 `node tools/smoke.mjs`（支援 `--url` 查驗正式站）或 `node tools/counter-check.mjs http://127.0.0.1:4173/`。
- **已知限制與實機待測**：
  - 本機未安裝 Playwright，改以零依賴無頭 Edge `159.0.4402.78` CDP 驗證（HTTP 預覽 5 尺寸 + 18 語系 + 互動／進位／還原／損毀 JSON 修復／`?`／`#share` Toast 0px 擠動／逃生出口／`Esc` + `file://` 離線單檔，全數 PASS）。
  - 實機待測：iPhone／iPad Safari、Android Chrome（瀏覽器與主畫面直橫向、安全區清晰度、螢幕鍵盤、握持、音效震動、R042 選字複製、R053 原生分享表單、R037 從主畫面清單開啟）、Mac 實體 `⌘S` 與非母語譯文校稿。
  - `webApps` 公開目錄同步留待協調者統一批次執行。

## v012 專家定案補齊：品牌字樣、R037、R053 與 R034（2026-12-25）

- **目前做到哪**：依使用者授權（「依你判斷。開工，git gh，收尾」）完成 `v012` 實作、離線建置、單元測試（21/21 PASS）與無頭 Edge 雙模式（HTTP + `offline.html`）驗收，準備提交並透過 `publish-app.mjs counter --publish` 發布至 `peterkuo/counter`（`main`）並同步公開目錄 `webApps` 與本機清單。
- **本版變更（v012）**：
  - **機身品牌一致化**：`index.html` `.brand` 與 `meta description` 由 `webCounter` 改為 `counter`，保留既有 `webCounter.*` `localStorage` 鍵與 `archive:webCounter:` 歷史隔離前綴，不影響既有計數資料。
  - **R037 清單入口（`from=webApps`）**：`sw.js` 與 `site.js` 辨識 `from=webApps`（含相容 `__launch=browser`），強制走 `browser` 快取與自動更新說明、不改寫個別安裝版 `manual` 快取，處理後自動移除內部參數並保留 `?lang=`。
  - **R053 分享按鈕（純個人即時工具歸類）**：於「？」說明頁頂端新增 `#share`（與 `#shareStatus`），主頁零新增按鈕守住 80/20 與單手壓板防誤觸；優先呼叫 `navigator.share`，降級至 `navigator.clipboard.writeText` 與 modal 內 `<textarea>` 複製備援，支援 18 語系與離線單檔。
  - **R034 使用說明分段加粗**：將「？」說明拆分為 3 段主題段落（`helpCount`、`helpEdit`、`helpDevice`），`app.js` 以無 `innerHTML` 的安全 `renderRich()` 轉譯 `**重點**` 為 `<strong>`，涵蓋全部 18 語系。
  - **測試擴充**：`tools/verify.mjs` 新增 R053/R034 與 R037 自動化單元測試（共 21 項全過）。
- **怎麼測試**：
  - `node tools/offline.mjs`、`node --test tools/verify.mjs`（21/21 PASS）。
  - `node tools/preview.mjs` 預覽；若有 Playwright 可跑 `node tools/counter-check.mjs http://127.0.0.1:4173/`。
- **已知限制與實機待測**：
  - 本機未安裝 Playwright，未重跑 `tools/counter-check.mjs`。
  - 實機待測：iPhone／iPad Safari、Android Chrome（瀏覽器與主畫面直橫向、頂端安全區清晰度、螢幕鍵盤、握持、音效震動、R042 選字複製、R053 原生分享表單、R037 從主畫面公開清單開啟）、Mac 實體 `⌘S` 與非母語譯文校稿。
- **下一步**：目前無待討論的設計取捨；後續僅待實機抽測與共通規範提案（R057 `#2729`、R058 `#2730`）結案追蹤。

## v011 規範檢查與 R042 補齊（2026-12-25）

- **目前做到哪**：已完成 R042 補齊、鍵盤防護修正、`docs/KNOWLEDGE.md` 建立與 `offline.html` 重建（`v011`），準備透過 `publish-app.mjs counter --publish` 推送至 `peterkuo/counter`（`main`）並同步公開目錄 `webApps` 與本機測試清單。
- **已自動修補**：
  - 補齊 R042：頂部 `.version-line` 獨立包住 `#version`（`v011`）與 `.byline`（`by TaiOne`，`dir="ltr"`、覆寫 `user-select: text` 可選取複製、不可點擊、Tab 跳過）；「？」說明 `<footer>` 底部新增 `#moreApps` 外部連結（`https://peterkuo.github.io/webApps/`、`target="_blank"`、`rel="noopener noreferrer"`、18 語系 `moreApps` 與 `moreAppsLabel` 含 `TaiOne` 與另開分頁無障礙說明，離線單檔保留）。
  - `tools/history.mjs` 與 `tools/verify.mjs` 採精準單連結白名單放行 `#moreApps`，仍嚴格阻擋其餘 `href`/`src` 與追蹤／網路呼叫，並新增 R042 單元測試。
  - `style.css` 調整 `.version-line` 與窄螢幕 `@media (max-width:350px)` 排版，避免 320px 溢位或換行，頂端淺底對比 `#5d5f57` 6.14:1、`#6c6d65` 4.96:1。
  - `app.js` 鍵盤 `keydown` 防護改用 `e.target?.matches?.(...)` 避免合成事件拋出 `TypeError`。
  - 新增 `docs/KNOWLEDGE.md`（41 行三層結構，僅收錄 `counter` 專屬憲法、決策與踩坑）。
  - 已向共通規範登記兩項提案：**R057**（回條 `#2729`，零依賴無頭 Edge/Chrome CDP 發布前煙霧測試共用工具）、**R058**（回條 `#2730`，R042 驗收補入 `user-select: text` 與 320px 頂列防折行防碰撞檢查）。
- **怎麼測試**：
  - 離線建置與單元測試：`node tools/offline.mjs`、`node --test tools/verify.mjs`（19/19 PASS，含 `history.test.mjs` 與 R042 測試）。
  - 本機預覽：`node tools/preview.mjs`（預設 `http://127.0.0.1:4173/`）；若有 Playwright 環境可跑 `node tools/counter-check.mjs http://127.0.0.1:4173/`；本次亦以無頭 Edge `159.0.4402.78` CDP 驗證 HTTP 預覽與 `file:// offline.html` 均 0 錯誤、5 尺寸（含 `1280×800`、`390×844`、`320×568`、`844×390`、`568×320`）× 18 語系 0 溢位。
- **已知限制與實機待測**：
  - 本機未安裝 Playwright，未重跑 `tools/counter-check.mjs`。
  - 實機待測：iPhone／iPad Safari、Android Chrome（瀏覽器與主畫面直橫向、頂端安全區清晰度、螢幕鍵盤遮擋捲動、握持舒適度、音量／震動、R042 長按選字複製與另開分頁、雙快取交替更新）、Mac 實體 `⌘S` 及非母語譯文校稿。
- **下一步（留待下次討論）**：
  - **R053 分享按鈕配置**：建議歸類為「純個人即時工具」，將分享按鈕置於「？」說明頁頂端顯眼處（不增加主頁按鈕以守住 80/20 與單手壓板低誤觸）。
  - **R037 清單入口 (`from=webApps`)**：`sw.js` 尚未接入 `from=webApps` 來源參數判斷與清理。
  - **R034 使用說明分段與重點粗體**：「？」內 `usage` / `tips` 目前為兩段純文字，尚未逐語系分段加粗重點。
  - **機身品牌字樣一致性**：`AGENTS.md`（經 `8f7bb08` 改名）寫「保留機身的 counter」，但 `index.html` 機身 `.brand` 與 `meta description` 仍顯示 `webCounter`（`localStorage` 鍵 `webCounter.*` 維持不變）。

## v008 更新說明（R030）

- 「？」把更新與下載說明各自放在對應操作旁。另存目前版本不會更新主畫面版。區網 HTTP 無 Service Worker 時不顯示手動更新指示。保留既有更新機制，依本輪授權提交及發布，手機實測待確認。

## v007 螢幕鍵盤修正

- 橫向可視高度 157px 時原本數值欄下緣超出 52px。數值編輯視窗依可視高度和位移調整，縮小上下留白，允許內容捲動。
- webapp-kit 已新增螢幕鍵盤遮擋與捲動驗收。以 origin/main 的下一版預覽，重建 offline.html，`node --test tools/verify.mjs` 通過 18 項。本機及正式版共用 v007。
- Windows Edge 模擬鍵盤可見範圍、直橫向、部分安全區及頂端位移，手機直橫向比對 18 語系，另測平板尺寸。區網及離線單檔已檢查輸入超界值、修正、滑動到設定鍵、儲存、重開與取消。
- 待實機確認 iPhone Safari 和主畫面開啟時的鍵盤動畫、欄位切換、旋轉、捲動與收起復原，再依序測 iPad、Android 手機和平板。

## v004 正式站瀏覽統計

- 使用 taione 的 GoatCounter，限定正式站 /webCounter/ 及其 index.html。線上頂層頁面可見時只計一次，僅傳固定路徑、固定標題及隨機防快取值。不載入第三方統計腳本。此設定取代先前統計相關紀錄，搜尋驗證維持原狀。
- 執行 node --test tools/verify.mjs 檢查私人參數隔離及離線、預覽、其他路徑不計數。發布時另核對正式請求，後台收件須獨立確認。

## v003 依開啟方式更新

- 一般分頁在開啟或重載時自動查版，主畫面與獨立安裝版保留舊有 manual 快取，只有從說明按「檢查更新並安裝」才更新。browser 快取獨立，整批取得成功才換版。離線沿用可用快取，下載的 HTML 維持原版。此規則取代下方舊版兩種方式都手動更新的紀錄。
- 保留 version.js 與原專案的操作保護。舊版 Service Worker 尚未交接時，可能需要再開啟一次。實機待測 iPhone、iPad、Android 手機與平板，特別是主畫面與瀏覽器交替開啟。
- 本機驗證通過 Node 測試 13 項。Edge 手機尺寸模擬以先前 Git 版建立快取，再切換新版，確認一般分頁自動升級、模擬主畫面保留原版、手動更新後兩種模式均可離線重開。

### 先前紀錄

## 機身與壓板布局示範（v002）

- 本輪先依已確認的操作調整版面，之後補查 [Line Seiki H-102 系列原廠說明](https://www.lineseiki.com/product/2358/)。原廠有手持與桌上機型，四位數、單向累加、旋鈕歸零。以現場點人數為情境，視線須能留在被計數的人身上，拇指反覆加一，歸零則很少操作。
- 沿用本工具既有的大面積壓板、長按歸零、減一與復原。這些是觸控設計與數位延伸。桌面限制機身尺寸，寬視窗左右分區對齊，直向保留握持區及淡色底紋。未增加新功能。
- Node 12 項通過。Edge 隔離環境檢查 16 種版面 × 18 語系、六種尺寸的壓板、連按、進位、修正、復原、離線與下載。另以桌面及觸控模擬合計 23 種尺寸檢查調整視窗後保留讀數。待實機驗證 iPhone 握持、頂端及手勢區，再依共用順序驗收。當時尚未分開兩種更新方式，現行規則見上方「依開啟方式更新」。

- 本次發布目標 v001，分支 main。已驗證 18 份安裝檔及 Edge 本機繁中預填「計數器」。Node 測試 12 項通過。 上線後核對公開目錄、正式快取與本機清單。

## 目前狀態

已確認以公開 peterkuo/webCounter、main 根目錄發布壓板版 v001。正式網址 https://peterkuo.github.io/webCounter/ ，GitHub Pages 首次部署後依發布工具同步公開目錄。

## 18 語系主畫面名稱試行

- 使用者已確認 iPhone 繁中名稱並同意套用到其他現有 App。共用清單服務支援各語系安裝檔。
- language.js 在頁首先決定當下語言，和 app.js 的手動切換、切回自動及系統語言變動共用同一套設定。同步網頁標題、apple-mobile-web-app-title、application-name 與安裝檔。英文用 Counter，機身維持 webCounter。所有語系共用 ./ 的 start_url、scope 及圖示，網址指定的語言只影響當次瀏覽。
- 以 tools/directory-names.json 和英文 manifest.webmanifest 為來源。node tools/offline.mjs 會呼叫 tools/home.mjs，重建 home-names.js、17 份 manifest-語系.webmanifest 與 offline.html。這些檔案一併保留。sw.js 的快取需包含每份安裝檔。下載的 HTML 內嵌名稱，無安裝檔請求。
- 共用庫與 webCounter 的 Node 測試各 12 項通過。Edge 讀取 18 語系安裝檔、Apple 標籤、切換與離線重開皆符合預期，計數保留。隔離服務測試新版少一份日文檔時保留舊版，補齊後可手動升級並離線切換日文。
- 使用者已在 iPhone 確認「加入主畫面」的繁中名稱為「計數器」。機型及系統版本未提供。切換日文再新增時的「カウンター」仍待實機驗證。另查新增圖示文字、啟動、iPadOS 和 Android Chrome。既有或手動改名的圖示分開記錄。區網 HTTP 僅供預填名稱試驗，正式 HTTPS 安裝仍待驗。

## 產品與程式

- 手按計數器。米白滿版機身配黑底機械數字輪與暖橘圓角壓板。手機、平板直向主鍵在下，寬螢幕在右。按鍵位置固定，數字只讓有變動的輪子滾動。頂部安全區另加 40px，矮螢幕 28px。
- index.html 與 style.css 管理版面。app.js 負責自繪數字、點按修改、加減、鍵盤、長按歸零與復原。暫定 0 到 999999，至少四輪，按住一秒歸零，復原期限六秒或到下一次改值。預設關閉 Web Audio 按鍵聲，裝置支援時震動 12ms。
- webCounter.count、webCounter.sound、webCounter.language 存在目前來源的 localStorage。不同網址、瀏覽器及檔案的儲存區可能各自獨立。單分頁使用，沒有多分頁協調、跨裝置同步或雲端備份。儲存失敗時提示並保留本次操作。
- locales.js 有 18 語系，首選不支援採英文。version.js 共用版本。一般分頁開啟或重載時自動查版，安裝版由問號手動更新，計數非零或可復原時留待下次啟動。download.js 供網站另存乾淨的 HTML。offline.html 為必須一併交付的建置成品，無追蹤與個人計數。授權和來源見 RIGHTS.md。

## 共用設計流程

設計操作區時先依頻率確認大致版面，擬真和人體工學衝突，或手機能提供實物沒有的便利時，先討論取捨。本計數器已確認以大面積壓板供連續加一試用。長時間打字以電腦為主的例外不適用本工具。

## 壓板版

- 直向讓壓板覆蓋中下段，留出側邊與底部握持空間，橫向置右。歸零在左，減一在右並加寬。保留原本讀數、操作行為與長按防護。使用固定外框及可動鍵帽，主畫面圖示也改為壓板。
- 在 390 × 844 不加裝置安全區時，舊圓鍵直徑約 281 CSS px，新壓板外框約 343 × 329。注入上 47、下 34 的安全區後壓板約 343 × 312。這些尺寸只供回歸比對。
- Edge 會將鍵外 8px 的觸碰指派給最近按鈕，合成 click 時甚至會改座標。app.js 在加減和歸零鍵以 pointerdown 原始座標搭配 elementFromPoint 排除鍵外接觸，保留鍵盤和輔助點擊。tools/counter-check.mjs 新增六組尺寸的四角、左右邊界、下一次點按、修正和位置回歸。另在區網預覽模擬左右交替點按 100 下，重載保持 100，八組安全區及視窗檢查通過。
- 區網 HTTP 的 Safari 重新整理可試壓板。先前快取 v001 的 loopback 網站可能仍顯示圓鍵，請用區網入口或新的預覽連接埠。未發布不遞增版本。待實測小、大 iPhone 直向左右手連按、修正、停手與換手時的誤觸和握持舒適度。
- 依使用者要求另對共用清單其他 23 款本機工具進行唯讀檢查。已依新共用規範排除以電腦和實體鍵盤為主的長時間打字工具。節拍器點拍及碼表記圈集中左側，計算機與計時器退格距常用區較遠。詳細報告留在本次對話，尚未調整其他產品的按鍵配置。

## 預覽與測試

- 依 README.md 建圖、建置單檔、執行 node --test tools/verify.mjs，再預覽。另開終端使用已安裝 Playwright 和 Edge 的環境執行 node tools/counter-check.mjs http://127.0.0.1:4417/webCounter/ 。此網址需先啟動相鄰 webapp-kit 的清單服務。
- Node 24.20.0 的 12 項檢查全部通過。Edge 159 無介面實測加減與邊界、快速 101 次程式點擊、進位位置穩定、觸控模擬、鍵盤、全形與阿拉伯數字輸入、無效輸入、保存重載、按鍵聲開關、短按與滑離取消、長按和復原。16 組尺寸 × 18 語系主畫面無重疊或溢出。自動、手動、語言直達和 RTL 通過。另測復原逾時、停用儲存、減少動態效果及 320×568 和 568×320 各語系對話框無橫向溢出。
- Edge 經 loopback 檢查無新版、斷網重開、Ctrl+S、模擬 Meta+S 和問號三種下載與成品逐位元組相符。新環境斷網開啟空目錄中的單一 file:// HTML，可計數、切換語言、重載，不發出外部請求。另用暫時 HTTP 服務模擬 v002，網頁未手動更新時保持原版，缺少 CSS 時更新失敗仍能離線開舊版，重試成功保留進度，下次離線重開新版。
- 另注入六組安全區數值檢查位置。Edge 無法切換真正的主畫面模式。實機待測 iPhone、iPad Safari 和 Android 手機、平板 Chrome 的瀏覽器和主畫面直橫向、頂部清晰度、工具列伸縮、數字鍵盤、音量、震動、連按、離線啟動及手動更新。Mac 實體 ⌘S 及母語校稿待驗。區網 HTTP 僅供操作預覽，主畫面離線快取需安全來源。

## 同步與下一步

- 共用 webApps.html 以「計數器」為主標題，webCounter 為專案代號。清單主標題由 catalog.local 獨立登記。已核對 Local v001、區網可開啟，正式站依本次授權建立。測試後從 kit 執行 node tools/catalog.mjs --refresh。私人網址不寫入專案。
- 已同步共用規則快照、18 語系名稱及發版前檢查。本次已將握持穩定與長時間操作的人體工學加入共用 design.md 及 AGENTS.md 驗收清單。webCounter 最常用情境為單手直握 iPhone，已完成壓板預覽，實機握持待測。GitHub 公開 webApps 目錄隨首次發布登錄，部署後核對線上與離線目錄 18 語系搜尋、名稱、版本及 README 連結。
- 已設定正式網址、18 語言連結與網站地圖。未設定統計與驗證，不沿用其他 App 資料。

## v009 · 直接更名

- webCounter 移至 [counter](https://peterkuo.github.io/counter/)，保留 Git 歷史、舊版封存與原有偏好儲存鍵。舊圖示可能需要從新網址重新加入主畫面。後續使用新專案名稱，較早的紀錄沿用當時路徑。
