<?php
declare(strict_types=1);

const PURCHASE_CATEGORIES = ['Ingredients', 'Packaging', 'Gift items', 'Equipment', 'Other'];

function purchase_shape(array $r): array {
    $total = (float)$r['total_amount'];
    $paid  = (float)$r['paid_amount'];
    return [
        'id' => (int)$r['id'], 'purchase_date' => $r['purchase_date'], 'item_name' => $r['item_name'],
        'category' => $r['category'], 'supplier_name' => $r['supplier_name'], 'bill_no' => $r['bill_no'],
        'quantity' => (float)$r['quantity'], 'unit' => $r['unit'],
        'total_amount' => $total, 'paid_amount' => $paid, 'due' => round($total - $paid, 2), 'note' => $r['note'],
    ];
}

function purchase_find(int $id): array {
    $st = db()->prepare('SELECT * FROM purchases WHERE id = ?');
    $st->execute([$id]);
    return $st->fetch() ?: fail('Purchase not found', 404);
}

function purchases_list(): void {
    require_admin();
    [$from, $to] = date_range();
    $where = ['purchase_date BETWEEN ? AND ?'];
    $p = [$from, $to];
    if (($c = trim((string)($_GET['category'] ?? ''))) !== '') { $where[] = 'category = ?'; $p[] = $c; }
    if (!empty($_GET['due_only'])) $where[] = 'total_amount > paid_amount';
    if (($q = trim((string)($_GET['search'] ?? ''))) !== '') {
        $where[] = '(item_name LIKE ? OR supplier_name LIKE ? OR bill_no LIKE ?)';
        array_push($p, "%$q%", "%$q%", "%$q%");
    }
    $w = implode(' AND ', $where);

    $st = db()->prepare("SELECT * FROM purchases WHERE $w ORDER BY purchase_date DESC, id DESC");
    $st->execute($p);
    $rows = array_map('purchase_shape', $st->fetchAll());

    $st = db()->prepare("SELECT category, SUM(total_amount) AS total FROM purchases WHERE $w GROUP BY category ORDER BY total DESC");
    $st->execute($p);
    $by = array_map(fn($r) => ['category' => $r['category'], 'total' => (float)$r['total']], $st->fetchAll());

    $total = round(array_sum(array_column($rows, 'total_amount')), 2);
    $paid  = round(array_sum(array_column($rows, 'paid_amount')), 2);
    respond($rows, 200, [
        'total' => $total, 'paid' => $paid, 'due' => round($total - $paid, 2),
        'by_category' => $by, 'categories' => PURCHASE_CATEGORIES, 'from' => $from, 'to' => $to,
    ]);
}

function purchases_suppliers(): void {
    require_admin();
    $names = db()->query("SELECT DISTINCT supplier_name FROM purchases WHERE supplier_name IS NOT NULL AND supplier_name <> '' ORDER BY supplier_name")
        ->fetchAll(PDO::FETCH_COLUMN);
    respond($names);
}

function purchase_input(): array {
    $in = input();
    $e = [];
    $date = valid_date($in['purchase_date'] ?? null);
    if ($date === null) $e['purchase_date'] = 'Choose a valid date';
    $item = trim((string)($in['item_name'] ?? ''));
    if ($item === '' || mb_strlen($item) > 150) $e['item_name'] = 'Item name is required (max 150 characters)';
    $cat = trim((string)($in['category'] ?? ''));
    if ($cat === '' || mb_strlen($cat) > 60) $e['category'] = 'Choose a category';
    $supplier = trim((string)($in['supplier_name'] ?? ''));
    if (mb_strlen($supplier) > 120) $e['supplier_name'] = 'Supplier name is too long';
    $bill = trim((string)($in['bill_no'] ?? ''));
    if (mb_strlen($bill) > 40) $e['bill_no'] = 'Bill number is too long';
    $qty = money_in($in['quantity'] ?? null, true);
    if ($qty === null) $e['quantity'] = 'Enter a quantity greater than 0';
    $unit = trim((string)($in['unit'] ?? ''));
    if ($unit === '' || mb_strlen($unit) > 20) $e['unit'] = 'Enter a unit (kg, pcs...)';
    $total = money_in($in['total_amount'] ?? null, true);
    if ($total === null) $e['total_amount'] = 'Enter the total amount (greater than 0)';
    $paidIn = $in['paid_amount'] ?? 0;
    $paid = money_in($paidIn === '' ? 0 : $paidIn);
    if ($paid === null) $e['paid_amount'] = 'Enter a valid paid amount (0 if nothing paid yet)';
    elseif ($total !== null && $paid > $total) $e['paid_amount'] = 'Paid amount cannot be more than the total';
    $note = trim((string)($in['note'] ?? ''));
    if (mb_strlen($note) > 255) $e['note'] = 'Note is too long (max 255 characters)';
    if ($e) fail('Please fix the highlighted fields', 422, $e);

    return [$date, $item, $cat, $supplier !== '' ? $supplier : null, $bill !== '' ? $bill : null,
            $qty, $unit, $total, $paid, $note !== '' ? $note : null];
}

function purchases_create(): void {
    $admin = require_admin();
    $d = purchase_input();
    db()->prepare('INSERT INTO purchases (purchase_date, item_name, category, supplier_name, bill_no, quantity, unit, total_amount, paid_amount, note, admin_id)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?)')
        ->execute([...$d, $admin['id']]);
    respond(purchase_shape(purchase_find((int)db()->lastInsertId())), 201);
}

function purchases_update(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    purchase_find($id);
    $d = purchase_input();
    db()->prepare('UPDATE purchases SET purchase_date=?, item_name=?, category=?, supplier_name=?, bill_no=?, quantity=?, unit=?, total_amount=?, paid_amount=?, note=? WHERE id=?')
        ->execute([...$d, $id]);
    respond(purchase_shape(purchase_find($id)));
}

// PATCH = mark the bill as fully paid
function purchases_mark_paid(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    purchase_find($id);
    db()->prepare('UPDATE purchases SET paid_amount = total_amount WHERE id = ?')->execute([$id]);
    respond(purchase_shape(purchase_find($id)));
}

function purchases_delete(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    purchase_find($id);
    db()->prepare('DELETE FROM purchases WHERE id = ?')->execute([$id]);
    respond(['deleted' => true]);
}