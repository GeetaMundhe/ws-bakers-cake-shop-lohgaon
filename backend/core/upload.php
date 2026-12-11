<?php
declare(strict_types=1);

const IMAGE_TYPES = [
    'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp',
    'image/gif'  => 'gif', 'image/avif' => 'avif',
];

// Validates a single uploaded file and stores it. Returns a path like "uploads/products/abc.jpg"
function save_image(array $file, string $folder): string {
    $err = $file['error'] ?? UPLOAD_ERR_NO_FILE;
    if ($err !== UPLOAD_ERR_OK) {
        fail(in_array($err, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)
            ? 'An image is too large' : 'Image upload failed', 422);
    }
    if ($file['size'] > 5 * 1024 * 1024) fail('Each image must be 5 MB or smaller', 422);

    $mime = detect_image_mime($file['tmp_name']);   // real type, not the file name
    if ($mime === null || !isset(IMAGE_TYPES[$mime])) fail('Only JPG, PNG, WEBP, GIF or AVIF images are allowed', 422);

    $dir = config('upload_dir') . '/' . $folder;
    if (!is_dir($dir) && !mkdir($dir, 0775, true)) fail('Cannot create the upload folder', 500);

    $name = bin2hex(random_bytes(10)) . '.' . IMAGE_TYPES[$mime];
    if (!move_uploaded_file($file['tmp_name'], "$dir/$name")) fail('Could not save the image', 500);
    return "uploads/$folder/$name";
}

function delete_image(?string $path): void {
    if (!$path || !str_starts_with($path, 'uploads/')) return;
    $full = realpath(__DIR__ . '/../' . $path);
    $root = realpath(config('upload_dir'));
    if ($full && $root && str_starts_with($full, $root) && is_file($full)) unlink($full);
}

// Turns $_FILES['images'] (one or many) into a plain list of single files
function uploaded_files(string $field): array {
    if (empty($_FILES[$field])) return [];
    $f = $_FILES[$field];
    if (!is_array($f['name'])) return $f['error'] === UPLOAD_ERR_NO_FILE ? [] : [$f];
    $out = [];
    foreach ($f['name'] as $i => $_) {
        if ($f['error'][$i] === UPLOAD_ERR_NO_FILE) continue;
        $out[] = ['name' => $f['name'][$i], 'tmp_name' => $f['tmp_name'][$i],
                  'size' => $f['size'][$i], 'error' => $f['error'][$i]];
    }
    return $out;
}

// Detects the real image type from the file's first bytes (needs no PHP extension)
function detect_image_mime(string $path): ?string {
    $h = file_get_contents($path, false, null, 0, 64);
    if ($h === false || strlen($h) < 12) return null;
    if (str_starts_with($h, "\xFF\xD8\xFF")) return 'image/jpeg';
    if (str_starts_with($h, "\x89PNG\r\n\x1A\n")) return 'image/png';
    if (str_starts_with($h, 'GIF87a') || str_starts_with($h, 'GIF89a')) return 'image/gif';
    if (substr($h, 0, 4) === 'RIFF' && substr($h, 8, 4) === 'WEBP') return 'image/webp';
    if (substr($h, 4, 4) === 'ftyp' && (str_contains($h, 'avif') || str_contains($h, 'avis'))) return 'image/avif';
    return null;
}