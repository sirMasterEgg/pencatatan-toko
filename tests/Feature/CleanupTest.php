<?php

namespace Tests\Feature;

use Tests\TestCase;

// Tugas 59: Livewire, Bootstrap, Blade lama, dan middleware masa campuran sudah dicopot.
class CleanupTest extends TestCase
{
    public function test_livewire_and_bootstrap_packages_are_removed(): void
    {
        $composer = json_decode(file_get_contents(base_path('composer.json')), true);
        $npm = json_decode(file_get_contents(base_path('package.json')), true);

        $this->assertArrayNotHasKey('livewire/livewire', $composer['require']);
        $this->assertArrayNotHasKey('bootstrap', $npm['dependencies']);
        $this->assertArrayNotHasKey('@popperjs/core', $npm['dependencies']);
        $this->assertFileDoesNotExist(config_path('livewire.php'));
    }

    public function test_old_layout_styles_and_middleware_are_removed(): void
    {
        $this->assertFileDoesNotExist(resource_path('views/layouts/app.blade.php'));
        $this->assertFileDoesNotExist(resource_path('css/app.css'));
        $this->assertFileDoesNotExist(app_path('Http/Middleware/FullReloadForBladePages.php'));
        $this->assertFileDoesNotExist(resource_path('js/pages/full-reload.tsx'));
        $this->assertStringNotContainsString('FullReloadForBladePages', file_get_contents(base_path('bootstrap/app.php')));
        $this->assertStringNotContainsString('useBootstrapFive', file_get_contents(app_path('Providers/AppServiceProvider.php')));
    }

    public function test_react_files_do_not_use_bootstrap_classes(): void
    {
        $files = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator(resource_path('js')));

        foreach ($files as $file) {
            if ($file->isFile() && str_ends_with($file->getFilename(), '.tsx')) {
                $this->assertDoesNotMatchRegularExpression('/className="[^"]*\b(btn-primary|form-control|list-group|d-flex|col-\d)\b/', file_get_contents($file->getPathname()), $file->getPathname());
            }
        }
    }
}
