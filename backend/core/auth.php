<?php
declare(strict_types=1);

function start_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $s = config('session');
    ini_set('session.use_strict_mode', '1');
    ini_set('session.gc_maxlifetime', (string)$s['lifetime']);
    session_name($s['name']);
    session_set_cookie_params([
        'lifetime' => $s['lifetime'],
        'path'     => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure'   => !empty($_SERVER['HTTPS']),
    ]);
    session_start();
}

// Every state-changing request must carry this header (blocks CSRF).
function csrf_guard(): void {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (!in_array($method, ['GET', 'HEAD'], true)
        && ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'wsb-admin') {
        fail('Invalid request', 403);
    }
}

// function current_admin(): ?array {
//     start_session();
//     if (empty($_SESSION['admin_id'])) return null;
//     $st = db()->prepare('SELECT id, name, email, role FROM admins WHERE id = ? AND is_active = 1');
//     $st->execute([$_SESSION['admin_id']]);
//     return $st->fetch() ?: null;
// }
function is_local_request(): bool {
    $ip   = $_SERVER['REMOTE_ADDR'] ?? '';
    $host = strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0]);
    return in_array($ip, ['127.0.0.1', '::1'], true)
        && in_array($host, ['localhost', '127.0.0.1'], true);
}

function current_admin(): ?array {
    start_session();

    if (!empty($_SESSION['admin_id'])) {
        $st = db()->prepare('SELECT id, name, email, role FROM admins WHERE id = ? AND is_active = 1');
        $st->execute([$_SESSION['admin_id']]);
        if ($row = $st->fetch()) return $row;
    }

    // Local testing shortcut: log in as the first admin
    if (config('dev_auto_login') && is_local_request()) {
        $row = db()->query('SELECT id, name, email, role FROM admins WHERE is_active = 1 ORDER BY id LIMIT 1')->fetch();
        if ($row) return $row;
    }

    return null;
}

function require_admin(): array {
    csrf_guard();
    $admin = current_admin();
    if (!$admin) fail('Please log in to continue', 401);
    return $admin;
}