# Book 筆記與工作區

Book 是一個以 PHP、SQLite 和原生 JavaScript 製作的繁體中文筆記應用。它提供個人與團隊工作區、資料夾、文件編輯器、白板、待辦清單、註解、附件，以及文件匯出和列印功能。文件工具列支援文字格式、螢光筆、常用文字色票、尋找與取代和儲存狀態提示；編輯文件時，可在自動儲存狀態右側直接分享文件。

團隊可移除成員或退出；擁有者退出時需移交給其他成員。刪除團隊會將工作區標記為封存，保留工作區 ID、成員 ID 和事件歷程供追溯。文件分享可設定為工作區成員、指定已註冊帳號或任何持有連結者；公開連結唯讀，且不公開附件。短連結格式為 `/{分享者ID}/{短碼}`，預設產生 4 碼，也可自訂 4–24 字元，並可管理和撤銷。白板從目前視窗邊緣自動延展，可往四周平移；每位使用者的白板位置和縮放會在同一瀏覽器記憶。

指定帳號收到的文件會列在首頁「與我分享」區；工作區清單可依名稱、類型或分享者過濾。公開歡迎文件位於 `/w.md`，不需登入即可閱讀，並列在個人工作區根目錄的分享區下方；點選後會以編輯器唯讀載入 Markdown 內容。

## 需求

- PHP 8.0 或更新版本
- PHP 擴充：PDO SQLite、DOM、mbstring、cURL
- Apache（需允許 `.htaccess` 與 `mod_rewrite`），或可執行 PHP 的其他 Web 伺服器
- 完整文件編輯器和 Word 匯出會從 CDN 載入套件；離線時文件可使用本機精簡編輯器。Google Fonts 圖示會使用內建文字圖示作為離線替代

## 本機啟動

在專案根目錄執行：

```sh
php -S 127.0.0.1:8000 router.php
```

接著開啟 <http://127.0.0.1:8000>。`router.php` 也會將 `/{使用者ID}/{4碼短碼}` 路徑送回應用入口。首次啟動時，應用會在 `data/note.sqlite` 建立資料庫；執行 PHP 的帳號需要能寫入 `data/`。

若使用 Apache，請確認網站根目錄指向專案目錄，並啟用 `.htaccess` 規則。`data/.htaccess` 會禁止瀏覽器直接讀取資料庫與附件資料。

### 文件儲存錯誤：缺少 `DOMDocument`

若 API 回報伺服器缺少 PHP DOM 擴充，在 Debian／Ubuntu 安裝 `php-xml`（或與目前 PHP 版本相符的套件，例如 `php8.2-xml`），然後重啟 PHP-FPM、Apache 或執行應用的 PHP 伺服器。確認 `php -m` 清單中有 `dom`。此擴充負責安全清理文件 HTML；未安裝時系統會拒絕儲存文件並回傳 JSON 錯誤，不會寫入未清理的 HTML。

## Google 登入（選用）

1. 在 Google Cloud 建立 OAuth 2.0 網頁用戶端，將授權重新導向 URI 設為部署網址加 `/api/google.php?a=cb`。
2. 在執行 PHP 的環境設定 `BOOK_GOOGLE_CLIENT_ID`、`BOOK_GOOGLE_CLIENT_SECRET` 和 `BOOK_GOOGLE_REDIRECT`。
3. Google 登入目前預設停用。完成設定並確認要開放後，再設定 `BOOK_GOOGLE_LOGIN_ENABLED=1`；以 HTTPS 部署，並確認網站可連線到 Google OAuth 端點。

請勿將真實用戶端密鑰提交到版本控制或公開下載區。若服務位於反向代理後，請確認 PHP 能正確判斷 HTTPS，否則登入 Cookie 的安全旗標可能無法按預期設定。

## 資料與附件

- SQLite 資料庫位於 `data/note.sqlite`。
- 附件以資料庫 BLOB 儲存；目前單檔上限為 1 MB，每位使用者上限為 30 MB。
- 備份時請一併備份資料庫。使用 SQLite 時，建議先用 SQLite 備份工具建立一致的備份，再複製備份檔。
- 資料庫檔案與設定檔不應由 Web 伺服器直接公開提供。

## 擴充

- 前端擴充檔放在 `assets/plugins.js`，可透過 `Book.types`、`Book.on()` 等介面擴充節點類型或監聽事件。
- 後端擴充 PHP 檔放在 `app/plugins/`；系統會自動載入其中的 PHP 檔。只放入自己信任的程式碼，因為外掛會以伺服器 PHP 權限執行。
- JS 套件商店和自訂擴充功能的使用方式見 [`js套件.md`](js套件.md)。

### JavaScript 套件商店

