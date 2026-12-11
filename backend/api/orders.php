<?php
declare(strict_types=1);

const ORDER_STATUSES   = ['new', 'confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled'];
const PAYMENT_STATUSES = ['pending', 'paid', 'refunded'];

function shape_order(array $o): array {
    return [
        'id' => (int)$o['id'], 'order_code' => $o['order_code'], 'customer_id' => (int)$o['customer_id'],
        'customer_name' => $o['customer_name'], 'phone' => $o['phone'], 'email' => $o['email'],
        'delivery_type' => $o['delivery_type'], 'delivery_address' => $o['delivery_address'],
        'delivery_date' => $o['delivery_date'], 'delivery_time' => $o['delivery_time'],
        'special_instructions' => $o['special_instructions'],
        'subtotal' => (float)$o['subtotal'], 'discount_amount' => (float)$o['discount_amount'],
        'delivery_charge' => (float)$o['delivery_charge'], 'total_amount' => (float)$o['total_amount'],
        'payment_method' => $o['payment_method'], 'payment_status' => $o['payment_status'],
        'order_status' => $o['order_status'], 'created_at' => $o['created_at'],
    ];
}

function order_find(int $id): array {
    $st = db()->prepare('SELECT * FROM orders WHERE id = ?');
    $st->execute([$id]);
    return $st->fetch() ?: fail('Order not found', 404);
}

function order_items_for(array $ids): array {
    if (!$ids) return [];
    $marks = implode(',', array_fill(0, count($ids), '?'));
    $st = db()->prepare("SELECT * FROM order_items WHERE order_id IN ($marks) ORDER BY id");
    $st->execute(array_values($ids));
    $map = [];
    foreach ($st->fetchAll() as $r) {
        $map[(int)$r['order_id']][] = [
            'id' => (int)$r['id'], 'product_id' => $r['product_id'] !== null ? (int)$r['product_id'] : null,
            'product_name' => $r['product_name'],
            'weight_kg' => $r['weight_kg'] !== null ? (float)$r['weight_kg'] : null,
            'flavour' => $r['flavour'], 'message_on_cake' => $r['message_on_cake'],
            'quantity' => (int)$r['quantity'], 'unit_price' => (float)$r['unit_price'], 'line_total' => (float)$r['line_total'],
        ];
    }
    return $map;
}

function item_summary(array $items): string {
    return implode(', ', array_map(function ($i) {
        $s = $i['product_name'];
        if ($i['weight_kg'] !== null) $s .= ' ' . rtrim(rtrim(number_format($i['weight_kg'], 2, '.', ''), '0'), '.') . 'kg';
        if ($i['quantity'] > 1) $s .= ' x' . $i['quantity'];
        return $s;
    }, $items));
}

// ---------------------------------------------------------------- customer website

