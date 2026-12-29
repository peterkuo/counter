# counter 專案知識庫

> 最後壓縮日期：2026-12-25（R2 升級為四層結構）
> 本檔為 `counter` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後維持 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 定案索引 keep-counter

**單手連按與防誤清**　米白機身、黑底機械數字輪、整塊暖橘壓板可按。直向在下、橫向在右，保留長按歸零。

儲存鍵另依交接 R114 辦理。舊 web 前綴僅作沿革，不因保留操作手感而回改鍵名或重做遷移。

回測方式　左右手連按、按壓板邊緣、轉向、短按與長按歸零，核對按鍵不移動和計數。

依據為本層原有決議與交接。歷史對照 v010（1d49511e56b94222cc8c68d7d922ef317df93e0f），僅作相關行為參考。v015 核對。回測方式是驗證建議，不能推定真人核准整版。

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 讓人在現場點數時視線留在目標上、單手拇指自然盲按即可穩定累加的極簡手持機械風計數器，免登入、可離線、零干擾。

### 🏛️ 不可動憲法原則
- 單一手按計數器定位：米白機身、黑底機械數字輪、暖橘色大面積圓角壓板，不自行新增多組管理、目標或歷史圖表。
- 單手握持與防誤觸：優先直握 iPhone 左右手連按，整塊橘色壓板皆可觸發，握持邊緣保留空白；直向鍵在下、橫向在右，按鍵位置在進位／歸零／復原期間不得抖動。
- 計數範圍與安全操作：每次加減 1（0–999999），點數字改起始值，長按 ↺ 一秒歸零（放開或滑開取消），歸零後六秒內且尚未繼續計數可復原。
- 既有資料與路徑穩定：保留既有儲存鍵（`webCounter.count`、`webCounter.sound`、`webCounter.language`）及固定啟動路徑 `./`，改顯示名稱或更名不強制遷移舊鍵。
- 隱私與離線獨立：預設無聲（不以無聲音訊防休眠）；GoatCounter 僅在正式站 `/counter/` 線上頂層可見時記一次固定路徑；離線單檔與歷史封存不啟用追蹤與更新程式。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-20`（v001–v002 確認紀錄）：使用者於 iPhone 實測確認繁中「加入主畫面」預填名稱為「計數器」，並拍板採用大面積暖橘圓角壓板試作單手盲按體驗。
- `2026-12-25`（v012 決策紀錄）：使用者指示「依你判斷。開工，git gh，收尾」，定案機身品牌改為 `counter`、R053 分享鍵歸類純個人即時工具置於「？」頂端。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 白話記錄「AI 知道、但真人未必清楚」的平台限制、隱藏假設、技術取捨代價與未來升級選項。

- **為何不刪掉舊鍵 `webCounter.*`**：改名成 `counter` 若直接換儲存鍵，會讓老使用者更新後計數歸零。解法是保留舊鍵並鏡像寫入帶 `schemaVersion: 1` 的 `webCounter.meta`，兼顧相容與損毀 JSON 安全降級。
- **為何 `offline.html` 不能寫 `location.reload` 或 `localStorage.clear()`**：歷史封存檢查（`tools/history.mjs`）會用正則掃描離線單檔並加上 CSP `default-src 'none'`，同時改寫儲存鍵前綴來隔離各舊版。錯誤逃生出口改用逐鍵 `removeItem` 與 `location.assign(...)`，完全符合離線與歷史安全閘門。
- **為何雙快取並存（browser vs manual）**：瀏覽器分頁習慣每次打開都是新版，但主畫面安裝版在現場點數途中突然自動重載會中斷作業或弄丟復原視窗；代價是多維護一條快取與啟動參數辨識邏輯。
- **為何分享鍵不放主頁、而放「？」頂端**：主頁 80% 操作是連按橘色壓板，多一顆按鈕只會佔空間並增加誤觸；把 `#share` 放在「？」頂端兼顧 R053 分享可達性與主畫面極簡。
- **實機與模擬的落差**：無頭瀏覽器（Edge CDP / Playwright）可驗排版、對比、互動、離線與快取，但無法取代 iPhone Safari／Android Chrome 實機的握持手感、安全區清晰度、震動、實體 `⌘S` 與螢幕鍵盤動畫。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-26`｜Wave3 旗艦打磨（v014）｜依評審團 Top 3 修正歸零／上限禁用鍵假按壓感並視覺淡化；`#undo` 橫跨 `.row` 前 55% 解決窄螢幕多語系斷字；桌面補齊 `-`/`ArrowDown`/`Backspace` 與 `+`/`=`/`ArrowUp` 熱鍵；`feedback()` 依 `+1`/`-1`/歸零區分音高；「？」說明窗將雙平台安裝收進 `#installGuide`、觸控裝置隱藏 `Ctrl+S` 並將線上計數白話說明移至 `footer`。
- `2026-12-25`｜R2 規範升級、UI 打磨與 CI（v013）｜補齊共用 CSS Design Tokens、Open Graph meta、`webCounter.meta`（`schemaVersion: 1`）、全域錯誤逃生出口 `#appError`、`?` 開說明快捷鍵、浮動不擠動版面 1.8s `#shareStatus` Toast、`.github/workflows/verify.yml` 與 `tools/smoke.mjs`，並封存 `v012`。
- `2026-12-25`｜品牌字樣一致化與 R037／R053／R034（v012）｜機身 `.brand` 改為 `counter`；`sw.js`／`site.js` 接入 `from=webApps` 並清理內部參數；「？」頂端加 `#share`；說明採安全 `renderRich()` 渲染 3 段粗體重點。
- `2026-12-25`｜R042 署名與公開清單連結（v011）｜頂部 `.version-line` 獨立包住 `#version` 與 `.byline`（`by TaiOne`，可選取複製）；`#moreApps` 置於 `<footer>` 底部，驗收工具採精準單連結白名單。
- `2026-12-21`｜路徑直接更名為 `/counter/`（v009–v010）｜保留 Git 歷史、歷史封存與 `webCounter.*` 儲存鍵，README 連至 `/webApps/`。
- `2026-12-20`｜大面積圓角壓板與 18 語系動態主畫面名稱（v001–v002）｜參考 Line Seiki H-102 單手點數情境；英文主畫面採 `Counter`，`tools/offline.mjs` 一併產出 `home-names.js` 與 17 份語系 manifest。
- `2026-12-20`｜雙快取隔離更新與歷史封存（v003–v006）｜`history/` 不進 SW 預快取；封存檔透過 CSP `default-src 'none'` 與 `archive:webCounter:<ver>:` 隔離。

