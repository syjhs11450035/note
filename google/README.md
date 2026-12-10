# Google OAuth 設定備忘

此資料夾只放給維護者閱讀的設定說明，不由 Book 的 PHP 程式載入或顯示。Apache 規則會拒絕所有 `google/` 網址請求。

## OAuth 憑證

在 Google Cloud 建立 OAuth 2.0 網頁用戶端，並將授權重新導向 URI 設為：

```text
https://你的網域/api/google.php?a=cb
```

把以下環境變數設定在執行 PHP 的服務環境；不要將實際值寫進此文件或提交到版本控制：

- `BOOK_GOOGLE_CLIENT_ID`
- `BOOK_GOOGLE_CLIENT_SECRET`
- `BOOK_GOOGLE_REDIRECT`

其中 `BOOK_GOOGLE_REDIRECT` 必須與 Google Cloud 中登記的 URI 完全相同。設定完成後重新載入 PHP 服務，登入頁才會顯示 Google 登入按鈕。

## 憑證備份

- 將 Client ID 和 Client Secret 備份在有存取控制的密碼管理器或機密管理服務。
- 備份服務環境設定時，使用加密的備份並限制可讀取的人員；不要把 Secret 放進 `README.md`、原始碼、SQLite 資料庫或公開備份。
- 若 Secret 曾被提交或公開，請立即在 Google Cloud 撤銷並重新建立。

## Web 伺服器存取限制

專案根目錄及此資料夾的 `.htaccess` 會在 Apache 上封鎖 `google/`。請確認 Apache 啟用 `mod_rewrite`，且網站目錄允許 `.htaccess` 規則（`AllowOverride`）。若使用 Nginx 或其他不讀取 `.htaccess` 的伺服器，需在伺服器設定中另外拒絕 `/google/`；PHP 應用本身不會讀取或輸出此目錄內容。
