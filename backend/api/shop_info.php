<?php
declare(strict_types=1);

function shop_info_public(): void {
    $rows = db()->query(
        'SELECT setting_key, setting_value FROM shop_settings'
    )->fetchAll(PDO::FETCH_KEY_PAIR);

    $value = static function (string $key, $default = '') use ($rows) {
        return $rows[$key] ?? $default;
    };

    respond([
        'shop_name' => $value('shop_name', 'WS Bakers'),
        'shop_address' => $value('shop_address'),
        'contact_number' => $value('contact_number'),
        'whatsapp_number' => $value('whatsapp_number'),
        'opening_hours' => $value('opening_hours'),
        'delivery_radius_km' => (float)$value('delivery_radius_km', 3),
        'delivery_available' => (bool)(int)$value('delivery_available', 1),
        'pickup_available' => (bool)(int)$value('pickup_available', 1),
        'delivery_charge' => (float)$value('delivery_charge', 0),
        'min_order_amount' => (float)$value('min_order_amount', 0),
        'shop_lat' => (float)$value('shop_lat', 0),
        'shop_lng' => (float)$value('shop_lng', 0),
        'flavours' => array_filter(explode(',', $value('flavours'))),
        'weights' => array_filter(explode(',', $value('weights'))),
    ]);
}