function orders_create(): void {
    $in = json_body();
    if (!empty($in['website'])) fail('Could not place the order', 400);     // spam trap field

    $e = [];
    $name = trim((string)($in['name'] ?? ''));
    if (mb_strlen($name) < 2 || mb_strlen($name) > 100) $e['name'] = 'Enter your name';

    $phone = preg_replace('/\D+/', '', (string)($in['phone'] ?? ''));
    if (strlen($phone) === 12 && str_starts_with($phone, '91')) $phone = substr($phone, 2);
    if (!preg_match('/^[6-9]\d{9}$/', $phone)) $e['phone'] = 'Enter a valid 10-digit mobile number';

    $email = trim((string)($in['email'] ?? ''));
    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) $e['email'] = 'Enter a valid email or leave it empty';

    $date = valid_date($in['delivery_date'] ?? null);
    if ($date === null) $e['delivery_date'] = 'Choose a delivery date';
    elseif ($date < date('Y-m-d')) $e['delivery_date'] = 'Delivery date cannot be in the past';
    elseif ($date > date('Y-m-d', strtotime('+180 days'))) $e['delivery_date'] = 'Please choose a date within the next 6 months';

    $time = trim((string)($in['delivery_time'] ?? ''));
    if (mb_strlen($time) > 30) $e['delivery_time'] = 'Invalid time slot';

    $address = trim((string)($in['address'] ?? ''));
    if (mb_strlen($address) < 8 || mb_strlen($address) > 500) $e['address'] = 'Enter your full delivery address';

    $notes = trim((string)($in['special_instructions'] ?? ''));
    if (mb_strlen($notes) > 500) $e['special_instructions'] = 'Instructions are too long (max 500 characters)';

    if (setting('delivery_available', '1') === '0') {
        fail('We are not taking delivery orders right now. Please message us on WhatsApp.', 422);
    }

    // items: prices always come from the database, never from the browser
    $weights  = array_map('floatval', array_filter(array_map('trim', explode(',', (string)setting('weights', '0.5,1,2'))), 'strlen'));
    $flavours = array_values(array_filter(array_map('trim', explode(',', (string)setting('flavours', ''))), 'strlen'));
    $raw = $in['items'] ?? null;
    $lines = [];

    if (!is_array($raw) || !$raw || count($raw) > 10) {
        $e['items'] = 'Add at least one item to your order';
    } else {
        foreach ($raw as $it) {
            if (!is_array($it)) { $e['items'] = 'Invalid item'; break; }
            $st = db()->prepare("SELECT p.* FROM products p JOIN categories c ON c.id = p.category_id
                                 WHERE p.id = ? AND p.status = 'active' AND c.is_active = 1");
            $st->execute([(int)($it['product_id'] ?? 0)]);
            $p = $st->fetch();
            if (!$p) { $e['items'] = 'One of the items is no longer available'; break; }
            if (!(int)$p['is_available']) { $e['items'] = $p['name'] . ' is currently unavailable'; break; }

            $unit = (float)($p['discount_price'] ?? 0) > 0 ? (float)$p['discount_price'] : (float)$p['price'];
            $msg = trim((string)($it['message'] ?? ''));
            if (mb_strlen($msg) > 60) { $e['items'] = 'The message on the cake is too long'; break; }
            $msg = $msg !== '' ? $msg : null;

            if ($p['product_type'] === 'cake') {
                $w = (float)($it['weight_kg'] ?? 0);
                if (!array_filter($weights, fn($x) => abs($x - $w) < 0.001)) { $e['items'] = 'Choose a valid weight'; break; }
                $fl = trim((string)($it['flavour'] ?? ''));
                if ($flavours && !in_array($fl, $flavours, true)) { $e['items'] = 'Choose a valid flavour'; break; }
                $line = round($unit * ($w / (float)$p['base_kg']), 2);
                $lines[] = [$p, $w, $fl !== '' ? $fl : null, $msg, 1, $line, $line];
            } else {
                $qty = (int)($it['quantity'] ?? 1);
                if ($qty < 1 || $qty > 10) { $e['items'] = 'Quantity must be between 1 and 10'; break; }
                $lines[] = [$p, null, null, $msg, $qty, round($unit, 2), round($unit * $qty, 2)];
            }
        }
    }
    if ($e) fail('Please fix the highlighted fields', 422, $e);

    $subtotal = round(array_sum(array_column($lines, 6)), 2);
    $min = (float)setting('min_order_amount', '0');
    if ($min > 0 && $subtotal > 0 && $subtotal < $min) {
        fail('Minimum order is ₹' . $min, 422, ['items' => 'Minimum order amount is ₹' . $min]);
    }
    $delivery = $subtotal > 0 ? max(0.0, (float)setting('delivery_charge', '0')) : 0.0;
    $total = round($subtotal + $delivery, 2);

    // spam limits (per hour)
    $lim = config('order_limits') ?? ['per_phone' => 5, 'per_ip' => 30];
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    $st = db()->prepare('SELECT COUNT(*) FROM orders WHERE phone = ? AND created_at > (NOW() - INTERVAL 1 HOUR)');
    $st->execute([$phone]);
    if ((int)$st->fetchColumn() >= $lim['per_phone']) fail('Too many orders from this number. Please message us on WhatsApp.', 429);
    $st = db()->prepare('SELECT COUNT(*) FROM orders WHERE ip = ? AND created_at > (NOW() - INTERVAL 1 HOUR)');
    $st->execute([$ip]);
    if ((int)$st->fetchColumn() >= $lim['per_ip']) fail('Too many orders right now. Please message us on WhatsApp.', 429);

    $pdo = db();
    $pdo->beginTransaction();
    try {
        $pdo->prepare('INSERT INTO customers (name, phone, email, address) VALUES (?,?,?,?)
                       ON DUPLICATE KEY UPDATE name = VALUES(name), email = COALESCE(VALUES(email), email), address = VALUES(address)')
            ->execute([$name, $phone, $email !== '' ? $email : null, $address]);
        $st = $pdo->prepare('SELECT id FROM customers WHERE phone = ?');
        $st->execute([$phone]);
        $customerId = (int)$st->fetchColumn();

        $pdo->prepare("INSERT INTO orders (customer_id, customer_name, phone, email, ip, delivery_type, delivery_address, delivery_date, delivery_time,
                          special_instructions, subtotal, discount_amount, delivery_charge, total_amount, payment_method, payment_status, order_status)
                       VALUES (?,?,?,?,?,'delivery',?,?,?,?,?,0,?,?,'cod','pending','new')")
            ->execute([$customerId, $name, $phone, $email !== '' ? $email : null, $ip, $address, $date,
                       $time !== '' ? $time : null, $notes !== '' ? $notes : null, $subtotal, $delivery, $total]);
        $orderId = (int)$pdo->lastInsertId();
        $code = 'WSB' . str_pad((string)$orderId, 6, '0', STR_PAD_LEFT);
        $pdo->prepare('UPDATE orders SET order_code = ? WHERE id = ?')->execute([$code, $orderId]);

        $ins = $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, weight_kg, flavour, message_on_cake, quantity, unit_price, line_total)
                              VALUES (?,?,?,?,?,?,?,?,?)');
        foreach ($lines as [$p, $w, $fl, $msg, $qty, $unitPrice, $lineTotal]) {
            $ins->execute([$orderId, $p['id'], $p['name'], $w, $fl, $msg, $qty, $unitPrice, $lineTotal]);
        }
        $pdo->prepare("INSERT INTO payments (order_id, amount, method, status) VALUES (?, ?, 'cod', 'pending')")->execute([$orderId, $total]);
        $pdo->commit();
    } catch (Throwable $ex) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $ex;
    }

    respond([
        'order_code' => $code, 'subtotal' => $subtotal, 'delivery_charge' => $delivery,
        'total' => $total, 'price_pending' => $subtotal <= 0,
    ], 201);
}

