# TODO｜近期處理

較早的完成紀錄與檢視建議已封存，請見 [history/README.md](history/README.md)。評分與整體建議見 [rating.md](rating.md)。

## 待處理

- [x] 修正 JS 應用商店「最新」排序：可解析日期優先，新舊次序明確；無日期的內建項目穩定依 manifest 順序排列。
- [x] 確認並記錄套件參數格式：商店用 URL query 格式編碼欄位，執行端由 `URLSearchParams` 解析成 `context.params`；補上含特殊字元的例子。
- [x] 同步商店頂部搜尋欄與搜尋頁搜尋欄，輸入和結果即時一致。
- [x] 建立登入、儲存、分享、附件、唯讀與套件執行的手動驗收清單，記錄於 `驗收紀錄.md`。
- [ ] 持續拆分編輯器剩餘模組；本次先將分享介面抽到 `assets/share-ui.js`。

## 歷史位置

- 本檔案封存副本：[history/README.md](history/README.md)
- 舊修正清單：[history/26/1209/fix.md](history/26/1209/fix.md)
