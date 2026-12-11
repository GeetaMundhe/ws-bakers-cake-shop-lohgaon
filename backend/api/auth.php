<?php
declare(strict_types=1);

function auth_login(): void {
    csrf_guard();
    $b = json_body();
    $email = strtolower(trim((string)($b['email'] ?? '')));
    $pass  = (string)($b['password'] ?? '');

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $pass === '') {
        fail('Enter a valid email and password', 422);
    }

    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    $st = db()->prepare('SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND created_at > (NOW() - INTERVAL 15 MINUTE)');
    $st->execute([$ip]);
    if ((int)$st->fetchColumn() >= 5) {
        fail('Too many failed attempts. Try again in 15 minutes.', 429);
    }

    $st = db()->prepare('SELECT * FROM admins WHERE email = ? AND is_active = 1');
    $st->execute([$email]);
    $admin = $st->fetch();

    if (!$admin || !password_verify($pass, $admin['password_hash'])) {
        db()->prepare('INSERT INTO login_attempts (ip, email) VALUES (?, ?)')->execute([$ip, $email]);
        fail('Invalid email or password', 401);
    }

    db()->prepare('DELETE FROM login_attempts WHERE ip = ?')->execute([$ip]);
    start_session();
    session_regenerate_id(true);
    $_SESSION['admin_id'] = (int)$admin['id'];
    db()->prepare('UPDATE admins SET last_login_at = NOW() WHERE id = ?')->execute([$admin['id']]);

    respond(['id' => (int)$admin['id'], 'name' => $admin['name'], 'email' => $admin['email'], 'role' => $admin['role']]);
}

function auth_logout(): void {
    csrf_guard();
    start_session();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', time() - 3600, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
    }
    session_destroy();
    respond(['logged_out' => true]);
}

function auth_me(): void {
    respond(require_admin());
}