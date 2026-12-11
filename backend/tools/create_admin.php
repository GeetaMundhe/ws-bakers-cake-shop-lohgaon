<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(403); exit('CLI only'); }
require __DIR__ . '/../core/helpers.php';

[, $name, $email, $password] = $argv + [null, null, null, null];
if (!$name || !$email || !$password) {
    exit("Usage: php create_admin.php \"Name\" \"email\" \"password\"\n");
}
$email = strtolower(trim($email));
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) exit("Invalid email\n");
if (strlen($password) < 8) exit("Password must be at least 8 characters\n");

try {
    db()->prepare('INSERT INTO admins (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
        ->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT), 'owner']);
    echo "Admin created: $email\n";
} catch (PDOException $e) {
    echo $e->getCode() === '23000' ? "An admin with this email already exists\n" : $e->getMessage() . "\n";
}