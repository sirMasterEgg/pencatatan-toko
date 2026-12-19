<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="application-name" content="{{ config('shop.name') }}">
    <meta name="theme-color" content="#f8fafc">
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="apple-touch-icon" href="/icons/icon-192.png">
    <title inertia>{{ config('shop.name') }}</title>
    @viteReactRefresh
    @vite(['resources/css/tailwind.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
    @inertiaHead
</head>
<body class="bg-muted/40 text-foreground antialiased ios:bg-[#f2f2f7]">
    @inertia
</body>
</html>
