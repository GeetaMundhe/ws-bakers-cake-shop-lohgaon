<?php
declare(strict_types=1);

function shape_category(array $r): array {
    return [
        'id' => (int)$r['id'], 'name' => $r['name'], 'slug' => $r['slug'],
        'image' => $r['image'] ? '/' . $r['image'] : null,
        'sort_order' => (int)$r['sort_order'], 'is_active' => (int)$r['is_active'],
        'product_count' => (int)($r['product_count'] ?? 0),
    ];
}

function category_find(int $id): ?array {
    $st = db()->prepare('SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count FROM categories c WHERE c.id = ?');
    $st->execute([$id]);
    return $st->fetch() ?: null;
}

function categories_public(): void {
    $rows = db()->query("SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'active') AS product_count
                         FROM categories c WHERE c.is_active = 1 ORDER BY c.sort_order, c.name")->fetchAll();
    respond(array_map('shape_category', $rows));
}

function categories_admin_list(): void {
    require_admin();
    $rows = db()->query('SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
                         FROM categories c ORDER BY c.sort_order, c.name')->fetchAll();
    respond(array_map('shape_category', $rows));
}

function category_validate(array $in): array {
    $name = trim((string)($in['name'] ?? ''));
    if ($name === '' || mb_strlen($name) > 100) {
        fail('Please fix the highlighted fields', 422, ['name' => 'Name is required (max 100 characters)']);
    }
    return [$name, (int)($in['sort_order'] ?? 0)];
}

function categories_create(): void {
    require_admin();
    $in = input();
    [$name, $sort] = category_validate($in);
    $files = uploaded_files('image');
    $image = $files ? save_image($files[0], 'categories') : null;
    $active = array_key_exists('is_active', $in) ? bool_in($in['is_active']) : 1;

    db()->prepare('INSERT INTO categories (name, slug, image, sort_order, is_active) VALUES (?,?,?,?,?)')
        ->execute([$name, unique_slug('categories', slugify($name)), $image, $sort, $active]);
    respond(shape_category(category_find((int)db()->lastInsertId())), 201);
}

function categories_update(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    $cur = category_find($id) ?? fail('Category not found', 404);
    $in = input();
    [$name, $sort] = category_validate($in);

    $image = $cur['image'];
    $files = uploaded_files('image');
    if ($files) {
        $new = save_image($files[0], 'categories');
        delete_image($image);
        $image = $new;
    } elseif (bool_in($in['remove_image'] ?? 0)) {
        delete_image($image);
        $image = null;
    }
    $active = array_key_exists('is_active', $in) ? bool_in($in['is_active']) : (int)$cur['is_active'];

    db()->prepare('UPDATE categories SET name = ?, image = ?, sort_order = ?, is_active = ? WHERE id = ?')
        ->execute([$name, $image, $sort, $active, $id]);
    respond(shape_category(category_find($id)));
}

function categories_patch(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    category_find($id) ?? fail('Category not found', 404);
    $in = json_body();
    if (!array_key_exists('is_active', $in)) fail('Nothing to update', 422);
    db()->prepare('UPDATE categories SET is_active = ? WHERE id = ?')->execute([bool_in($in['is_active']), $id]);
    respond(shape_category(category_find($id)));
}

function categories_delete(array $a): void {
    require_admin();
    $id = (int)$a['id'];
    $cur = category_find($id) ?? fail('Category not found', 404);
    if ((int)$cur['product_count'] > 0) {
        fail("This category has {$cur['product_count']} product(s). Move or delete them first.", 409);
    }
    db()->prepare('DELETE FROM categories WHERE id = ?')->execute([$id]);
    delete_image($cur['image']);
    respond(['deleted' => true]);
}