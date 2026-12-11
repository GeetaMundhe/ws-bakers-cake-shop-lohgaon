<?php
declare(strict_types=1);

function pl_rows(string $sql, array $p = []): array {
    $st = db()->prepare($sql);
    $st->execute($p);
    return $st->fetchAll();
}
function pl_row(string $sql, array $p = []): array {
    return pl_rows($sql, $p)[0] ?? [];
}
function pl_cast(array $rows, array $floats = [], array $ints = []): array {
    return array_map(function ($r) use ($floats, $ints) {
        foreach ($floats as $k) if (isset($r[$k])) $r[$k] = round((float)$r[$k], 2);
        foreach ($ints as $k) if (isset($r[$k])) $r[$k] = (int)$r[$k];
        return $r;
    }, $rows);
}

// Sales, costs and profit for one date range (same rules as the main report)
function pl_totals(string $from, string $to): array {
    $r = [$from, $to];
    $online    = (float)(pl_row("SELECT COALESCE(SUM(total_amount),0) AS t FROM orders WHERE order_status='delivered' AND delivery_date BETWEEN ? AND ?", $r)['t'] ?? 0);
    $counter   = (float)(pl_row("SELECT COALESCE(SUM(total_amount),0) AS t FROM counter_sales WHERE sale_date BETWEEN ? AND ?", $r)['t'] ?? 0);
    $purchases = (float)(pl_row("SELECT COALESCE(SUM(total_amount),0) AS t FROM purchases WHERE purchase_date BETWEEN ? AND ?", $r)['t'] ?? 0);
    $expenses  = (float)(pl_row("SELECT COALESCE(SUM(amount),0) AS t FROM expenses WHERE expense_date BETWEEN ? AND ?", $r)['t'] ?? 0);
    $sales = round($online + $counter, 2);
    $costs = round($purchases + $expenses, 2);
    return ['sales' => $sales, 'costs' => $costs, 'profit' => round($sales - $costs, 2)];
}

