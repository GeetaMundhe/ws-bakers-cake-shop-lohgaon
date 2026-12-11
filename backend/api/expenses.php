<?php
declare(strict_types=1);

const EXPENSE_CATEGORIES = ['Rent', 'Salary', 'Electricity', 'Gas', 'Water', 'Transport', 'Marketing', 'Repairs', 'Licences & Fees', 'Other'];

function expense_shape(array $r): array {
    return [
        'id' => (int)$r['id'], 'title' => $r['title'], 'category' => $r['category'],
        'amount' => (float)$r['amount'], 'expense_date' => $r['expense_date'], 'note' => $r['note'],
    ];
}

function expense_find(int $id): array {
    $st = db()->prepare('SELECT * FROM expenses WHERE id = ?');
    $st->execute([$id]);
    return $st->fetch() ?: fail('Expense not found', 404);
}

function expenses_list(): void {
    require_admin();
    [$from, $to] = date_range();
    $where = ['expense_date BETWEEN ? AND ?'];
    $p = [$from, $to];
    if (($c = trim((string)($_GET['category'] ?? ''))) !== '') { $where[] = 'category = ?'; $p[] = $c; }
    if (($q = trim((string)($_GET['search'] ?? ''))) !== '') { $where[] = '(title LIKE ? OR note LIKE ?)'; array_push($p, "%$q%", "%$q%"); }
    $w = implode(' AND ', $where);

    $st = db()->prepare("SELECT * FROM expenses WHERE $w ORDER BY expense_date DESC, id DESC");
    $st->execute($p);
    $rows = array_map('expense_shape', $st->fetchAll());

    $st = db()->prepare("SELECT category, SUM(amount) AS total FROM expenses WHERE $w GROUP BY category ORDER BY total DESC");
    $st->execute($p);
    $by = array_map(fn($r) => ['category' => $r['category'], 'total' => (float)$r['total']], $st->fetchAll());

    respond($rows, 200, [
        'total' => round(array_sum(array_column($rows, 'amount')), 2),
        'by_category' => $by, 'categories' => EXPENSE_CATEGORIES, 'from' => $from, 'to' => $to,
    ]);
}

function expense_input(): array {
    $in = input();
    $e = [];
    $title = trim((string)($in['title'] ?? ''));
    if ($title === '' || mb_strlen($title) > 150) $e['title'] = 'Title is required (max 150 characters)';
    $category = trim((string)($in['category'] ?? ''));
    if ($category === '' || mb_strlen($category) > 60) $e['category'] = 'Choose a category';
    $amount = money_in($in['amount'] ?? null, true);
    if ($amount === null) $e['amount'] = 'Enter an amount greater than 0';
    $date = valid_date($in['expense_date'] ?? null);
    if ($date === null) $e['expense_date'] = 'Choose a valid date';
    $note = trim((string)($in['note'] ?? ''));
    if (mb_strlen($note) > 255) $e['note'] = 'Note is too long (max 255 characters)';
    if ($e) fail('Please fix the highlighted fields', 422, $e);
    return [$title, $category, $amount, $date, $note !== '' ? $note : null];
}

function expenses_create(): void {
    $admin = require_admin();
    [$t, $c, $a, $d, $n] = expense_input();
    db()->prepare('INSERT INTO expenses (title, category, amount, expense_date, note, admin_id) VALUES (?,?,?,?,?,?)')
        ->execute([$t, $c, $a, $d, $n, $admin['id']]);
    respond(expense_shape(expense_find((int)db()->lastInsertId())), 201);
}

function expenses_update(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    expense_find($id);
    [$t, $c, $amt, $d, $n] = expense_input();
    db()->prepare('UPDATE expenses SET title=?, category=?, amount=?, expense_date=?, note=? WHERE id=?')
        ->execute([$t, $c, $amt, $d, $n, $id]);
    respond(expense_shape(expense_find($id)));
}

function expenses_delete(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    expense_find($id);
    db()->prepare('DELETE FROM expenses WHERE id = ?')->execute([$id]);
    respond(['deleted' => true]);
}