<?php

namespace App\Http\Controllers;

use App\Enums\ProductStatus;
use App\Models\Unit;
use App\Services\ProductCsvService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Impor barang dari CSV: pilih file, periksa pratinjau, lalu simpan.
 * Isi file dikirim balik oleh halaman pratinjau, jadi tidak ada file yang disimpan di server.
 */
class ProductImportController extends Controller
{
    private const MAX_KILOBYTES = 1024;

    public function __construct(private ProductCsvService $csv) {}

    public function create(): Response
    {
        return Inertia::render('products/import', [
            'units' => Unit::names(),
            'statuses' => array_map(fn (ProductStatus $status) => $status->label(), [ProductStatus::Active, ProductStatus::NeedsReview, ProductStatus::Inactive]),
            'maxRows' => ProductCsvService::MAX_ROWS,
        ]);
    }

    public function preview(Request $request): Response
    {
        $request->validate([
            'file' => ['required', 'file', 'extensions:csv,txt', 'max:'.self::MAX_KILOBYTES],
        ], [
            'file.required' => 'Pilih file CSV.',
            'file.uploaded' => 'File gagal diunggah. Ukuran file paling besar 1 MB.',
            'file.extensions' => 'File harus berformat CSV. Dari Excel atau Google Sheets, simpan atau unduh sebagai CSV dulu.',
            'file.max' => 'Ukuran file paling besar 1 MB.',
        ]);

        $csv = ProductCsvService::toUtf8((string) $request->file('file')->get());
        $plan = $this->csv->plan($csv);
        $rows = collect($plan['rows']);

        return Inertia::render('products/import-preview', [
            'csv' => $csv,
            'ignored' => $plan['ignored'],
            'counts' => [
                'create' => $rows->where('type', 'create')->count(),
                'update' => $rows->where('type', 'update')->count(),
                'unchanged' => $rows->where('type', 'unchanged')->count(),
                'error' => $rows->where('type', 'error')->count(),
            ],
            // Baris tanpa perubahan cukup disebut jumlahnya.
            'rows' => $rows->where('type', '!=', 'unchanged')
                ->map(fn (array $row) => collect($row)->only(['line', 'type', 'name', 'unit', 'changes', 'errors'])->all())
                ->values()->all(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate(['csv' => ['required', 'string', 'max:'.(self::MAX_KILOBYTES * 1024)]]);

        try {
            $result = $this->csv->import($data['csv']);
        } catch (ValidationException $e) {
            throw $e->redirectTo(route('products.import.create'));
        }

        $message = "Impor selesai: {$result['created']} barang baru, {$result['updated']} barang diperbarui.";
        if ($result['skipped'] > 0) {
            $message .= " {$result['skipped']} baris dilewati.";
        }

        return redirect()->route('products.index')->with('success', $message);
    }
}
