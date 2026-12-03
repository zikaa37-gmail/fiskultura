<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\ManualJobs;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminJobController extends Controller
{
    public function __construct(private readonly ManualJobs $jobs) {}

    public function index(): JsonResponse
    {
        return response()->json(['data' => $this->jobs->all()]);
    }

    public function run(Request $request, string $job): JsonResponse
    {
        abort_unless(isset(ManualJobs::JOBS[$job]), 404);
        if (! $this->jobs->start($job)) {
            return response()->json(['message' => 'Ovaj posao već radi. Sačekajte da završi.'], 409);
        }
        $by = $request->user()?->name;
        dispatch(fn () => app(ManualJobs::class)->run($job, $by))->afterResponse();

        return response()->json($this->jobs->present($job), 202);
    }
}
