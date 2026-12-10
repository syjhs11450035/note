# 後端擴充

把受信任的 PHP 擴充放在此資料夾；應用啟動時會自動載入其中的 PHP 檔。

可監聽的事件：`node.created`、`node.saved`、`task.created`、`task.updated`、`me`。

```php
on('node.saved', function ($data) {
    // 在此處理已儲存的文件事件。
});
```

這些程式會以 PHP 伺服器權限執行，只放入自己檢查過的程式碼。
