<?php
error_reporting(E_ALL);
ini_set('log_errors', '1');
set_time_limit(120);

const BOOK_REPO = 'syjhs11450035/note';
const BOOK_BRANCH = 'main';
const BOOK_MAX_FILES = 300;
const BOOK_MAX_FILE_SIZE = 8 * 1024 * 1024;
const BOOK_MAX_TOTAL_SIZE = 40 * 1024 * 1024;

function book_request(string $url): string {
    $ch = curl_init($url);

    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 30,
        CURLOPT_USERAGENT => 'Book-Auto-Updater',
        CURLOPT_HTTPHEADER => [
            'Accept: application/vnd.github+json'
        ]
    ]);

    $body = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);
    curl_close($ch);

    if ($body === false || $status !== 200) {
        throw new RuntimeException(
            "GitHub HTTP $status: $error"
        );
    }

    return $body;
}

function book_download(
    string $url,
    string $destination,
    int $limit
): int {
    $fp = fopen($destination, 'wb');

    if (!$fp) {
        throw new RuntimeException('Cannot create staging file');
    }

    $size = 0;
    $tooLarge = false;

    $ch = curl_init($url);

    curl_setopt_array($ch, [
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 40,
        CURLOPT_USERAGENT => 'Book-Auto-Updater',
        CURLOPT_WRITEFUNCTION =>
            function ($ch, $data) use ($fp, &$size, &$tooLarge, $limit) {
                $length = strlen($data);
                $size += $length;

                if ($size > $limit) {
                    $tooLarge = true;
                    return 0;
                }

                return fwrite($fp, $data);
            }
    ]);

    $ok = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);

    curl_close($ch);
    fclose($fp);

    if ($ok === false || $status !== 200) {
        @unlink($destination);

        throw new RuntimeException(
            $tooLarge ? 'File too large' :
            "Download failed: HTTP $status $error"
        );
    }

    return $size;
}

function book_valid_path(string $path): bool {
    if ($path === '' || str_contains($path, '\\')) {
        return false;
    }

    $parts = explode('/', $path);

    foreach ($parts as $part) {
        if (
            $part === '' ||
            $part === '.' ||
            $part === '..' ||
            str_starts_with($part, '.')
        ) {
            return false;
        }
    }

    if (in_array($parts[0], [
        'data',
        'google',
        '.git'
    ], true)) {
        return false;
    }

    if (basename($path) === '.htaccess') {
        return false;
    }

    if (in_array($path, [
        '404.php',
        'index.php',
        'v.txt'
    ], true)) {
        return false;
    }

    return true;
}

function book_mkdir(string $directory): void {
    if (
        !is_dir($directory) &&
        !mkdir($directory, 0755, true) &&
        !is_dir($directory)
    ) {
        throw new RuntimeException(
            "Cannot create directory: $directory"
        );
    }
}

function book_remove_tree(string $directory): void {
    if (!is_dir($directory)) {
        return;
    }

    $iterator = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator(
            $directory,
            FilesystemIterator::SKIP_DOTS
        ),
        RecursiveIteratorIterator::CHILD_FIRST
    );

    foreach ($iterator as $item) {
        if ($item->isDir()) {
            @rmdir($item->getPathname());
        } else {
            @unlink($item->getPathname());
        }
    }

    @rmdir($directory);
}