// ---------------------------------------------------------------- admin

function orders_where(bool $skipStatus = false): array {
    $w = ['1 = 1'];
    $p = [];
    if (!$skipStatus && in_array($_GET['status'] ?? '', ORDER_STATUSES, true)) { $w[] = 'o.order_status = ?'; $p[] = $_GET['status']; }
    if (in_array($_GET['payment_status'] ?? '', PAYMENT_STATUSES, true)) { $w[] = 'o.payment_status = ?'; $p[] = $_GET['payment_status']; }
    $col = ($_GET['date_by'] ?? '') === 'delivery' ? 'o.delivery_date' : 'DATE(o.created_at)';
    if ($from = valid_date($_GET['from'] ?? null)) { $w[] = "$col >= ?"; $p[] = $from; }
    if ($to = valid_date($_GET['to'] ?? null))     { $w[] = "$col <= ?"; $p[] = $to; }
    if (($q = trim((string)($_GET['search'] ?? ''))) !== '') {
        $w[] = '(o.order_code LIKE ? OR o.customer_name LIKE ? OR o.phone LIKE ?)';
        array_push($p, "%$q%", "%$q%", "%$q%");
    }
    return [implode(' AND ', $w), $p];
}

function orders_list(): void {
    require_admin();
    $per  = 25;
    $page = max(1, (int)($_GET['page'] ?? 1));
    $off  = ($page - 1) * $per;

    [$w, $p] = orders_where();
    $st = db()->prepare("SELECT COUNT(*) FROM orders o WHERE $w");
    $st->execute($p);
    $total = (int)$st->fetchColumn();

    $st = db()->prepare("SELECT o.* FROM orders o WHERE $w ORDER BY o.id DESC LIMIT $per OFFSET $off");
    $st->execute($p);
    $rows = $st->fetchAll();
    $items = order_items_for(array_map(fn($r) => (int)$r['id'], $rows));
    $data = array_map(fn($r) => shape_order($r) + ['items_summary' => item_summary($items[(int)$r['id']] ?? [])], $rows);

    [$w2, $p2] = orders_where(true);
    $st = db()->prepare("SELECT o.order_status, COUNT(*) AS c FROM orders o WHERE $w2 GROUP BY o.order_status");
    $st->execute($p2);
    $counts = array_fill_keys(ORDER_STATUSES, 0);
    foreach ($st->fetchAll() as $r) $counts[$r['order_status']] = (int)$r['c'];

    respond($data, 200, ['total' => $total, 'page' => $page, 'pages' => max(1, (int)ceil($total / $per)), 'counts' => $counts]);
}

