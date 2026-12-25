<?php

use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\BulkPriceController;
use App\Http\Controllers\BulkPriceLogController;
use App\Http\Controllers\BulkTransactionController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\CustomerPriceController;
use App\Http\Controllers\DailyReportController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\HandlingCostController;
use App\Http\Controllers\ProductCompletionController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ProductImportController;
use App\Http\Controllers\ProductPriceController;
use App\Http\Controllers\SettingsController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\UnitController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function () {
    Route::get('/login', [LoginController::class, 'create'])->name('login');
    Route::post('/login', [LoginController::class, 'store'])
        ->middleware('throttle:5,1')
        ->name('login.store');
});

Route::middleware('auth')->group(function () {
    Route::post('/logout', [LoginController::class, 'destroy'])->name('logout');

    Route::get('/', DashboardController::class)->name('dashboard');
    Route::get('/reports/daily', DailyReportController::class)->name('reports.daily');

    Route::get('/transactions', [TransactionController::class, 'index'])->name('transactions.index');
    Route::get('/transactions/create', [TransactionController::class, 'create'])->name('transactions.create');
    Route::post('/transactions', [TransactionController::class, 'store'])->name('transactions.store');
    Route::get('/transactions/bulk', [BulkTransactionController::class, 'create'])->name('transactions.bulk');
    Route::post('/transactions/bulk', [BulkTransactionController::class, 'store'])->name('transactions.bulk.store');
    Route::put('/transactions/bulk/draft', [BulkTransactionController::class, 'storeDraft'])->name('transactions.bulk.draft.store');
    Route::delete('/transactions/bulk/draft', [BulkTransactionController::class, 'destroyDraft'])->name('transactions.bulk.draft.destroy');
    Route::get('/transactions/{transaction}', [TransactionController::class, 'show'])->name('transactions.show');
    Route::put('/transactions/{transaction}', [TransactionController::class, 'update'])->name('transactions.update');
    Route::get('/transactions/{transaction}/edit', [TransactionController::class, 'edit'])->name('transactions.edit');
    Route::delete('/transactions/{transaction}', [TransactionController::class, 'destroy'])->name('transactions.destroy');
    Route::post('/transactions/{transaction}/cancel', [TransactionController::class, 'cancel'])->name('transactions.cancel');
    Route::post('/transactions/{transaction}/archive', [TransactionController::class, 'archive'])->name('transactions.archive');
    Route::post('/transactions/{transaction}/unarchive', [TransactionController::class, 'unarchive'])->name('transactions.unarchive');
    Route::post('/transactions/{transaction}/payment-status', [TransactionController::class, 'updatePaymentStatus'])->name('transactions.payment-status');

    Route::resource('customers', CustomerController::class);
    Route::post('/customers/{customer}/prices', [CustomerPriceController::class, 'store'])->name('customers.prices.store');
    Route::post('/customers/{customer}/prices/{product}/stop', [CustomerPriceController::class, 'stop'])->name('customers.prices.stop');

    Route::get('/products/bulk-price', [BulkPriceController::class, 'create'])->name('products.bulk-price.create');
    Route::post('/products/bulk-price/preview', [BulkPriceController::class, 'preview'])->name('products.bulk-price.preview');
    Route::post('/products/bulk-price', [BulkPriceController::class, 'store'])->name('products.bulk-price.store');
    Route::get('/products/bulk-price/logs', [BulkPriceLogController::class, 'index'])->name('products.bulk-price.logs.index');
    Route::get('/products/bulk-price/logs/{bulkPriceChange}', [BulkPriceLogController::class, 'show'])->name('products.bulk-price.logs.show');
    Route::post('/products/bulk-price/logs/{bulkPriceChange}/cancel', [BulkPriceLogController::class, 'cancel'])->name('products.bulk-price.logs.cancel');
    Route::post('/products/bulk-price/logs/{bulkPriceChange}/items/{bulkPriceChangeItem}/cancel', [BulkPriceLogController::class, 'cancelItem'])->name('products.bulk-price.logs.items.cancel');

    // Ongkos kirim + bongkar pindah ke halaman Pengaturan. Alamat lama dialihkan.
    Route::redirect('/products/handling-costs', '/settings');

    Route::get('/products/export', [ProductController::class, 'export'])->name('products.export');
    Route::get('/products/import', [ProductImportController::class, 'create'])->name('products.import.create');
    Route::post('/products/import/preview', [ProductImportController::class, 'preview'])->name('products.import.preview');
    // Pratinjau yang dimuat ulang: isi filenya sudah hilang, jadi kembali ke pilih file.
    Route::get('/products/import/preview', fn () => redirect()->route('products.import.create'));
    Route::post('/products/import', [ProductImportController::class, 'store'])->name('products.import.store');

    // Halaman sementara: lengkapi data barang satu per satu.
    Route::get('/products/complete', [ProductCompletionController::class, 'show'])->name('products.complete.show');
    Route::get('/products/complete/drafts', [ProductCompletionController::class, 'drafts'])->name('products.complete.drafts');
    Route::post('/products/complete/{product}/skip', [ProductCompletionController::class, 'skip'])->name('products.complete.skip');
    Route::put('/products/complete/{product}/draft', [ProductCompletionController::class, 'draft'])->name('products.complete.draft');
    Route::put('/products/complete/{product}', [ProductCompletionController::class, 'update'])->name('products.complete.update');

    Route::post('/products/bulk-action', [ProductController::class, 'bulkAction'])->name('products.bulk-action');
    Route::resource('products', ProductController::class)->except(['destroy']);
    Route::post('/products/{product}/prices', [ProductPriceController::class, 'store'])->name('products.prices.store');
    Route::post('/products/{product}/mark-reviewed', [ProductController::class, 'markReviewed'])->name('products.mark-reviewed');

    Route::get('/settings', SettingsController::class)->name('settings');
    Route::put('/settings/handling-costs', [HandlingCostController::class, 'update'])->name('settings.handling-costs.update');
    Route::post('/settings/units', [UnitController::class, 'store'])->name('settings.units.store');
    Route::put('/settings/units/{unit}', [UnitController::class, 'update'])->name('settings.units.update');
    Route::delete('/settings/units/{unit}', [UnitController::class, 'destroy'])->name('settings.units.destroy');
});
