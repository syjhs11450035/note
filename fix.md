# fix｜近期修正

較早的修正紀錄已封存至 [history/26/1209/fix.md](history/26/1209/fix.md)。

## 待修正

- [x] 確認商店以 URL query 編碼插入參數，sandbox 以 `URLSearchParams` 還原至 `context.params`；補足特殊字元說明。
- [x] 「最新」頁面先依可解析的日期排序；內建應用沒有日期時，穩定依 manifest 順序排列。
- [x] 商店頂部搜尋欄與搜尋頁欄位同步更新，並即時更新結果。

## 已修正

- 修正 JS 套件 iframe 改用 `api/js.php` 直接載入，避免漂亮路由或 Apache 重寫規則未涵蓋時發生 404。
- 修正 Word 匯出不再把文件名稱寫成文件內的標題，並套用 A4、頁邊距、中文字型、段落間距與表格版面。
- Word 匯出補上附件、擴充套件呼叫文字與安全檔名處理；入口資源加入新快取版本。
- 修正 `/js/{使用者ID}/` 的 Apache 重寫規則並保留 query；載入器支援直接端點與漂亮路由。
- 外部 JS 擴充只保留單一圓角 iframe，移除外框、標籤與額外狀態欄；iframe 可動態回報並套用實際寬高。
- 修正 iframe 在套件尚未執行時先以空白小框閃爍的問題；載入完成後才顯示，並保留右下角原生縮放框。
- 恢復 Google Fonts Material Symbols Rounded 圖示載入，並保留離線或載入失敗時的 Unicode/文字圖示 fallback。
