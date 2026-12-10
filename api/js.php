<?php

require __DIR__ . '/../app/lib.php';
require __DIR__ . '/../app/builtin_plugins.php';

// 取得請求參數
$owner = (int) ($_GET['owner'] ?? 0);
$name = (string) ($_GET['name'] ?? '');
$command = (string) ($_GET['command'] ?? '');

// 驗證套件名稱與指令 ID
if (
    !preg_match('/^[a-z][a-z0-9_-]{1,39}$/', $name) ||
    !preg_match('/^[a-z][a-z0-9_-]{0,31}$/', $command)
) {
    http_response_code(404);
    exit;
}

// 取得套件資料
$p = null;

if ($owner === 0) {
    foreach (builtin_plugins() as $item) {
        if ($item['name'] === $name) {
            $p = [
                'title' => $item['title'],
                'commands' => json_encode(
                    $item['commands'],
                    JSON_UNESCAPED_UNICODE
                ),
                'source' => $item['source']
            ];
            break;
        }
    }
} else {
    $p = q(
        'SELECT title, commands, source
         FROM js_packages
         WHERE owner_id = ?
           AND name = ?
           AND published = 1',
        [$owner, $name]
    )->fetch();
}

// 套件不存在
if (!$p) {
    http_response_code(404);
    exit;
}

// 取得指定指令
$cmds = json_decode($p['commands'], true) ?: [];
$cmd = null;

foreach ($cmds as $item) {
    if (($item['id'] ?? '') === $command) {
        $cmd = $item;
        break;
    }
}

// 指令不存在
if (!$cmd) {
    http_response_code(404);
    exit;
}

// 將資料轉換為安全的 JSON
$jsonFlags =
    JSON_HEX_TAG |
    JSON_HEX_AMP |
    JSON_HEX_APOS |
    JSON_HEX_QUOT |
    JSON_UNESCAPED_UNICODE;

$source = json_encode($p['source'], $jsonFlags);

$context = json_encode([
    'package' => $p['title'],
    'command' => $cmd,
    'args' => '',
    'description' => ''
], $jsonFlags);

// HTTP 標頭
header('Content-Type: text/html; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

header(
    "Content-Security-Policy: sandbox allow-scripts allow-presentation; " .
    "default-src 'none'; " .
    "script-src 'unsafe-inline' 'unsafe-eval'; " .
    "style-src 'unsafe-inline'; " .
    "img-src data: blob: https://images.unsplash.com https://upload.wikimedia.org https://images.pexels.com; " .
    "frame-src https://www.youtube-nocookie.com; " .
    "connect-src 'none'; " .
    "media-src 'none'; " .
    "object-src 'none'; " .
    "base-uri 'none'; " .
    "form-action 'none'"
);

?>
<!doctype html>
<html lang="zh-Hant">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">

    <style>
        html,
        body {
            margin: 0;
            background: transparent;
            color: #252525;
            font: 15px/1.5 system-ui, sans-serif;
        }

        #out {
            overflow-wrap: anywhere;
            white-space: pre-wrap;
        }

        img {
            display: block;
            max-width: 100%;
            height: auto;
        }

        canvas {
            max-width: 100%;
        }

        .err {
            color: #9c2828;
        }
    </style>
</head>

