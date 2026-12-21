<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="application-name" content="{{ config('shop.name') }}">
    <meta name="theme-color" content="#ffffff">
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="apple-touch-icon" href="/icons/icon-192.png">
    <title inertia>{{ config('shop.name') }}</title>
    {{-- Huruf Inter dimuat bersamaan dengan CSS, bukan setelah halaman digambar, agar teks tidak berganti huruf saat aplikasi dibuka. --}}
    @foreach ([400, 500, 600, 700] as $weight)
        <link rel="preload" as="font" type="font/woff2" crossorigin href="{{ Vite::asset("node_modules/@fontsource/inter/files/inter-latin-{$weight}-normal.woff2") }}">
    @endforeach
    @viteReactRefresh
    @vite(['resources/css/tailwind.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
    @inertiaHead
</head>
<body class="antialiased">
    @inertia
</body>
</html>
