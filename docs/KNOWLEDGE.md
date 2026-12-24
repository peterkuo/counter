# counter 專案知識庫

> 最後壓縮日期：2026-12-25（初次整理）
> 本檔只記錄 `counter` 專案專屬的關鍵原則、決策與踩坑（壓縮後建議 ≤ 120 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🏛️ 第一層：憲法原則（不可動底線）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。

- 單一手按計數器定位：米白機身、黑底機械數字輪、暖橘色大面積圓角壓板，不自行新增多組管理、目標或歷史圖表。
- 單手握持與防誤觸：優先直握 iPhone 左右手連按，整塊橘色壓板皆可觸發，握持邊緣保留空白；直向鍵在下、橫向在右，按鍵位置在進位／歸零／復原期間不得抖動。
- 計數範圍與安全操作：每次加減 1（0–999999），點數字改起始值，長按 ↺ 一秒歸零（放開或滑開取消），歸零後六秒內且尚未繼續計數可復原。
- 既有資料與路徑穩定：保留既有 `localStorage` 鍵（`webCounter.count`、`webCounter.sound`、`webCounter.language`）及固定啟動路徑 `./`，改顯示名稱或更名不強制遷移使用者儲存鍵。
- 隱私與離線獨立：預設無聲（不以無聲音訊防休眠）；GoatCounter 僅在正式站 `/counter/` 線上頂層可見時記一次固定路徑；離線單檔與歷史封存不啟用追蹤與更新程式。

## ⭐ 第二層：核心重點與現行決策（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-21`｜路徑直接更名為 `/counter/`（v009–v010）｜Git 歷史、舊版封存 `history/v001–v009.html` 與 `webCounter.*` 儲存鍵均保留，README 連至 `/webApps/`。
- `2026-12-20`｜雙快取隔離更新（v003）｜一般瀏覽器分頁開啟／重載自動查版（`browser` cache），獨立安裝版維持手動更新（`manual` cache），離線 HTML 固定版本。
- `2026-12-20`｜大面積圓角壓板取代舊圓鍵（v002）｜依 Line Seiki H-102 現場點數情境，視線留在目標上、拇指自然落點即可連按；桌面限縮機身尺寸，寬視窗左右並排。
- `2026-12-20`｜18 語系動態主畫面名稱｜英文採 `Counter`，其餘沿用 `tools/directory-names.json`；`language.js` 在頁首優先決定語言與 manifest，由 `tools/offline.mjs` 一併產出 `home-names.js` 與 17 份語系 manifest。
- `2026-12-20`｜歷史版本按需載入與快取補檔（v005–v006）｜`history/index.json` 與封存檔不進 SW 預快取；封存檔透過 CSP `default-src 'none'` 與 `archive:webCounter:<ver>:` 隔離儲存。
- `2026-12-25`｜R042 署名與公開清單連結（v011）｜頂部 `.version-line` 獨立包住 `#version` 與 `.byline`（`by TaiOne`），允許選取複製；`#moreApps` 置於 `<footer>` 底部（離線版保留），`verify.mjs` 與 `history.mjs` 採精準單連結白名單。
- `2026-12-25`｜品牌字樣一致化與 R037／R053／R034 補齊（v012）｜機身 `.brand` 改為 `counter`（保留 `webCounter.*` 儲存鍵）；`sw.js`／`site.js` 接入 `from=webApps` 覆寫安裝模式並清理內部參數；R053 歸類純個人即時工具放「？」頂端 `#share`；R034 以安全 `renderRich()` 渲染 3 段粗體說明。

### 踩坑與解法（防重踩）
- `2026-12-20`｜Edge 觸控重導向導致鍵外誤觸｜瀏覽器會將鍵外 8px 觸碰指派給最近按鈕且合成 click 座標偏移 → `app.js` 在 `#add`/`#subtract`/`#reset` 的 `pointerdown` 以 `elementFromPoint(e.clientX, e.clientY)` 核對並標記 `.miss`，保留鍵盤與輔助點擊。
- `2026-12-20`｜橫向螢幕鍵盤裁切數值欄（v007）｜橫向可視高度 157px 時輸入欄超出 52px → `#editor` 監聽 `visualViewport` 加上 `.above-keyboard` 動態設定 `--visible-top`/`--visible-height` 並允許彈窗內部捲動。
- `2026-12-20`｜舊版 SW 缺 `versions.js`（v006）｜舊 worker 依較短清單更新頁面 → `activate` 與 `refresh` 呼叫 `completeHistoryMenu()` 單獨補抓 `./versions.js`，不升版安裝版。
- `2026-12-25`｜R042 與 `offline.html`／歷史封存安全檢查衝突｜加入 `#moreApps` 外部清單連結會被 `/(?:href|src)\s*=/` 誤擋 → 在 `tools/history.mjs` 與 `tools/verify.mjs` 只精準剔除單一 `https://peterkuo.github.io/webApps/` 連結後再執行嚴格禁用檢查。
- `2026-12-25`｜`main` 的 `user-select: none` 會鎖住版號與署名選取｜R042 要求可選取複製 → 對 `.version-line` 顯式覆寫 `user-select: text`、`cursor: text`，並保留高頻按鍵防選取。
- `2026-12-25`｜合成 `keydown` 事件目標為 `document` 時 `e.target.matches` 噴 TypeError → `app.js` 改用 `e.target?.matches?.(...)`。
- `2026-12-25`｜Modal `<dialog>` 內複製備援需將暫存 `<textarea>` 掛在 `dialog` 內而非 `document.body` → `showModal()` 會使 `body` 成為 inert 導致 `select()` 失效。

## 📥 第三層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。
