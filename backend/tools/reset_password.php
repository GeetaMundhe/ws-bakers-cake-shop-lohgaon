<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(403); exit('CLI only'); }
require __DIR__ . '/../core/helpers.php';

[, $email, $password] = $argv + [null, null, null];
if (!$email || !$password) exit("Usage: php reset_password.php \"email\" \"new-password\"\n");
if (strlen($password) < 8) exit("Password must be at least 8 characters\n");

$st = db()->prepare('UPDATE admins SET password_hash = ? WHERE email = ?');
$st->execute([password_hash($password, PASSWORD_DEFAULT), strtolower(trim($email))]);
echo $st->rowCount() ? "Password updated\n" : "No admin found with that email\n";