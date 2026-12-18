<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="application-name" content="{{ config('shop.name') }}">
    <title inertia>{{ config('shop.name') }}</title>
    @viteReactRefresh
    @vite(['resources/css/tailwind.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
    @inertiaHead
</head>
<body class="bg-muted/40 text-foreground antialiased">
    @inertia
</body>
</html>
