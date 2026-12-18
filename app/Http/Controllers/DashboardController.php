<?php

namespace App\Http\Controllers;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Services\DailyReportService;
use App\Support\Props;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(DailyReportService $service): Response
    {
        return Inertia::render('dashboard', [
            'report' => Props::dailyReport($service->forDate(today())),
            'outstanding' => Props::outstanding($service->outstanding()),
            'needsReviewCount' => Product::where('status', ProductStatus::NeedsReview)->count(),
        ]);
    }
}
