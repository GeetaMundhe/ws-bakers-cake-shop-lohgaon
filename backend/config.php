<?php
return [
    'db' => [
        'host'    => '127.0.0.1',
        'name'    => 'ws_bakers',
        'user'    => 'root',
        'pass'    => '',            // XAMPP default is empty. Change it on a real server.
        'charset' => 'utf8mb4',
        
    ],
    'base_path'       => '',
    'allowed_origins' => ['http://localhost:5173', 'http://127.0.0.1:5173'],
    'session'         => ['name' => 'wsb_admin', 'lifetime' => 28800],
    'upload_dir'      => __DIR__ . '/uploads',
    'debug'           => true,
    'dev_auto_login' => true,   // local testing only. Must be false on the live server
    'order_limits'    => ['per_phone' => 5, 'per_ip' => 30],   // orders per hour. Raise while testing
];