<?php
declare(strict_types=1);

function report_profit_loss(): void {
    require_admin();
    [$from, $to] = date_range();
    $pdo = db();
    $range = [$from, $to];

    $one = function (string $sql, array $params = []) use ($pdo): array {
        $st = $pdo->prepare($sql);
        $st->execute($params);
        return $st->fetch() ?: [];
    };
    $all = function (string $sql, array $params = []) use ($pdo): array {
        $st = $pdo->prepare($sql);
        $st->execute($params);
        return $st->fetchAll();
    };

    $online   = $one("SELECT COUNT(*) AS c, COALESCE(SUM(total_amount),0) AS t FROM orders WHERE order_status = 'delivered' AND delivery_date BETWEEN ? AND ?", $range);
    $counter  = $one("SELECT COUNT(*) AS c, COALESCE(SUM(total_amount),0) AS t FROM counter_sales WHERE sale_date BETWEEN ? AND ?", $range);
    $purch    = $one("SELECT COUNT(*) AS c, COALESCE(SUM(total_amount),0) AS t, COALESCE(SUM(paid_amount),0) AS paid FROM purchases WHERE purchase_date BETWEEN ? AND ?", $range);
    $exp      = $one("SELECT COUNT(*) AS c, COALESCE(SUM(amount),0) AS t FROM expenses WHERE expense_date BETWEEN ? AND ?", $range);
    $waste    = $one("SELECT COALESCE(SUM(quantity),0) AS q, COALESCE(SUM(cost_loss),0) AS t FROM wastage WHERE wasted_on BETWEEN ? AND ?", $range);
    $upcoming = $one("SELECT COUNT(*) AS c, COALESCE(SUM(total_amount),0) AS t FROM orders WHERE order_status NOT IN ('delivered','cancelled') AND delivery_date BETWEEN ? AND ?", $range);
    $dues     = $one("SELECT COALESCE(SUM(total_amount - paid_amount),0) AS t FROM purchases");

    $sales  = round((float)$online['t'] + (float)$counter['t'], 2);
    $costs  = round((float)$purch['t'] + (float)$exp['t'], 2);
    $profit = round($sales - $costs, 2);

    // chart data: one point per day (up to 62 days) or per month
    $start  = new DateTime($from);
    $end    = new DateTime($to);
    $byDay  = $start->diff($end)->days + 1 <= 62;
    $fmt    = $byDay ? '%Y-%m-%d' : '%Y-%m';
    $series = [];
    if ($byDay) {
        foreach (new DatePeriod($start, new DateInterval('P1D'), (clone $end)->modify('+1 day')) as $d) {
            $series[$d->format('Y-m-d')] = ['sales' => 0.0, 'costs' => 0.0];
        }
    } else {
        $d = new DateTime($start->format('Y-m-01'));
        while ($d <= $end) { $series[$d->format('Y-m')] = ['sales' => 0.0, 'costs' => 0.0]; $d->modify('+1 month'); }
    }
    $add = function (string $sql, string $slot) use ($all, &$series, $range) {
        foreach ($all($sql, $range) as $r) {
            if (isset($series[$r['k']])) $series[$r['k']][$slot] += (float)$r['t'];
        }
    };
    $add("SELECT DATE_FORMAT(delivery_date,'$fmt') AS k, SUM(total_amount) AS t FROM orders WHERE order_status='delivered' AND delivery_date BETWEEN ? AND ? GROUP BY k", 'sales');
    $add("SELECT DATE_FORMAT(sale_date,'$fmt') AS k, SUM(total_amount) AS t FROM counter_sales WHERE sale_date BETWEEN ? AND ? GROUP BY k", 'sales');
    $add("SELECT DATE_FORMAT(purchase_date,'$fmt') AS k, SUM(total_amount) AS t FROM purchases WHERE purchase_date BETWEEN ? AND ? GROUP BY k", 'costs');
    $add("SELECT DATE_FORMAT(expense_date,'$fmt') AS k, SUM(amount) AS t FROM expenses WHERE expense_date BETWEEN ? AND ? GROUP BY k", 'costs');

    $chart = [];
    foreach ($series as $k => $v) {
        $chart[] = ['label' => $k, 'sales' => round($v['sales'], 2), 'costs' => round($v['costs'], 2), 'profit' => round($v['sales'] - $v['costs'], 2)];
    }

    $cat = fn(array $rows) => array_map(fn($r) => ['category' => $r['category'], 'total' => (float)$r['t']], $rows);

    respond([
        'range' => ['from' => $from, 'to' => $to],
        'sales' => [
            'total' => $sales,
            'online'  => ['count' => (int)$online['c'],  'total' => (float)$online['t']],
            'counter' => ['count' => (int)$counter['c'], 'total' => (float)$counter['t']],
        ],
        'costs' => [
            'total' => $costs,
            'purchases' => ['count' => (int)$purch['c'], 'total' => (float)$purch['t'], 'paid' => (float)$purch['paid']],
            'expenses'  => ['count' => (int)$exp['c'],   'total' => (float)$exp['t']],
        ],
        'profit' => $profit,
        'margin' => $sales > 0 ? round($profit / $sales * 100, 1) : null,
        'wastage' => ['quantity' => (float)$waste['q'], 'cost' => (float)$waste['t']],
        'upcoming_orders' => ['count' => (int)$upcoming['c'], 'total' => (float)$upcoming['t']],
        'supplier_dues_total' => (float)$dues['t'],
        'expenses_by_category'  => $cat($all("SELECT category, SUM(amount) AS t FROM expenses WHERE expense_date BETWEEN ? AND ? GROUP BY category ORDER BY t DESC", $range)),
        'purchases_by_category' => $cat($all("SELECT category, SUM(total_amount) AS t FROM purchases WHERE purchase_date BETWEEN ? AND ? GROUP BY category ORDER BY t DESC", $range)),
        'granularity' => $byDay ? 'day' : 'month',
        'series' => $chart,
    ]);
}