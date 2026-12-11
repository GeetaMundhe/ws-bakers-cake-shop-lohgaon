<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(403); exit('CLI only'); }
require __DIR__ . '/../core/helpers.php';
require __DIR__ . '/../core/util.php';
require __DIR__ . '/../core/upload.php';

$root = realpath(__DIR__ . '/../..');
$photos = [];
foreach (glob("$root/src/*/cakes/*") ?: [] as $f) {
    if (is_file($f)) $photos[strtolower(basename($f))] = $f;
}

function set_photo(int $pid, string $src): void {
    $st = db()->prepare('SELECT image_path FROM product_images WHERE product_id = ?');
    $st->execute([$pid]);
    foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $old) delete_image($old);
    db()->prepare('DELETE FROM product_images WHERE product_id = ?')->execute([$pid]);

    $dir = config('upload_dir') . '/products';
    if (!is_dir($dir)) mkdir($dir, 0775, true);
    $name = bin2hex(random_bytes(10)) . '.' . strtolower(pathinfo($src, PATHINFO_EXTENSION));
    copy($src, "$dir/$name");
    db()->prepare('INSERT INTO product_images (product_id, image_path, is_primary, sort_order) VALUES (?, ?, 1, 0)')
        ->execute([$pid, "uploads/products/$name"]);
    db()->prepare("UPDATE products SET status = 'active' WHERE id = ?")->execute([$pid]);
}

function product_id(string $name): ?int {
    $st = db()->prepare('SELECT id FROM products WHERE slug = ?');
    $st->execute([slugify($name)]);
    $id = $st->fetchColumn();
    return $id ? (int)$id : null;
}

// existing cake  =>  your photo file
$map = [
    'Signature Rose Cake'           => 'signarture-rose-cake.avif',
    'Chocolate Caramel Cake'        => 'choklet-ceremal-cake.avif',
    'Fresh Mix Fruit Cake'          => 'fresh-mix-fruits.avif',
    'German Fantasy Chocolate Cake' => 'german-fantacy-choklet-cake.avif',
    'Dark Fantasy Chocolate Cake'   => 'dark-fantacy-choklet.avif',
    'Hazelnut Cake'                 => 'hazulnut.avif',
    'Nutty Bliss Cake'              => 'nutty-bliss-cake.avif',
    'Oreo Creamy Crumble Cake'      => 'oreo-creamy-crumble-cake.avif',
    'Sweetheart Gateaux'            => 'sweetheart-gateux.avif',
    'Red Velvet Cake (SP0048)'      => 'red-velvet.avif',
];

// photos with no matching cake: added as new cakes ("Price on request" until you set a price)
$newCakes = [
    ['Choco Truffle Birthday Cake', 'birthday-cakes', 'choco-truffle-birthday-cake.avif'],
    ['Dad Cake',                    'birthday-cakes', 'dad-cake.avif'],
];

echo "== Existing cakes ==\n";
foreach ($map as $name => $file) {
    $id = product_id($name);
    if (!$id)                       { echo "$name: cake not found\n"; continue; }
    if (!isset($photos[$file]))     { echo "$name: photo '$file' not found\n"; continue; }
    set_photo($id, $photos[$file]);
    echo "$name: photo set\n";
}

echo "\n== New cakes ==\n";
foreach ($newCakes as [$name, $cat, $file]) {
    if (!isset($photos[$file])) { echo "$name: photo '$file' not found\n"; continue; }
    $id = product_id($name);
    if (!$id) {
        $c = db()->prepare('SELECT id FROM categories WHERE slug = ?');
        $c->execute([$cat]);
        db()->prepare("INSERT INTO products (category_id, name, slug, product_type, price, base_kg, is_available, status)
                       VALUES (?, ?, ?, 'cake', 0, 0.5, 1, 'active')")
            ->execute([(int)$c->fetchColumn(), $name, slugify($name)]);
        $id = (int)db()->lastInsertId();
    }
    set_photo($id, $photos[$file]);
    echo "$name: added with photo\n";
}
echo "\nDone.\n";