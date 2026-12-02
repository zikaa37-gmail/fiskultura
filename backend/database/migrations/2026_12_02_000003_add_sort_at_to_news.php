<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('news', function (Blueprint $table) {
            $table->timestamp('sort_at')->nullable()->after('published_at')->index();
        });
        DB::table('news')->orderBy('id')->select(['id', 'source_published_at', 'published_at'])->chunkById(200, function ($rows) {
            foreach ($rows as $row) {
                $source = $row->source_published_at ? Carbon::parse($row->source_published_at)->setTime(12, 0) : null;
                $published = $row->published_at ? Carbon::parse($row->published_at) : null;
                $sortAt = $source && $published ? $source->min($published) : ($source ?? $published);
                DB::table('news')->where('id', $row->id)->update(['sort_at' => $sortAt]);
            }
        });
    }

    public function down(): void
    {
        Schema::table('news', function (Blueprint $table) {
            $table->dropIndex(['sort_at']);
            $table->dropColumn('sort_at');
        });
    }
};
