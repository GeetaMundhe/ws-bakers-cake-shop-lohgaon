<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(403); exit('CLI only'); }
require __DIR__ . '/../core/helpers.php';
require __DIR__ . '/../core/util.php';

$root = realpath(__DIR__ . '/../..');

function find_photos(string $root, string $folder): array {
    $out = [];
    foreach (glob("$root/src/*/$folder/*") ?: [] as $f) {
        $ext = strtolower(pathinfo($f, PATHINFO_EXTENSION));
        if (is_file($f) && in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'], true)) {
            $out[strtolower(basename($f))] = $f;
        }
    }
    return $out;
}

function category_id(string $slug): int {
    static $cache = [];
    if (!isset($cache[$slug])) {
        $st = db()->prepare('SELECT id FROM categories WHERE slug = ?');
        $st->execute([$slug]);
        $id = $st->fetchColumn();
        if (!$id) exit("Category '$slug' not found. Did you import ws_bakers.sql?\n");
        $cache[$slug] = (int)$id;
    }
    return $cache[$slug];
}

function attach_photo(int $pid, string $file): bool {
    $st = db()->prepare('SELECT COUNT(*) FROM product_images WHERE product_id = ?');
    $st->execute([$pid]);
    if ((int)$st->fetchColumn() > 0) return false;          // already has a photo

    $dir = config('upload_dir') . '/products';
    if (!is_dir($dir)) mkdir($dir, 0775, true);
    $name = bin2hex(random_bytes(10)) . '.' . strtolower(pathinfo($file, PATHINFO_EXTENSION));
    if (!copy($file, "$dir/$name")) return false;

    db()->prepare('INSERT INTO product_images (product_id, image_path, is_primary, sort_order) VALUES (?, ?, 1, 0)')
        ->execute([$pid, "uploads/products/$name"]);
    return true;
}

function import_product(array $p, array $photos, array &$used): string {
    $slug = slugify($p['name']);
    $st = db()->prepare('SELECT id FROM products WHERE slug = ?');
    $st->execute([$slug]);
    $id = (int)$st->fetchColumn();
    $state = 'already there';

    if (!$id) {
        db()->prepare('INSERT INTO products (category_id, name, slug, product_type, price, discount_price, base_kg, tag, is_available, status)
                       VALUES (?, ?, ?, ?, ?, ?, 0.5, ?, 1, ?)')
            ->execute([category_id($p['cat']), $p['name'], $slug, $p['type'], $p['price'], $p['discount'], $p['tag'], $p['status']]);
        $id = (int)db()->lastInsertId();
        $state = 'added';
    }

    $key = strtolower((string)$p['img']);
    if ($key !== '' && isset($photos[$key])) {
        $used[$key] = true;
        if (attach_photo($id, $photos[$key])) $state .= ' + photo';
    }
    return $state;
}

$cakePhotos = find_photos($root, 'cakes');
$giftPhotos = find_photos($root, 'gifts');
$used = [];

// name, category, regular price, discounted price, tag, status, photo file name
$cakes = [
    ['Signature Rose Cake',           'designer-cakes',    1599, 1499, 'New',         'active',   null],
    ['Oreo Cookies Chocolate Cake',   'chocolate-cakes',   599,  499,  null,          'active',   'Fresh-Fruit-Cakes.webp'],
    ['Coconut Walnut Cake',           'birthday-cakes',    599,  499,  null,          'active',   'pexels-christina-polupanova-138429930-10281284.jpg'],
    ['Chocolate Caramel Cake',        'chocolate-cakes',   599,  499,  null,          'active',   'pexels-itay-weissman-3616837-5691261.jpg'],
    ['Fresh Mix Fruit Cake',          'birthday-cakes',    599,  499,  null,          'active',   'pexels-patricio-ledeill-2922591-19036040.jpg'],
    ['German Fantasy Chocolate Cake', 'chocolate-cakes',   599,  499,  null,          'active',   'pineapple.webp'],
    ['Oreo Creamy Crumble Cake',      'chocolate-cakes',   599,  499,  null,          'active',   null],
    ['Nutty Bliss Cake',              'birthday-cakes',    599,  499,  null,          'active',   null],
    ['Dark Fantasy Chocolate Cake',   'chocolate-cakes',   599,  499,  null,          'active',   null],
    ['Hazelnut Cake',                 'birthday-cakes',    499,  340,  'Best Seller', 'active',   null],
    // these 6 were hidden in your old file. Imported as INACTIVE until you add photos
    ['Sweetheart Gateaux',            'anniversary-cakes', 499,  399,  null,          'inactive', null],
    ['Chocolate Praline Cake',        'chocolate-cakes',   499,  399,  null,          'inactive', null],
    ['Red Velvet Cake (SP0048)',      'anniversary-cakes', 499,  399,  null,          'inactive', null],
    ['Gianduja Chocolate Cake',       'chocolate-cakes',   499,  399,  null,          'inactive', null],
    ['Red Velvet Cake (SP0032)',      'anniversary-cakes', 499,  399,  null,          'inactive', null],
    ['Mix Fruit Cake',                'birthday-cakes',    499,  399,  'Best Seller', 'inactive', null],
];

echo "== Cakes ==\n";
foreach ($cakes as [$name, $cat, $price, $disc, $tag, $status, $img]) {
    $state = import_product(
        ['name' => $name, 'cat' => $cat, 'type' => 'cake', 'price' => $price, 'discount' => $disc,
         'tag' => $tag, 'status' => $status, 'img' => $img],
        $cakePhotos, $used
    );
    printf("%-34s %s\n", $name, $state);
}

echo "\n== Gifts (one gift per photo in src/*/gifts) ==\n";
$giftNames = ['choklet-bloks.avif' => 'Chocolate Blocks'];   // add nicer names here if you like
foreach ($giftPhotos as $key => $path) {
    $name = $giftNames[$key] ?? ucwords(trim(preg_replace('/[-_\s]+/', ' ', pathinfo($key, PATHINFO_FILENAME))));
    $state = import_product(
        ['name' => $name, 'cat' => 'gifts-bouquets', 'type' => 'gift', 'price' => 0, 'discount' => null,
         'tag' => null, 'status' => 'active', 'img' => $key],
        $giftPhotos, $used
    );
    printf("%-34s %s\n", $name, $state);
}
if (!$giftPhotos) echo "No gift photos found.\n";

$unused = array_keys(array_diff_key($cakePhotos, $used));
if ($unused) {
    echo "\nCake photos not attached to any cake (add them from Admin > Products > Edit):\n";
    foreach ($unused as $f) echo "  - $f\n";
}
echo "\nDone.\n";