文件編輯器提供「應用」、「插入」和「自訂」功能區；「應用」整合商店瀏覽、套件呼叫插入與我的應用入口，可瀏覽首頁、搜尋套件、查看開發者作品、依工具類型篩選或上傳套件；「插入」提供文件內容和套件呼叫工具；「自訂」顯示維護者在 `assets/plugins.js` 註冊的 `Book.menuExt` 命令，並可管理自己的套件。商店依套件作者、指令和工具類型呈現套件卡片。套件名稱是小寫 ID，指令表使用 JSON，例如：

```json
[{"id":"cube","label":"魔術方塊","description":"顯示一個方塊"}]
```

商店內建由 **GPT** 作者提供的「魔術方塊組合包」、「辦公必備組合包」、「外部圖片卡片」和「YouTube 影片卡片」。每個應用都有獨立的 `.js` 原始碼，應用資訊與指令集中在 [`assets/builtin/manifest.json`](assets/builtin/manifest.json)；新增內建作品只需新增 JS 檔並更新 manifest。插入畫面會依指令 JSON 即時顯示選單與參數欄位，並提供呼叫預覽。一般使用者仍可從商店上傳，套件會存入 SQLite 並顯示登入帳號名稱。文件呼叫格式是 `{使用者ID/套件ID,指令ID 其他內容}[說明]`，例如 `{0/magic-cube,cube}[展示魔術方塊]` 或 `{0/youtube-video,video https://youtu.be/影片ID}[教學影片]`。可在編輯器直接輸入或貼上此格式，也可從商店插入。

套件程式碼需回傳 `render(api, context)`，可用 `api.text()`、`api.image()` 或 `api.canvas()` 輸出文字和圖片：

```js
return {
  render(api, context) {
    if (context.command.id === "cube") {
      const canvas = api.canvas(320, 180);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(20, 20, 80, 80);
      ctx.fillStyle = "#222";
      ctx.fillText(context.args || "魔術方塊範例", 20, 130);
    }
  }
};
```

文件中的套件呼叫載入時會自動啟動，不需要另外按執行按鈕。使用者上傳的套件會標示「未驗證開發者」，每次載入前都會詢問是否允許；目前只有 GPT 內建套件使用保留作者 ID `0` 並略過確認。程式只在 sandbox iframe 中執行，沒有登入 Cookie 或一般網路連線權限；外部圖片只允許 Unsplash、Wikimedia、Pexels 的指定圖片主機，影片只允許 YouTube 隱私強化播放器。套件可輸出文字、圖片、畫布及這兩種受限外部媒體。套件來源由 `/{使用者ID}` 的 PHP 路徑 `/js/{使用者ID}/?name={套件ID}` 提供。

編輯器會容忍舊文件或貼入資料缺少部分套件欄位；建立分享後會顯示完整網址與「複製連結」按鈕；剪貼簿 API 不可用時會選取網址，方便手動複製。既有連結可從分享視窗管理並重新顯示網址。若分享服務沒有回傳有效連結，會顯示錯誤訊息而不使用無效網址。

部署前請確認 PHP 版本與 PDO SQLite、DOM、mbstring、cURL 擴充，讓 Web 服務帳號可寫入 `data/`，並確認 Apache `.htaccess` 或反向代理規則封鎖資料庫與設定目錄、轉送 `api/` 和短連結路徑。資料庫備份與還原步驟見 [`驗收紀錄.md`](驗收紀錄.md)。

若工作區主畫面無法載入，內容區會顯示載入狀態；API 等待超過 12 秒或失敗時，會顯示錯誤和重新載入按鈕。首頁的「與我分享」清單會在工作區內容出現後另外載入，分享 API 暫時無法連線時不會阻擋整頁顯示。透過反向代理或 Code Server 開啟時，請確認代理有轉送 `api/` 路徑。

## 主要目錄

```text
api/          JSON API、文件檢視、套件商店與 sandbox JavaScript 輸出端點
app/          設定、共用程式與伺服器外掛
  builtin_plugins.php 由 manifest 載入 GPT 內建應用
  plugins/    後端擴充與說明
google/       維護者 OAuth 備忘（Apache 禁止 Web 存取；不放實際 Secret）
assets/       前端樣式與模組化 JavaScript
  builtin/    GPT 內建套件原始碼、manifest.json 與維護說明
  api.js      共用 JSON API 呼叫器
  auth.js     登入與註冊畫面
  app.js      共用狀態與工作區導覽
  markdown.js Markdown 轉 HTML
  editor-engine.js TipTap、Word 匯出與工具列共用功能
  share-ui.js 分享連結介面
  editor.js   文件編輯器介面
  board.js    白板與便利貼
  tasks.js    待辦清單
  plugins.js  前端擴充介面
  main.js     啟動與導覽事件
data/         SQLite 資料庫（需可寫入）
index.html    應用入口
router.php    PHP 本機伺服器的短連結與 JS 套件路由
```

