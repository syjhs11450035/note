# GPT 商店應用

每個 GPT 內建應用都有自己的 JavaScript 原始碼檔，並在 `manifest.json` 設定商店名稱、圖示、分類、預覽和指令。

| 應用 | 原始碼 |
| --- | --- |
| 魔術方塊組合包 | `magic-cube.js` |
| 辦公必備組合包 | `office-essentials.js` |
| 外部圖片卡片 | `external-image.js` |
| YouTube 影片卡片 | `youtube-video.js` |

新增 GPT 內建應用時，新增一個 `.js` 檔並在 `manifest.json` 加入對應項目；各指令可在 `inputs` 設定 `id`、`label`、`type`、`example`，插入表單會依設定生成欄位和預覽。`app/builtin_plugins.php` 會讀取 manifest，`api/plugins.php` 再把應用列入商店；`api/js.php` 會依套件 ID 和指令 ID 載入該 JS。

一般使用者則從文件編輯器的「JS → 上傳應用」提交。使用者套件透過 `api/plugins.php?a=save` 存入 SQLite，作者會是登入的 Book 帳號，執行前會要求確認。GPT 內建套件使用保留作者 ID `0`，由本目錄的程式碼提供。
