<?php

namespace App\Http\Controllers;

use App\Services\DailyReportService;
use App\Support\Props;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DailyReportController extends Controller
{
    public function __invoke(Request $request, DailyReportService $service): Response
    {
        $validated = $request->validate(['date' => ['nullable', 'date_format:Y-m-d']]);

        $date = empty($validated['date']) ? today() : Carbon::createFromFormat('Y-m-d', $validated['date'])->startOfDay();

        return Inertia::render('reports/daily', [
            'report' => Props::dailyReport($service->forDate($date)),
            'outstanding' => Props::outstanding($service->outstanding()),
            'previousDate' => $date->copy()->subDay()->format('Y-m-d'),
            'nextDate' => $date->copy()->addDay()->format('Y-m-d'),
            'isToday' => $date->isSameDay(today()),
        ]);
    }
}
