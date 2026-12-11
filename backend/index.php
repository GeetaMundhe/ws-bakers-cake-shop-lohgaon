<?php
declare(strict_types=1);

if (PHP_SAPI === 'cli-server') {
    $file = __DIR__ . parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    if (is_file($file) && !str_ends_with($file, '.php')) return false;
}

require __DIR__ . '/core/helpers.php';
require __DIR__ . '/core/util.php';
require __DIR__ . '/core/upload.php';
require __DIR__ . '/core/auth.php';
foreach (glob(__DIR__ . '/api/*.php') ?: [] as $apiFile) require_once $apiFile;   // loads every file in /api

header('Content-Type: application/json; charset=utf-8');
cors();

set_exception_handler(function (Throwable $e) {
    error_log((string)$e);
    fail(config('debug') ? $e->getMessage() : 'Something went wrong', 500);
});

$path   = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
$path   = '/' . trim(substr($path, strlen((string)config('base_path'))), '/');
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST' && isset($_POST['_method'])) {
    $override = strtoupper((string)$_POST['_method']);
    if (in_array($override, ['PUT', 'PATCH', 'DELETE'], true)) $method = $override;
}

foreach (require __DIR__ . '/routes.php' as [$m, $pattern, $handler]) {
    $regex = '#^' . preg_replace('#\{(\w+)\}#', '(?P<$1>[^/]+)', $pattern) . '$#';
    if ($m === $method && preg_match($regex, $path, $found)) {
        if (is_string($handler) && !function_exists($handler)) {
            $files = array_map('basename', glob(__DIR__ . '/api/*.php') ?: []);
            fail("Setup problem: function {$handler}() was not found. "
               . 'API files found: ' . implode(', ', $files) . '. '
               . 'Running from: ' . __DIR__, 500);
        }
        $handler(array_filter($found, 'is_string', ARRAY_FILTER_USE_KEY));
        exit;
    }
}

fail('Route not found', 404);