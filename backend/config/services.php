<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'mailgun' => [
        'domain' => env('MAILGUN_DOMAIN'),
        'secret' => env('MAILGUN_SECRET'),
        'endpoint' => env('MAILGUN_ENDPOINT', 'api.mailgun.net'),
        'scheme' => 'https',
    ],

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'stripe' => [
        'webhook_secret' => env('STRIPE_WEBHOOK_SECRET', 'whsec_local_test_secret_change_me'),
    ],

    'seat_lock' => [
        'driver' => env('SEAT_LOCK_DRIVER', 'redis'),
        'ttl_seconds' => (int) env('SEAT_LOCK_TTL_SECONDS', 600),
        'max_seats' => (int) env('SEAT_LOCK_MAX_SEATS', 6),
        'booking_fee_cents' => (int) env('BOOKING_FEE_CENTS', 2500),
    ],

];