// GET /api/admin/reports/extra
function report_extra(): void {
    require_admin();
    [$from, $to] = date_range();
    $r = [$from, $to];

    $days     = (new DateTime($from))->diff(new DateTime($to))->days + 1;
    $prevTo   = (new DateTime($from))->modify('-1 day')->format('Y-m-d');
    $prevFrom = (new DateTime($prevTo))->modify('-' . ($days - 1) . ' days')->format('Y-m-d');
    $previous = pl_totals($prevFrom, $prevTo) + ['from' => $prevFrom, 'to' => $prevTo];

    $deliv  = pl_row("SELECT COUNT(*) AS c, COALESCE(SUM(total_amount),0) AS t FROM orders WHERE order_status='delivered' AND delivery_date BETWEEN ? AND ?", $r);
    $placed = pl_row("SELECT COUNT(*) AS c FROM orders WHERE DATE(created_at) BETWEEN ? AND ?", $r);
    $canc   = pl_row("SELECT COUNT(*) AS c, COALESCE(SUM(total_amount),0) AS t FROM orders WHERE order_status='cancelled' AND DATE(created_at) BETWEEN ? AND ?", $r);
    $newC   = pl_row("SELECT COUNT(*) AS c FROM customers WHERE DATE(created_at) BETWEEN ? AND ?", $r);
    $rep    = pl_row("SELECT COUNT(*) AS c FROM (SELECT phone FROM orders WHERE order_status <> 'cancelled' AND DATE(created_at) BETWEEN ? AND ? GROUP BY phone HAVING COUNT(*) >= 2) x", $r);
    $unpaid = pl_row("SELECT COUNT(*) AS c, COALESCE(SUM(total_amount),0) AS t FROM orders WHERE order_status='delivered' AND payment_status='pending' AND delivery_date BETWEEN ? AND ?", $r);
    $unpaidAll = pl_row("SELECT COUNT(*) AS c, COALESCE(SUM(total_amount),0) AS t FROM orders WHERE order_status='delivered' AND payment_status='pending'");
    $dues   = pl_row("SELECT COALESCE(SUM(total_amount - paid_amount),0) AS t FROM purchases");

    $byMode = pl_cast(pl_rows("SELECT payment_mode AS mode, COUNT(*) AS c, SUM(total_amount) AS t FROM counter_sales WHERE sale_date BETWEEN ? AND ? GROUP BY payment_mode ORDER BY t DESC", $r), ['t'], ['c']);
    $byPay  = pl_cast(pl_rows("SELECT payment_status AS status, COUNT(*) AS c, SUM(total_amount) AS t FROM orders WHERE order_status='delivered' AND delivery_date BETWEEN ? AND ? GROUP BY payment_status", $r), ['t'], ['c']);

    // sales by weekday (0 = Monday) and the best single day
    $wd = [];
    for ($i = 0; $i < 7; $i++) $wd[$i] = ['sales' => 0.0, 'count' => 0];
    foreach (pl_rows("SELECT WEEKDAY(delivery_date) AS d, COUNT(*) AS c, SUM(total_amount) AS t FROM orders WHERE order_status='delivered' AND delivery_date BETWEEN ? AND ? GROUP BY d", $r) as $x) {
        $wd[(int)$x['d']]['sales'] += (float)$x['t'];
        $wd[(int)$x['d']]['count'] += (int)$x['c'];
    }
    foreach (pl_rows("SELECT WEEKDAY(sale_date) AS d, COUNT(*) AS c, SUM(total_amount) AS t FROM counter_sales WHERE sale_date BETWEEN ? AND ? GROUP BY d", $r) as $x) {
        $wd[(int)$x['d']]['sales'] += (float)$x['t'];
        $wd[(int)$x['d']]['count'] += (int)$x['c'];
    }
    $names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    $weekday = [];
    foreach ($wd as $k => $v) $weekday[] = ['day' => $names[$k], 'sales' => round($v['sales'], 2), 'count' => $v['count']];

    $daily = [];
    foreach (pl_rows("SELECT delivery_date AS d, SUM(total_amount) AS t FROM orders WHERE order_status='delivered' AND delivery_date BETWEEN ? AND ? GROUP BY d", $r) as $x) $daily[$x['d']] = ($daily[$x['d']] ?? 0) + (float)$x['t'];
    foreach (pl_rows("SELECT sale_date AS d, SUM(total_amount) AS t FROM counter_sales WHERE sale_date BETWEEN ? AND ? GROUP BY d", $r) as $x) $daily[$x['d']] = ($daily[$x['d']] ?? 0) + (float)$x['t'];
    arsort($daily);
    $best = $daily ? ['date' => (string)array_key_first($daily), 'total' => round((float)reset($daily), 2)] : null;

    respond([
        'range' => ['from' => $from, 'to' => $to, 'days' => $days],
        'previous' => $previous,
        'orders' => [
            'placed' => (int)$placed['c'],
            'delivered_count' => (int)$deliv['c'], 'delivered_total' => round((float)$deliv['t'], 2),
            'cancelled_count' => (int)$canc['c'],  'cancelled_total' => round((float)$canc['t'], 2),
        ],
        'customers' => ['new' => (int)$newC['c'], 'repeat' => (int)$rep['c']],
        'unpaid' => ['count' => (int)$unpaid['c'], 'total' => round((float)$unpaid['t'], 2),
                     'all_time_count' => (int)$unpaidAll['c'], 'all_time_total' => round((float)$unpaidAll['t'], 2)],
        'supplier_dues_total' => round((float)$dues['t'], 2),
        'counter_by_mode' => $byMode, 'online_by_payment' => $byPay,
        'weekday' => $weekday, 'best_day' => $best,
    ]);
}

