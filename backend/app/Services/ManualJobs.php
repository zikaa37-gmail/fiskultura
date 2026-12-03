<?php

namespace App\Services;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Throwable;

class ManualJobs
{
    public const array JOBS = [
        'school-websites' => [
            'command' => 'institutions:find-websites',
            'options' => ['--limit' => 40],
            'label' => 'Sajtovi škola',
            'description' => 'AI traži zvanične sajtove za 40 škola bez mejla (svaku školu samo jednom), pa sa sajta čita mejl.',
            'ai' => true,
        ],
        'school-emails' => [
            'command' => 'institutions:find-emails',
            'options' => ['--limit' => 40],
            'label' => 'Mejlovi sa sajtova škola',
            'description' => 'Za 40 škola koje imaju sajt, a nemaju mejl, čita kontakt mejl sa sajta. Bez AI.',
            'ai' => false,
        ],
        'news-drafts' => [
            'command' => 'news:fill-drafts',
            'options' => ['--limit' => 10],
            'label' => 'Dopuna nacrta vesti',
            'description' => 'AI dopisuje sažetak ili tekst za do 10 nacrta vesti kojima to fali.',
            'ai' => true,
        ],
        'debate-intros' => [
            'command' => 'debates:intros',
            'options' => ['--limit' => 2],
            'label' => 'Uvodni pregledi debata',
            'description' => 'AI uz pretragu interneta piše uvodne preglede za do 2 teme debate koje čekaju (pregled se inače pravi odmah na zahtev; ovo je za one koji su zapeli).',
            'ai' => true,
        ],
        'facilities-report' => [
            'command' => 'facilities:report',
            'options' => [],
            'label' => 'Izveštaj o infrastrukturi',
            'description' => 'AI izveštaj o infrastrukturi za fizičko vaspitanje (osnovne i srednje škole).',
            'ai' => true,
        ],
    ];

    private const int LOCK_SECONDS = 1200;

    public function all(): array
    {
        return array_map(fn (string $key) => $this->present($key), array_keys(self::JOBS));
    }

    public function present(string $key): array
    {
        $job = self::JOBS[$key];

        return [
            'key' => $key,
            'label' => $job['label'],
            'description' => $job['description'],
            'ai' => $job['ai'],
            'running' => Cache::has($this->lockKey($key)),
            'last' => Cache::get($this->lastKey($key)),
        ];
    }

    public function start(string $key): bool
    {
        return Cache::add($this->lockKey($key), now()->toIso8601String(), self::LOCK_SECONDS);
    }

    public function run(string $key, ?string $by = null): void
    {
        $job = self::JOBS[$key];
        $startedAt = now();
        @set_time_limit(self::LOCK_SECONDS);
        try {
            $code = Artisan::call($job['command'], $job['options']);
            $output = trim(Artisan::output());
            $ok = $code === 0;
        } catch (Throwable $error) {
            report($error);
            $output = 'Posao nije uspeo.';
            $ok = false;
        }
        Cache::forever($this->lastKey($key), [
            'started_at' => $startedAt->toIso8601String(),
            'finished_at' => now()->toIso8601String(),
            'ok' => $ok,
            'output' => mb_substr($output, -1000),
            'by' => $by,
        ]);
        Cache::forget($this->lockKey($key));
    }

    private function lockKey(string $key): string
    {
        return "manual-job:running:{$key}";
    }

    private function lastKey(string $key): string
    {
        return "manual-job:last:{$key}";
    }
}
