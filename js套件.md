# JavaScript 套件與擴充功能

Book 有兩種擴充方式：

- **JS 套件**：從編輯器上傳到套件商店，能插入文件並在 sandbox 中輸出文字、圖片、畫布或受限的外部媒體。
- **前端擴充功能**：由維護者在 `assets/plugins.js` 註冊，提供自訂文件類型、工具列命令或事件處理。編輯器的「自訂」功能區會列出註冊的工具。

## 在編輯器使用套件

1. 開啟文件，進入「應用」功能區，選擇「上傳」。
2. 輸入套件 ID、名稱、工具類型、說明、指令表 JSON 和 JavaScript 程式碼。
3. 到「應用」功能區的首頁、搜尋、開發者作品或工具類型瀏覽套件，選擇指令旁的「插入」。
4. 文件內會出現套件呼叫卡片；使用者上傳的套件會標示「未驗證開發者」，每次按「執行」都會先詢問是否允許。取消確認時程式不會載入。

以相同套件 ID 再次上傳會更新套件。套件會公開顯示在商店，請勿放入密碼或私人資料。

## 指令表

指令表是 JSON 陣列，最多 40 個指令。每個指令需要唯一 ID 和顯示名稱，也可設定 `inputs`，讓插入介面依 JSON 顯示文字欄位或下拉選單、範例和指令說明：

```json
[
  {"id":"cube","label":"魔術方塊","description":"繪製 3×3 方塊"},
  {"id":"scramble","label":"打亂公式","description":"產生隨機轉動公式"},
  {"id":"video","label":"YouTube 影片","description":"插入影片網址","inputs":[{"id":"url","label":"YouTube網址","type":"text","example":"https://youtu.be/xxxxxxxxxxx"}]}
]
```

套件 ID 和指令 ID 必須以小寫英文字母開頭，只能包含小寫英文字母、數字、底線和連字號。套件 ID 長度為 2–40 字元；指令 ID 長度為 1–32 字元。

## 文件呼叫語法

格式：

```text
{使用者ID/套件ID,指令ID 參數}[說明]
```

範例：

```text
{0/magic-cube,cube}[展示方塊]
{42/office-essentials,checklist 報告,回覆郵件,準備會議}[今天要做的事]
{0/youtube-video,video https://youtu.be/影片ID}[教學影片]
```

數字 `0` 是 GPT 內建套件的保留作者 ID。其他套件使用上傳者的使用者 ID。建議從商店按「插入」，避免手動輸入 ID 錯誤。

## 程式格式與輸出 API

程式需回傳物件，並提供 `render(api, context)`：

```js
return {
  render(api, context) {
    if (context.command.id === "cube") {
      const canvas = api.canvas(270, 180);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(20, 20, 80, 80);
      ctx.fillStyle = "#222";
      ctx.fillText(context.args || "魔術方塊", 20, 130);
    }
  }
};
```

`context` 提供 `package`、`command`、`args`、`params` 和 `description`。有 `inputs` 設定的指令會把欄位值編碼為 URL query 字串放入 `args`，例如 `url=https%3A%2F%2Fexample.com%2Fwatch%3Fa%3D1%26b%3D2`。sandbox 使用 `URLSearchParams` 還原欄位，因此可以用 `context.params.url` 取得原始網址 `https://example.com/watch?a=1&b=2`。沒有欄位設定的舊指令仍可直接使用 `context.args`。可用的輸出方法：

| 方法 | 用途與限制 |
| --- | --- |
| `api.text(value)` | 以純文字輸出，最多 10,000 字元。 |
| `api.image(dataUrl, alt)` | 顯示 PNG、JPEG 或 WebP 的 base64 data URL，圖片上限 1 MB。 |
| `api.canvas(width, height)` | 建立畫布並回傳 Canvas；尺寸最高 1200 × 800。 |
| `api.externalImage(url, alt)` | 載入 HTTPS 圖片；僅允許 `images.unsplash.com`、`upload.wikimedia.org`、`images.pexels.com`。 |
| `api.youtube(idOrUrl)` | 嵌入 YouTube 隱私強化播放器；接受影片 ID、`youtu.be`、watch、embed 和 shorts 網址。 |

例子：

```js
return {
  render(api, context) {
    if (context.command.id === "image") {
      api.externalImage(context.params.url || context.args, context.params.alt || context.description || "外部圖片");
    }
  }
};
```

## 內建 GPT 套件

每個內建作品都有獨立 JavaScript 檔案，路徑與商店登錄資料列在 [`assets/builtin/README.md`](assets/builtin/README.md) 和 [`assets/builtin/manifest.json`](assets/builtin/manifest.json)。PHP 由 `app/builtin_plugins.php` 載入 manifest，`api/plugins.php` 將它們與使用者上傳作品一併提供給商店。一般使用者上傳則透過商店表單送到 `api/plugins.php?a=save`，程式碼會存進 SQLite 並綁定登入者 ID。

商店目前提供：

- **魔術方塊組合包**：繪製方塊示意圖、產生打亂公式。
- **辦公必備組合包**：會議紀錄框架、待辦清單、每日規劃卡。
- **外部圖片卡片**：顯示支援網站上的圖片。
- **YouTube 影片卡片**：插入受限的 YouTube 播放器。

## 安全與部署

- 使用者上傳的套件尚未驗證，每次執行前會要求確認；GPT 內建套件不會詢問。
- 確認後，套件才會在 sandbox iframe 執行；取消時不會建立 iframe，也不會載入程式。
- 套件沒有登入 Cookie，也沒有一般網路連線權限；外部圖片和 YouTube 由受限 API 提供。
- 請勿將套件程式碼當作伺服器 PHP 外掛。JS 套件只在瀏覽器隔離框架執行。
- PHP 端路徑為 `/js/{使用者ID}/?name={套件ID}&command={指令ID}`；套件內容由 SQLite 儲存。
- 上傳程式碼上限為 100 KB。可直接在編輯器程式碼欄撰寫，不必壓成單行。
- 目前沒有開發者驗證流程，因此所有使用者上傳的套件都會維持未驗證狀態。

## 維護者前端擴充

`assets/plugins.js` 會在應用啟動時載入。可使用 `Book.menuExt` 新增「自訂」功能區中的命令，也可用 `Book.types` 註冊節點類型、以 `Book.on()` 監聽事件。範例骨架：

```js
Book.menuExt = Book.menuExt || [];
Book.menuExt.push(["我的工具", ({ ed }) => {
  ed.chain().focus().insertContent("由擴充功能插入的文字").run();
}]);
```

此方式屬於維護者部署的前端程式碼，會以應用本身權限執行；只載入自己審查過的程式碼。一般使用者上傳的商店套件則受前述 sandbox 限制。