<body>
    <div id="out"></div>

    <script>
        (() => {
            const source = <?= $source ?>;
            const context = <?= $context ?>;
            const root = document.getElementById('out');

            let timer = 0;
            let started = false;

            // 通知父頁面更新 iframe 高度
            const size = () => {
                if (!started) return;

                clearTimeout(timer);

                timer = setTimeout(() => {
                    parent.postMessage({
                        type: 'book-plugin-size',
                        width: Math.min(
                            560,
                            Math.max(40, document.documentElement.scrollWidth)
                        ),
                        height: Math.min(
                            600,
                            Math.max(40, document.documentElement.scrollHeight)
                        )
                    }, '*');
                }, 40);
            };

            new ResizeObserver(size).observe(root);

            // 套件 API
            const api = {

                // 輸出文字
                text(value) {
                    root.replaceChildren();

                    const p = document.createElement('span');
                    p.textContent = String(value ?? '').slice(0, 10000);

                    root.append(p);
                    size();
                },

                // 輸出 Base64 圖片
                image(data, alt = '') {
                    if (
                        typeof data !== 'string' ||
                        data.length > 1400000 ||
                        !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/i.test(data)
                    ) {
                        throw new Error(
                            '圖片只能使用小於 1 MB 的 PNG、JPEG 或 WebP data URL'
                        );
                    }

                    root.replaceChildren();

                    const img = document.createElement('img');
                    img.src = data;
                    img.alt = String(alt).slice(0, 200);

                    root.append(img);
                    size();
                },

                // 輸出受限制的外部圖片
                externalImage(url, alt = '') {
                    let u;

                    try {
                        u = new URL(url);
                    } catch {
                        throw new Error('圖片網址無效');
                    }

                    if (
                        u.protocol !== 'https:' ||
                        ![
                            'images.unsplash.com',
                            'upload.wikimedia.org',
                            'images.pexels.com'
                        ].includes(u.hostname)
                    ) {
                        throw new Error(
                            '圖片只支援 Unsplash、Wikimedia 和 Pexels 的 HTTPS 圖片'
                        );
                    }

                    root.replaceChildren();

                    const img = document.createElement('img');
                    img.src = u.href;
                    img.alt = String(alt).slice(0, 200);
                    img.referrerPolicy = 'no-referrer';

                    root.append(img);
                    size();
                },

                // YouTube 播放器
                youtube(input) {
                    let id = String(input || '').trim();

                    // 解析 YouTube 網址
                    const m = id.match(
                        /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/
                    );

                    if (m) {
                        id = m[1];
                    }

                    // 驗證影片 ID
                    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) {
                        throw new Error(
                            '請提供有效的 YouTube 網址或 11 碼影片 ID'
                        );
                    }

                    root.replaceChildren();

                    // 建立 iframe
                    const f = document.createElement('iframe');

                    f.width = '560';
                    f.height = '315';
                    f.src = 'https://www.youtube-nocookie.com/embed/' + id;
                    f.title = 'YouTube 影片';
                    f.loading = 'lazy';
                    f.referrerPolicy = 'no-referrer';

                    f.allow =
                        'accelerometer; encrypted-media; gyroscope; picture-in-picture';

                    f.allowFullscreen = true;

                    f.setAttribute(
                        'sandbox',
                        'allow-scripts allow-presentation'
                    );

                    f.style.maxWidth = '100%';

                    root.append(f);
                    size();
                },

                // 建立 Canvas
                canvas(width = 320, height = 180) {
                    const c = document.createElement('canvas');

                    c.width = Math.max(
                        1,
                        Math.min(1200, Number(width) || 320)
                    );

                    c.height = Math.max(
                        1,
                        Math.min(800, Number(height) || 180)
                    );

                    root.replaceChildren(c);
                    size();

                    return c;
                }
            };

            // 執行套件
            const run = payload => {
                if (started) return;

                started = true;

                context.args = String(payload.args || '').slice(0, 2000);

                context.params = Object.fromEntries(
                    new URLSearchParams(context.args)
                );

                context.description = String(
                    payload.description || ''
                ).slice(0, 200);

                try {
                    const result = (
                        new Function(
                            'api',
                            'context',
                            '"use strict";' + source
                        )
                    )(api, context);

                    if (typeof result === 'function') {
                        result(api, context);

                    } else if (
                        result &&
                        typeof result.render === 'function'
                    ) {
                        result.render(api, context);

                    } else if (typeof result === 'string') {
                        api.text(result);
                    }

                    size();

                } catch (e) {
                    root.className = 'err';

                    api.text(
                        '套件執行失敗：' +
                        (e?.message || '未知錯誤')
                    );
                }
            };

            // 接收父頁面傳來的執行資料
            addEventListener('message', e => {
                if (
                    e.source === parent &&
                    e.data?.type === 'book-plugin-context'
                ) {
                    run(e.data);
                }
            });

        })();
    </script>
</body>

</html>
<?php exit; ?>
