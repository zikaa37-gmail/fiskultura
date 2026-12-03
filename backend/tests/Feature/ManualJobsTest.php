<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\ManualJobs;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\AuthenticatesWithJwt;
use Tests\TestCase;

class ManualJobsTest extends TestCase
{
    use AuthenticatesWithJwt;
    use RefreshDatabase;

    public function test_only_admin_lists_and_runs_jobs_once_at_a_time(): void
    {
        $editor = User::factory()->create(['role' => User::EDITOR]);
        $admin = User::factory()->create(['role' => User::ADMIN, 'name' => 'Admin']);

        $this->withJwt($editor)->getJson('/api/admin/jobs')->assertForbidden();
        $this->withJwt($admin)->getJson('/api/admin/jobs')->assertOk()->assertJsonCount(count(ManualJobs::JOBS), 'data');
        $this->withJwt($admin)->postJson('/api/admin/jobs/nepostoji/run')->assertNotFound();

        app(ManualJobs::class)->start('school-emails');
        $this->withJwt($admin)->postJson('/api/admin/jobs/school-emails/run')->assertStatus(409);

        app(ManualJobs::class)->run('school-emails', 'Admin');
        $job = app(ManualJobs::class)->present('school-emails');
        $this->assertFalse($job['running']);
        $this->assertTrue($job['last']['ok']);
        $this->assertSame('Admin', $job['last']['by']);

        $this->withJwt($admin)->postJson('/api/admin/jobs/school-emails/run')->assertStatus(202);
    }

    public function test_manual_ai_jobs_are_not_scheduled(): void
    {
        $scheduled = collect(app(Schedule::class)->events())->map(fn ($event) => (string) $event->command)->implode("\n");

        foreach (ManualJobs::JOBS as $job) {
            $this->assertStringNotContainsString($job['command'], $scheduled);
        }
        $this->assertStringContainsString('suggestions:draft', $scheduled);
    }
}
