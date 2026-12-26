<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\Transaction;
use App\Services\DailyReportService;
use App\Support\Props;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Beranda terbuka untuk semua pengguna. Bagian yang tidak boleh dilihat dikirim kosong.
     */
    public function __invoke(Request $request, DailyReportService $service): Response
    {
        $can = fn (Permission $permission) => (bool) $request->user()?->hasPermission($permission);
        $canReport = $can(Permission::ViewReports);

        return Inertia::render('dashboard', [
            'dateLabel' => today()->format('d/m/Y'),
            'report' => $canReport ? Props::dailyReport($service->forDate(today())) : null,
            'outstanding' => $canReport ? Props::outstanding($service->outstanding()) : null,
            'needsReviewCount' => $can(Permission::ManageProducts) ? Product::where('status', ProductStatus::NeedsReview)->count() : 0,
            'latestTransactions' => ! $can(Permission::RecordTransactions) ? [] : Transaction::query()->confirmed()
                ->whereBetween('transacted_at', [today()->startOfDay(), today()->endOfDay()])
                ->with('customer')->orderByDesc('transacted_at')->orderByDesc('id')->limit(5)->get()
                ->map(fn (Transaction $transaction) => Props::transactionSummary($transaction))->all(),
        ]);
    }
}