function book_update(): void {
    $root = __DIR__;

    // 1. 每次請求都檢查 GitHub v.txt
    $remoteVersion = book_request(
        'https://raw.githubusercontent.com/' .
        BOOK_REPO . '/' . BOOK_BRANCH . '/v.txt'
    );

    $localVersion = @file_get_contents(
        $root . '/v.txt'
    );

    // 2. 內容完全相同，不下載其他檔案
    if (
        $localVersion !== false &&
        $localVersion === $remoteVersion
    ) {
        return;
    }

    // 3. 取得固定 Commit
    $commit = json_decode(
        book_request(
            'https://api.github.com/repos/' .
            BOOK_REPO . '/commits/' . BOOK_BRANCH
        ),
        true
    );

    $sha = $commit['sha'] ?? '';

    if (!preg_match('/^[a-f0-9]{40}$/', $sha)) {
        throw new RuntimeException('Invalid GitHub commit');
    }

    // 4. 再確認固定 Commit 的版本內容
    $pinnedVersion = book_request(
        'https://raw.githubusercontent.com/' .
        BOOK_REPO . '/' . $sha . '/v.txt'
    );

    if (
        $localVersion !== false &&
        $localVersion === $pinnedVersion
    ) {
        return;
    }

    // 5. 取得同一 Commit 的檔案清單
    $treeData = json_decode(
        book_request(
            'https://api.github.com/repos/' .
            BOOK_REPO . '/git/trees/' . $sha . '?recursive=1'
        ),
        true
    );

    $tree = $treeData['tree'] ?? [];

    if (
        !is_array($tree) ||
        ($treeData['truncated'] ?? true)
    ) {
        throw new RuntimeException('Invalid GitHub tree');
    }

    $files = [];

    foreach ($tree as $item) {
        if (($item['type'] ?? '') !== 'blob') {
            continue;
        }

        $path = $item['path'] ?? '';

        if (book_valid_path($path)) {
            $files[] = $path;
        }
    }

    if (
        count($files) > BOOK_MAX_FILES ||
        !in_array('index.html', $files, true)
    ) {
        throw new RuntimeException('Invalid file list');
    }

    // 6. 建立暫存區
    $stage = sys_get_temp_dir() .
        '/book-' . bin2hex(random_bytes(8));

    book_mkdir($stage);

    try {
        $total = 0;
        $staged = [];

        // 7. 先下載全部檔案
        foreach ($files as $path) {
            $relative = $path === 'index.html'
                ? 'index.template.html'
                : $path;

            $destination = $stage . '/' . $relative;

            book_mkdir(dirname($destination));

            $url = 'https://raw.githubusercontent.com/' .
                BOOK_REPO . '/' . $sha . '/' . $path;

            $size = book_download(
                $url,
                $destination,
                BOOK_MAX_FILE_SIZE
            );

            $total += $size;

            if ($total > BOOK_MAX_TOTAL_SIZE) {
                throw new RuntimeException('Total size exceeded');
            }

            $staged[] = $relative;
        }

        // 8. 下載成功後才安裝
        foreach ($staged as $relative) {
            $source = $stage . '/' . $relative;
            $target = $root . '/' . $relative;

            book_mkdir(dirname($target));

            $temporary = $target .
                '.deploy-' . bin2hex(random_bytes(4));

            if (!copy($source, $temporary)) {
                throw new RuntimeException(
                    "Cannot copy: $relative"
                );
            }

            if (!rename($temporary, $target)) {
                @unlink($temporary);

                throw new RuntimeException(
                    "Cannot install: $relative"
                );
            }
        }

        // 9. 最後才更新本地版本檔
        $versionTemp = $root . '/v.txt.tmp';

        if (file_put_contents(
            $versionTemp,
            $pinnedVersion,
            LOCK_EX
        ) === false) {
            throw new RuntimeException('Cannot write v.txt');
        }

        if (!rename($versionTemp, $root . '/v.txt')) {
            @unlink($versionTemp);
            throw new RuntimeException('Cannot replace v.txt');
        }

    } finally {
        book_remove_tree($stage);
    }
}

// 10. 更新失敗不讓舊版首頁直接變成 HTTP 500
try {
    book_update();
} catch (Throwable $e) {
    error_log('[Book updater] ' . $e->getMessage());
}

// 11. 顯示首頁
$template = __DIR__ . '/index.template.html';

// 相容首次安裝：尚未建立 template 時使用舊 index.html
if (!is_file($template)) {
    $template = __DIR__ . '/index.html';
}

if (!is_file($template)) {
    http_response_code(503);
    exit('Book homepage template not found.');
}

header('Content-Type: text/html; charset=UTF-8');
readfile($template);
