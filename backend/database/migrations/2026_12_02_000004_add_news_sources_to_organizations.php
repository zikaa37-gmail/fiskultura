<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('organizations', function (Blueprint $table) {
            $table->boolean('news_sources')->default(true)->after('member_source');
        });

        $ids = DB::table('organizations')->whereIn('slug', ['usprv'])->pluck('id');
        if ($ids->isEmpty()) {
            return;
        }
        DB::table('organizations')->whereIn('id', $ids)->update(['news_sources' => false]);
        DB::table('news_suggestions')->whereIn('organization_id', $ids)->where('status', 'new')->update(['status' => 'dismissed', 'reviewed_at' => now()]);
    }

    public function down(): void
    {
        Schema::table('organizations', function (Blueprint $table) {
            $table->dropColumn('news_sources');
        });
    }
};