### 踩坑與解法（防重踩）
- `2026-12-25`｜`prefers-reduced-motion: reduce` 縮短動畫至 `0.01ms` 會誤導長按歸零進度｜改在該 media query 隱藏 `#reset.holding span::before` 填滿動畫，改以靜態暖橘色底提示長按中，維持 1 秒語義正確。
- `2026-12-25`｜`verify.mjs` 鎖死 `#share` 標籤字串且 `style.css` 禁寫 `url(`｜改在 `app.js` 的 `translate()` 內動態 `prepend` 內聯 SVG 分享圖示，保留 18 語系與 RTL 鏡像相容。
- `2026-12-25`｜`history.mjs` 嚴格檢查 `localStorage` 呼叫格式與註解｜所有存取必須直寫 `localStorage.getItem/setItem/removeItem(...)`，不可存成變數、呼叫 `.clear()` 或在註解留裸字樣。
- `2026-12-25`｜R042 與 `offline.html` 外部連結檢查衝突｜只精準剔除單一 `#moreApps` 連結後再執行禁用正則；`main` 的 `user-select: none` 須於 `.version-line` 覆寫為 `text`。
- `2026-12-25`｜合成 `keydown` 事件目標為 `document` 時 `e.target.matches` 噴 TypeError → 改用 `e.target?.matches?.(...)`；Modal `<dialog>` 內複製備援 `<textarea>` 須掛在 `dialog` 內而非 `document.body`。
- `2026-12-20`｜Edge 觸控重導向導致鍵外誤觸｜在 `#add`/`#subtract`/`#reset` 的 `pointerdown` 以 `elementFromPoint` 核對並標記 `.miss`，保留鍵盤與輔助點擊。
- `2026-12-20`｜橫向螢幕鍵盤裁切數值欄（v007）｜`#editor` 監聽 `visualViewport` 套用 `.above-keyboard` 動態調整 `--visible-top`/`--visible-height`。
- `2026-12-20`｜舊版 SW 缺 `versions.js`（v006）｜`activate` 與 `refresh` 呼叫 `completeHistoryMenu()` 單獨補抓 `./versions.js`，不升版安裝版。

## 📥 第四層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題、收尾或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。

（2026-12-25 R2 升級收尾已全數壓縮上移）


## 領域與參考關係

```knowledge-links
{"app":"counter","domain":"計數器","families":[],"links":[]}
```
