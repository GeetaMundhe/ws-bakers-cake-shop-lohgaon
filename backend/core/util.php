<?php
declare(strict_types=1);

function slugify(string $text): string {
    $s = strtolower(trim(preg_replace('/[^A-Za-z0-9]+/', '-', $text), '-'));
    return $s !== '' ? $s : 'item';
}

function unique_slug(string $table, string $base, ?int $ignoreId = null): string {
    $slug = $base;
    $i = 2;
    while (true) {
        $sql = "SELECT id FROM $table WHERE slug = ?" . ($ignoreId ? ' AND id <> ?' : '');
        $st = db()->prepare($sql);
        $st->execute($ignoreId ? [$slug, $ignoreId] : [$slug]);
        if (!$st->fetch()) return $slug;
        $slug = $base . '-' . $i++;
    }
}

function bool_in(mixed $v): int {
    return in_array($v, [1, '1', true, 'true', 'on', 'yes'], true) ? 1 : 0;
}

function row_exists(string $table, int $id): bool {
    $st = db()->prepare("SELECT 1 FROM $table WHERE id = ?");
    $st->execute([$id]);
    return (bool)$st->fetchColumn();
}

// JSON body for JSON requests, form fields for multipart requests
function input(): array {
    $ct = $_SERVER['CONTENT_TYPE'] ?? '';
    return str_contains($ct, 'application/json') ? json_body() : $_POST;
}

function valid_date(mixed $v): ?string {
    if (!is_string($v)) return null;
    $d = DateTime::createFromFormat('Y-m-d', $v);
    return ($d && $d->format('Y-m-d') === $v) ? $v : null;
}

// ?from=&to= from the URL. Defaults to the current month.
function date_range(): array {
    $from = valid_date($_GET['from'] ?? null) ?? date('Y-m-01');
    $to   = valid_date($_GET['to'] ?? null) ?? date('Y-m-t');
    if ($from > $to) fail('"From" date must not be after "To" date', 422);
    return [$from, $to];
}

// Returns a money value rounded to 2 decimals, or null if invalid
function money_in(mixed $v, bool $positive = false): ?float {
    if (!is_numeric($v)) return null;
    $n = round((float)$v, 2);
    if ($n < 0 || ($positive && $n <= 0) || $n > 99999999) return null;
    return $n;
}
// Reads a value from the shop_settings table
function setting(string $key, ?string $default = null): ?string {
    static $cache = null;
    if ($cache === null) {
        $cache = db()->query('SELECT setting_key, setting_value FROM shop_settings')->fetchAll(PDO::FETCH_KEY_PAIR);
    }
    return $cache[$key] ?? $default;
}