// GET /api/admin/reports/products?from=&to=&type=
function report_products(): void {
    require_admin();
    [$from, $to] = date_range();
    $type = in_array($_GET['type'] ?? '', ['cake', 'gift', 'other'], true) ? $_GET['type'] : '';
    $r = [$from, $to];

    $online = pl_rows("SELECT oi.product_id, oi.product_name AS name, SUM(oi.quantity) AS units, SUM(oi.line_total) AS revenue,
            SUM(IF(pc.cost_price IS NULL, 0, oi.quantity * IF(oi.weight_kg IS NULL, pc.cost_price, pc.cost_price * (oi.weight_kg / COALESCE(p.base_kg, 0.5))))) AS cost,
            SUM(IF(pc.cost_price IS NULL, oi.line_total, 0)) AS no_cost_rev
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        LEFT JOIN products p ON p.id = oi.product_id
        LEFT JOIN product_costs pc ON pc.product_id = oi.product_id
        WHERE o.order_status = 'delivered' AND o.delivery_date BETWEEN ? AND ?
        GROUP BY oi.product_id, oi.product_name", $r);

    $counter = pl_rows("SELECT cs.product_id, cs.item_name AS name, SUM(cs.quantity) AS units, SUM(cs.total_amount) AS revenue,
            SUM(IF(pc.cost_price IS NULL, 0, cs.quantity * pc.cost_price)) AS cost,
            SUM(IF(pc.cost_price IS NULL, cs.total_amount, 0)) AS no_cost_rev
        FROM counter_sales cs
        LEFT JOIN product_costs pc ON pc.product_id = cs.product_id
        WHERE cs.sale_date BETWEEN ? AND ?
        GROUP BY cs.product_id, cs.item_name", $r);

    $types = [];
    foreach (pl_rows('SELECT id, product_type FROM products') as $p) $types[(int)$p['id']] = $p['product_type'];

    $map = [];
    foreach (array_merge($online, $counter) as $x) {
        $pid = $x['product_id'] !== null ? (int)$x['product_id'] : null;
        $key = $pid !== null ? "p$pid" : 'n:' . strtolower((string)$x['name']);
        if (!isset($map[$key])) {
            $map[$key] = ['product_id' => $pid, 'name' => $x['name'], 'type' => $pid !== null ? ($types[$pid] ?? 'other') : 'other',
                          'units' => 0, 'revenue' => 0.0, 'cost' => 0.0, 'no_cost_rev' => 0.0];
        }
        $map[$key]['units']       += (int)$x['units'];
        $map[$key]['revenue']     += (float)$x['revenue'];
        $map[$key]['cost']        += (float)$x['cost'];
        $map[$key]['no_cost_rev'] += (float)$x['no_cost_rev'];
    }

    $rows = [];
    $tot = ['revenue' => 0.0, 'costed_revenue' => 0.0, 'cost' => 0.0, 'no_cost_revenue' => 0.0, 'missing_count' => 0];
    foreach ($map as $m) {
        if ($type !== '' && $m['type'] !== $type) continue;
        $costed = $m['revenue'] - $m['no_cost_rev'];
        $profit = $costed > 0 ? round($costed - $m['cost'], 2) : null;
        $rows[] = [
            'product_id' => $m['product_id'], 'name' => $m['name'], 'type' => $m['type'], 'units' => $m['units'],
            'revenue' => round($m['revenue'], 2), 'est_cost' => round($m['cost'], 2), 'profit' => $profit,
            'margin' => $profit !== null ? round($profit / $costed * 100, 1) : null,
            'cost_missing' => $m['no_cost_rev'] > 0, 'no_cost_revenue' => round($m['no_cost_rev'], 2),
        ];
        $tot['revenue'] += $m['revenue'];
        $tot['costed_revenue'] += $costed;
        $tot['cost'] += $m['cost'];
        $tot['no_cost_revenue'] += $m['no_cost_rev'];
        if ($m['no_cost_rev'] > 0) $tot['missing_count']++;
    }
    usort($rows, fn($a, $b) => (($b['profit'] ?? -INF) <=> ($a['profit'] ?? -INF)) ?: ($b['revenue'] <=> $a['revenue']));

    $estProfit = round($tot['costed_revenue'] - $tot['cost'], 2);
    respond($rows, 200, [
        'revenue' => round($tot['revenue'], 2), 'costed_revenue' => round($tot['costed_revenue'], 2),
        'est_cost' => round($tot['cost'], 2), 'est_profit' => $estProfit,
        'margin' => $tot['costed_revenue'] > 0 ? round($estProfit / $tot['costed_revenue'] * 100, 1) : null,
        'no_cost_revenue' => round($tot['no_cost_revenue'], 2), 'missing_count' => $tot['missing_count'],
        'from' => $from, 'to' => $to,
    ]);
}

// GET /api/admin/reports/costs?from=&to=
function report_costs(): void {
    require_admin();
    [$from, $to] = date_range();
    $r = [$from, $to];
    $supplier = "COALESCE(NULLIF(supplier_name, ''), 'No supplier')";

    respond([
        'expenses_by_category' => pl_cast(pl_rows("SELECT category, COUNT(*) AS c, SUM(amount) AS t FROM expenses WHERE expense_date BETWEEN ? AND ? GROUP BY category ORDER BY t DESC", $r), ['t'], ['c']),
        'top_expenses' => pl_cast(pl_rows("SELECT title, category, amount, expense_date FROM expenses WHERE expense_date BETWEEN ? AND ? ORDER BY amount DESC LIMIT 8", $r), ['amount']),
        'purchases_by_category' => pl_cast(pl_rows("SELECT category, COUNT(*) AS c, SUM(total_amount) AS t FROM purchases WHERE purchase_date BETWEEN ? AND ? GROUP BY category ORDER BY t DESC", $r), ['t'], ['c']),
        'top_items' => pl_cast(pl_rows("SELECT item_name, unit, SUM(quantity) AS q, SUM(total_amount) AS t FROM purchases WHERE purchase_date BETWEEN ? AND ? GROUP BY item_name, unit ORDER BY t DESC LIMIT 8", $r), ['q', 't']),
        'suppliers' => pl_cast(pl_rows("SELECT $supplier AS name, COUNT(*) AS c, SUM(total_amount) AS t, SUM(paid_amount) AS paid FROM purchases WHERE purchase_date BETWEEN ? AND ? GROUP BY name ORDER BY t DESC", $r), ['t', 'paid'], ['c']),
        'dues_all_time' => pl_cast(pl_rows("SELECT $supplier AS name, SUM(total_amount - paid_amount) AS due FROM purchases GROUP BY name HAVING due > 0 ORDER BY due DESC"), ['due']),
        'from' => $from, 'to' => $to,
    ]);
}

// GET /api/admin/reports/product-costs   (list for the cost editor)
function product_costs_list(): void {
    require_admin();
    $rows = pl_rows("SELECT p.id, p.name, p.product_type, p.base_kg, p.price, p.discount_price, p.status, pc.cost_price
                     FROM products p LEFT JOIN product_costs pc ON pc.product_id = p.id ORDER BY p.name");
    respond(array_map(fn($x) => [
        'id' => (int)$x['id'], 'name' => $x['name'], 'type' => $x['product_type'], 'status' => $x['status'],
        'base_kg' => (float)$x['base_kg'],
        'sell_price' => ($x['discount_price'] !== null && (float)$x['discount_price'] > 0) ? (float)$x['discount_price'] : (float)$x['price'],
        'cost_price' => $x['cost_price'] !== null ? (float)$x['cost_price'] : null,
    ], $rows));
}

// PUT /api/admin/reports/product-costs/{id}   { cost_price }  (empty = remove)
function product_costs_save(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    if (!row_exists('products', $id)) fail('Product not found', 404);
    $raw = json_body()['cost_price'] ?? null;

    if ($raw === null || $raw === '') {
        db()->prepare('DELETE FROM product_costs WHERE product_id = ?')->execute([$id]);
        respond(['id' => $id, 'cost_price' => null]);
    }
    $c = money_in($raw);
    if ($c === null) fail('Enter a valid cost (0 or more)', 422, ['cost_price' => 'Enter a valid cost']);
    db()->prepare('INSERT INTO product_costs (product_id, cost_price) VALUES (?, ?) ON DUPLICATE KEY UPDATE cost_price = VALUES(cost_price)')
        ->execute([$id, $c]);
    respond(['id' => $id, 'cost_price' => $c]);
}