function orders_get(array $a): void {
    require_admin();
    $o = order_find((int)$a['id']);
    $id = (int)$o['id'];
    $st = db()->prepare('SELECT method, status, amount, paid_at FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1');
    $st->execute([$id]);
    respond(shape_order($o) + ['items' => order_items_for([$id])[$id] ?? [], 'payment' => $st->fetch() ?: null]);
}

function orders_patch(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    $o = order_find($id);
    $in = json_body();
    $sets = [];
    $vals = [];

    if (isset($in['order_status'])) {
        if (!in_array($in['order_status'], ORDER_STATUSES, true)) fail('Invalid order status', 422);
        $sets[] = 'order_status = ?'; $vals[] = $in['order_status'];
    }
    if (isset($in['payment_status'])) {
        if (!in_array($in['payment_status'], PAYMENT_STATUSES, true)) fail('Invalid payment status', 422);
        $sets[] = 'payment_status = ?'; $vals[] = $in['payment_status'];
    }
    if (array_key_exists('total_amount', $in)) {
        $t = money_in($in['total_amount']);
        if ($t === null) fail('Enter a valid amount', 422);
        $sets[] = 'total_amount = ?'; $vals[] = $t;
    }
    if (array_key_exists('delivery_time', $in)) {
        $dt = trim((string)$in['delivery_time']);
        if (mb_strlen($dt) > 30) fail('Delivery time is too long', 422);
        $sets[] = 'delivery_time = ?'; $vals[] = $dt !== '' ? $dt : null;
    }
    if (!$sets) fail('Nothing to update', 422);

    $vals[] = $id;
    db()->prepare('UPDATE orders SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);

    if (isset($in['payment_status'])) {
        db()->prepare("UPDATE payments SET status = ?, paid_at = IF(? = 'paid', NOW(), NULL) WHERE order_id = ?")
            ->execute([$in['payment_status'], $in['payment_status'], $id]);
    }
    if (array_key_exists('total_amount', $in)) {
        db()->prepare('UPDATE payments SET amount = ? WHERE order_id = ?')->execute([money_in($in['total_amount']), $id]);
    }
    orders_get(['id' => (string)$id]);
}

function orders_delete(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    $o = order_find($id);
    if ($o['order_status'] !== 'cancelled') fail('Only cancelled orders can be deleted. Cancel it first.', 409);
    db()->prepare('DELETE FROM orders WHERE id = ?')->execute([$id]);   // items and payments are removed too
    respond(['deleted' => true]);
}