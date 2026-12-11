<?php
declare(strict_types=1);

const PAYMENT_MODES = ['cash', 'upi', 'card', 'other'];

function sale_shape(array $r): array {
    return [
        'id' => (int)$r['id'], 'sale_date' => $r['sale_date'],
        'product_id' => $r['product_id'] !== null ? (int)$r['product_id'] : null,
        'item_name' => $r['item_name'], 'quantity' => (int)$r['quantity'],
        'unit_price' => (float)$r['unit_price'], 'total_amount' => (float)$r['total_amount'],
        'payment_mode' => $r['payment_mode'], 'customer_name' => $r['customer_name'], 'note' => $r['note'],
    ];
}

function sale_find(int $id): array {
    $st = db()->prepare('SELECT * FROM counter_sales WHERE id = ?');
    $st->execute([$id]);
    return $st->fetch() ?: fail('Sale not found', 404);
}

function counter_sales_list(): void {
    require_admin();
    [$from, $to] = date_range();
    $where = ['sale_date BETWEEN ? AND ?'];
    $p = [$from, $to];
    if (in_array($_GET['payment_mode'] ?? '', PAYMENT_MODES, true)) { $where[] = 'payment_mode = ?'; $p[] = $_GET['payment_mode']; }
    if (($q = trim((string)($_GET['search'] ?? ''))) !== '') { $where[] = '(item_name LIKE ? OR customer_name LIKE ?)'; array_push($p, "%$q%", "%$q%"); }
    $w = implode(' AND ', $where);

    $st = db()->prepare("SELECT * FROM counter_sales WHERE $w ORDER BY sale_date DESC, id DESC");
    $st->execute($p);
    $rows = array_map('sale_shape', $st->fetchAll());

    $st = db()->prepare("SELECT payment_mode, COUNT(*) AS c, SUM(total_amount) AS total FROM counter_sales WHERE $w GROUP BY payment_mode ORDER BY total DESC");
    $st->execute($p);
    $by = array_map(fn($r) => ['mode' => $r['payment_mode'], 'count' => (int)$r['c'], 'total' => (float)$r['total']], $st->fetchAll());

    respond($rows, 200, [
        'total' => round(array_sum(array_column($rows, 'total_amount')), 2),
        'count' => count($rows), 'by_mode' => $by, 'from' => $from, 'to' => $to,
    ]);
}

function sale_input(): array {
    $in = input();
    $e = [];
    $date = valid_date($in['sale_date'] ?? null);
    if ($date === null) $e['sale_date'] = 'Choose a valid date';

    $pid = ($in['product_id'] ?? '') === '' ? null : (int)$in['product_id'];
    if ($pid !== null && !row_exists('products', $pid)) { $e['product_id'] = 'Product not found'; $pid = null; }

    $name = trim((string)($in['item_name'] ?? ''));
    if ($name === '' && $pid !== null) {
        $st = db()->prepare('SELECT name FROM products WHERE id = ?');
        $st->execute([$pid]);
        $name = (string)$st->fetchColumn();
    }
    if ($name === '' || mb_strlen($name) > 150) $e['item_name'] = 'Choose a product or type the item name';

    $qty = (int)($in['quantity'] ?? 0);
    if ($qty < 1 || $qty > 1000) $e['quantity'] = 'Quantity must be between 1 and 1000';
    $price = money_in($in['unit_price'] ?? null, true);
    if ($price === null) $e['unit_price'] = 'Enter the price per item (greater than 0)';
    $mode = (string)($in['payment_mode'] ?? 'cash');
    if (!in_array($mode, PAYMENT_MODES, true)) $e['payment_mode'] = 'Invalid payment mode';
    $cust = trim((string)($in['customer_name'] ?? ''));
    if (mb_strlen($cust) > 100) $e['customer_name'] = 'Name is too long';
    $note = trim((string)($in['note'] ?? ''));
    if (mb_strlen($note) > 255) $e['note'] = 'Note is too long (max 255 characters)';
    if ($e) fail('Please fix the highlighted fields', 422, $e);

    return [$date, $pid, $name, $qty, $price, round($qty * $price, 2), $mode, $cust !== '' ? $cust : null, $note !== '' ? $note : null];
}

function counter_sales_create(): void {
    $admin = require_admin();
    $d = sale_input();
    db()->prepare('INSERT INTO counter_sales (sale_date, product_id, item_name, quantity, unit_price, total_amount, payment_mode, customer_name, note, admin_id)
                   VALUES (?,?,?,?,?,?,?,?,?,?)')
        ->execute([...$d, $admin['id']]);
    respond(sale_shape(sale_find((int)db()->lastInsertId())), 201);
}

function counter_sales_update(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    sale_find($id);
    $d = sale_input();
    db()->prepare('UPDATE counter_sales SET sale_date=?, product_id=?, item_name=?, quantity=?, unit_price=?, total_amount=?, payment_mode=?, customer_name=?, note=? WHERE id=?')
        ->execute([...$d, $id]);
    respond(sale_shape(sale_find($id)));
}

function counter_sales_delete(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    sale_find($id);
    db()->prepare('DELETE FROM counter_sales WHERE id = ?')->execute([$id]);
    respond(['deleted' => true]);
}