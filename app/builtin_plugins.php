<?php
// Public catalog entries for curated JavaScript apps. App code lives in assets/builtin/.
function builtin_plugins(): array {
  static $packages;
  if ($packages !== null) return $packages;

  $root = __DIR__ . '/../assets/builtin/';
  $manifest = json_decode((string)file_get_contents($root . 'manifest.json'), true);
  if (!is_array($manifest)) {
    error_log('Invalid built-in app manifest: assets/builtin/manifest.json');
    return $packages = [];
  }

  $packages = [];
  foreach ($manifest as $entry) {
    if (!is_array($entry)) continue;
    $name = (string)($entry['name'] ?? '');
    $file = (string)($entry['file'] ?? '');
    $commands = $entry['commands'] ?? null;
    if (!preg_match('/^[a-z][a-z0-9_-]{1,39}$/', $name)
      || $file !== $name . '.js'
      || !is_array($commands)
      || !is_file($root . $file)) {
      error_log('Skipped invalid built-in app entry: ' . $name);
      continue;
    }
    $source = file_get_contents($root . $file);
    if (!is_string($source) || trim($source) === '') {
      error_log('Skipped empty built-in app source: ' . $file);
      continue;
    }
    $packages[] = [
      'owner_id' => 0,
      'owner_name' => 'GPT',
      'name' => $name,
      'title' => (string)($entry['title'] ?? $name),
      'description' => (string)($entry['description'] ?? ''),
      'icon' => (string)($entry['icon'] ?? '🧩'),
      'preview' => (string)($entry['preview'] ?? ''),
      'category' => (string)($entry['category'] ?? 'other'),
      'commands' => $commands,
      'source' => $source,
    ];
  }
  return $packages;
}
