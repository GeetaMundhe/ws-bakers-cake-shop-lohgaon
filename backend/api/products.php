<?php
declare(strict_types=1);

const MAX_IMAGES = 8;

function shape_product(array $p, array $images): array {
    return [
        'id' => (int)$p['id'], 'category_id' => (int)$p['category_id'],
        'category_name' => $p['category_name'], 'category_slug' => $p['category_slug'],
        'name' => $p['name'], 'slug' => $p['slug'], 'description' => $p['description'],
        'product_type' => $p['product_type'],
        'price' => (float)$p['price'],
        'discount_price' => $p['discount_price'] !== null ? (float)$p['discount_price'] : null,
        'base_kg' => (float)$p['base_kg'], 'tag' => $p['tag'],
        'is_featured' => (int)$p['is_featured'], 'is_available' => (int)$p['is_available'],
        'status' => $p['status'], 'images' => $images, 'created_at' => $p['created_at'],
    ];
}

function load_images(array $ids): array {
    if (!$ids) return [];
    $marks = implode(',', array_fill(0, count($ids), '?'));
    $st = db()->prepare("SELECT id, product_id, image_path, is_primary FROM product_images
                         WHERE product_id IN ($marks) ORDER BY is_primary DESC, sort_order, id");
    $st->execute(array_values($ids));
    $map = [];
    foreach ($st->fetchAll() as $r) {
        $map[(int)$r['product_id']][] = ['id' => (int)$r['id'], 'url' => '/' . $r['image_path'], 'is_primary' => (int)$r['is_primary']];
    }
    return $map;
}

function products_fetch(string $where, array $params, string $order = 'p.id DESC'): array {
    $st = db()->prepare("SELECT p.*, c.name AS category_name, c.slug AS category_slug
                         FROM products p JOIN categories c ON c.id = p.category_id
                         WHERE $where ORDER BY $order");
    $st->execute($params);
    $rows = $st->fetchAll();
    $imgs = load_images(array_column($rows, 'id'));
    return array_map(fn($r) => shape_product($r, $imgs[(int)$r['id']] ?? []), $rows);
}

// ---------- public (customer website) ----------
function products_public(): void {
    $where = ["p.status = 'active'", 'c.is_active = 1'];
    $params = [];
    if (in_array($_GET['type'] ?? '', ['cake', 'gift', 'other'], true)) {
        $where[] = 'p.product_type = ?';
        $params[] = $_GET['type'];
    }
    if (!empty($_GET['featured'])) $where[] = 'p.is_featured = 1';
    respond(products_fetch(implode(' AND ', $where), $params, 'p.is_featured DESC, p.id DESC'));
}

function products_public_one(array $a): void {
    $rows = products_fetch("p.id = ? AND p.status = 'active' AND c.is_active = 1", [(int)$a['id']]);
    if (!$rows) fail('Product not found', 404);
    respond($rows[0]);
}

// ---------- admin ----------
function products_admin_list(): void {
    require_admin();
    $where = ['1 = 1'];
    $params = [];
    if (($q = trim((string)($_GET['search'] ?? ''))) !== '') { $where[] = 'p.name LIKE ?'; $params[] = "%$q%"; }
    if (!empty($_GET['category_id'])) { $where[] = 'p.category_id = ?'; $params[] = (int)$_GET['category_id']; }
    if (in_array($_GET['type'] ?? '', ['cake', 'gift', 'other'], true)) { $where[] = 'p.product_type = ?'; $params[] = $_GET['type']; }
    if (in_array($_GET['status'] ?? '', ['active', 'inactive'], true)) { $where[] = 'p.status = ?'; $params[] = $_GET['status']; }
    respond(products_fetch(implode(' AND ', $where), $params));
}

function products_admin_one(array $a): void {
    require_admin();
    $rows = products_fetch('p.id = ?', [(int)$a['id']]);
    if (!$rows) fail('Product not found', 404);
    respond($rows[0]);
}

function product_validated(array $in): array {
    $e = [];
    $name = trim((string)($in['name'] ?? ''));
    if ($name === '' || mb_strlen($name) > 150) $e['name'] = 'Name is required (max 150 characters)';

    $cat = (int)($in['category_id'] ?? 0);
    if ($cat <= 0 || !row_exists('categories', $cat)) $e['category_id'] = 'Choose a category';

    $type = (string)($in['product_type'] ?? 'cake');
    if (!in_array($type, ['cake', 'gift', 'other'], true)) $e['product_type'] = 'Invalid type';

    $priceIn = $in['price'] ?? '';
    if (!is_numeric($priceIn) || (float)$priceIn < 0) $e['price'] = 'Enter a valid price (0 means "price on request")';
    $price = is_numeric($priceIn) ? (float)$priceIn : 0.0;

    $disc = ($in['discount_price'] ?? '') === '' ? null : $in['discount_price'];
    if ($disc !== null && (!is_numeric($disc) || (float)$disc < 0 || (float)$disc > $price)) {
        $e['discount_price'] = 'Discount price must be a number and not higher than the price';
    }

    $kg = ($in['base_kg'] ?? '') === '' ? 0.5 : $in['base_kg'];
    if (!is_numeric($kg) || (float)$kg <= 0 || (float)$kg > 20) $e['base_kg'] = 'Enter a valid weight (for example 0.5)';

    $tag = trim((string)($in['tag'] ?? ''));
    if (mb_strlen($tag) > 30) $e['tag'] = 'Tag is too long (max 30 characters)';

    $status = (string)($in['status'] ?? 'active');
    if (!in_array($status, ['active', 'inactive'], true)) $e['status'] = 'Invalid status';

    if ($e) fail('Please fix the highlighted fields', 422, $e);

    return [
        'category_id' => $cat, 'name' => $name, 'description' => trim((string)($in['description'] ?? '')) ?: null,
        'product_type' => $type, 'price' => $price, 'discount_price' => $disc !== null ? (float)$disc : null,
        'base_kg' => (float)$kg, 'tag' => $tag ?: null,
        'is_featured' => bool_in($in['is_featured'] ?? 0),
        'is_available' => array_key_exists('is_available', $in) ? bool_in($in['is_available']) : 1,
        'status' => $status,
    ];
}

function add_product_images(int $pid, array $files): void {
    if (!$files) return;
    $st = db()->prepare('SELECT COUNT(*) FROM product_images WHERE product_id = ?');
    $st->execute([$pid]);
    $count = (int)$st->fetchColumn();
    if ($count + count($files) > MAX_IMAGES) fail('A product can have at most ' . MAX_IMAGES . ' images', 422);

    $ins = db()->prepare('INSERT INTO product_images (product_id, image_path, is_primary, sort_order) VALUES (?,?,?,?)');
    foreach ($files as $i => $f) {
        $ins->execute([$pid, save_image($f, 'products'), ($count === 0 && $i === 0) ? 1 : 0, $count + $i]);
    }
}

function ensure_primary_image(int $pid, int $wanted): void {
    $pdo = db();
    if ($wanted > 0) {
        $st = $pdo->prepare('SELECT 1 FROM product_images WHERE id = ? AND product_id = ?');
        $st->execute([$wanted, $pid]);
        if ($st->fetchColumn()) {
            $pdo->prepare('UPDATE product_images SET is_primary = 0 WHERE product_id = ?')->execute([$pid]);
            $pdo->prepare('UPDATE product_images SET is_primary = 1 WHERE id = ?')->execute([$wanted]);
            return;
        }
    }
    $st = $pdo->prepare('SELECT COUNT(*) FROM product_images WHERE product_id = ? AND is_primary = 1');
    $st->execute([$pid]);
    if ((int)$st->fetchColumn() === 0) {
        $pdo->prepare('UPDATE product_images SET is_primary = 1 WHERE product_id = ? ORDER BY sort_order, id LIMIT 1')->execute([$pid]);
    }
}

function products_create(): void {
    require_admin();
    $d = product_validated(input());
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $pdo->prepare('INSERT INTO products (category_id, name, slug, description, product_type, price, discount_price, base_kg, tag, is_featured, is_available, status)
                       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
            ->execute([$d['category_id'], $d['name'], unique_slug('products', slugify($d['name'])), $d['description'],
                       $d['product_type'], $d['price'], $d['discount_price'], $d['base_kg'], $d['tag'],
                       $d['is_featured'], $d['is_available'], $d['status']]);
        $id = (int)$pdo->lastInsertId();
        add_product_images($id, uploaded_files('images'));
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(products_fetch('p.id = ?', [$id])[0], 201);
}

function products_update(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    if (!row_exists('products', $id)) fail('Product not found', 404);
    $in = input();
    $d = product_validated($in);
    $pdo = db();

    $pdo->prepare('UPDATE products SET category_id=?, name=?, description=?, product_type=?, price=?, discount_price=?, base_kg=?, tag=?, is_featured=?, is_available=?, status=? WHERE id=?')
        ->execute([$d['category_id'], $d['name'], $d['description'], $d['product_type'], $d['price'], $d['discount_price'],
                   $d['base_kg'], $d['tag'], $d['is_featured'], $d['is_available'], $d['status'], $id]);

    foreach (array_filter(array_map('intval', (array)($in['remove_images'] ?? []))) as $imgId) {
        $st = $pdo->prepare('SELECT image_path FROM product_images WHERE id = ? AND product_id = ?');
        $st->execute([$imgId, $id]);
        if ($path = $st->fetchColumn()) {
            $pdo->prepare('DELETE FROM product_images WHERE id = ?')->execute([$imgId]);
            delete_image($path);
        }
    }
    add_product_images($id, uploaded_files('images'));
    ensure_primary_image($id, (int)($in['primary_image_id'] ?? 0));
    respond(products_fetch('p.id = ?', [$id])[0]);
}

// Quick switches from the list page: availability, featured, active/inactive
function products_patch(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    if (!row_exists('products', $id)) fail('Product not found', 404);
    $in = json_body();
    $sets = [];
    $vals = [];
    foreach (['is_featured', 'is_available'] as $k) {
        if (array_key_exists($k, $in)) { $sets[] = "$k = ?"; $vals[] = bool_in($in[$k]); }
    }
    if (isset($in['status'])) {
        if (!in_array($in['status'], ['active', 'inactive'], true)) fail('Invalid status', 422);
        $sets[] = 'status = ?';
        $vals[] = $in['status'];
    }
    if (!$sets) fail('Nothing to update', 422);
    $vals[] = $id;
    db()->prepare('UPDATE products SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
    respond(products_fetch('p.id = ?', [$id])[0]);
}

function products_delete(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    if (!row_exists('products', $id)) fail('Product not found', 404);
    $st = db()->prepare('SELECT image_path FROM product_images WHERE product_id = ?');
    $st->execute([$id]);
    $paths = $st->fetchAll(PDO::FETCH_COLUMN);
    db()->prepare('DELETE FROM products WHERE id = ?')->execute([$id]);   // image rows cascade
    foreach ($paths as $p) delete_image($p);
    respond(['deleted' => true]);
}