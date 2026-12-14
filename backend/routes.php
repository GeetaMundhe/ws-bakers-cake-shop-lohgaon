<?php
return [
    ['GET', '/api/health', function () {
        db()->query('SELECT 1');
        respond(['status' => 'ok', 'database' => 'connected', 'time' => date('c')]);
    }],

    // auth
    ['POST', '/api/auth/login',  'auth_login'],
    ['POST', '/api/auth/logout', 'auth_logout'],
    ['GET',  '/api/auth/me',     'auth_me'],

    // customer website (public)
    ['GET', '/api/categories',    'categories_public'],
    ['GET', '/api/products',      'products_public'],
    ['GET', '/api/products/{id}', 'products_public_one'],
    ['GET', '/api/shop-info', 'shop_info_public'],

    // admin: categories
    ['GET',    '/api/admin/categories',      'categories_admin_list'],
    ['POST',   '/api/admin/categories',      'categories_create'],
    ['PUT',    '/api/admin/categories/{id}', 'categories_update'],
    ['PATCH',  '/api/admin/categories/{id}', 'categories_patch'],
    ['DELETE', '/api/admin/categories/{id}', 'categories_delete'],

    // admin: products
    ['GET',    '/api/admin/products',      'products_admin_list'],
    ['GET',    '/api/admin/products/{id}', 'products_admin_one'],
    ['POST',   '/api/admin/products',      'products_create'],
    ['PUT',    '/api/admin/products/{id}', 'products_update'],
    ['PATCH',  '/api/admin/products/{id}', 'products_patch'],
    ['DELETE', '/api/admin/products/{id}', 'products_delete'],
        // admin: shop records
    ['GET',    '/api/admin/expenses',      'expenses_list'],
    ['POST',   '/api/admin/expenses',      'expenses_create'],
    ['PUT',    '/api/admin/expenses/{id}', 'expenses_update'],
    ['DELETE', '/api/admin/expenses/{id}', 'expenses_delete'],

    ['GET',    '/api/admin/purchases/suppliers', 'purchases_suppliers'],
    ['GET',    '/api/admin/purchases',           'purchases_list'],
    ['POST',   '/api/admin/purchases',           'purchases_create'],
    ['PUT',    '/api/admin/purchases/{id}',      'purchases_update'],
    ['PATCH',  '/api/admin/purchases/{id}',      'purchases_mark_paid'],
    ['DELETE', '/api/admin/purchases/{id}',      'purchases_delete'],

    ['GET',    '/api/admin/counter-sales',      'counter_sales_list'],
    ['POST',   '/api/admin/counter-sales',      'counter_sales_create'],
    ['PUT',    '/api/admin/counter-sales/{id}', 'counter_sales_update'],
    ['DELETE', '/api/admin/counter-sales/{id}', 'counter_sales_delete'],

    ['GET',    '/api/admin/reports/profit-loss', 'report_profit_loss'],

        // orders
    ['POST',   '/api/orders',            'orders_create'],
    ['GET',    '/api/admin/orders',      'orders_list'],
    ['GET',    '/api/admin/orders/{id}', 'orders_get'],
    ['PATCH',  '/api/admin/orders/{id}', 'orders_patch'],
    ['DELETE', '/api/admin/orders/{id}', 'orders_delete'],

        // deeper profit & loss
    ['GET', '/api/admin/reports/extra',                'report_extra'],
    ['GET', '/api/admin/reports/products',             'report_products'],
    ['GET', '/api/admin/reports/costs',                'report_costs'],
    ['GET', '/api/admin/reports/product-costs',        'product_costs_list'],
    ['PUT', '/api/admin/reports/product-costs/{id}',   'product_costs_save'],
];