<?php

use App\Models\NewsSuggestion;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('news_suggestions', function (Blueprint $table) {
            $table->string('category', 20)->nullable()->after('excerpt');
            $table->json('draft')->nullable()->after('category');
            $table->string('draft_status', 10)->nullable()->after('draft');
            $table->string('draft_error', 255)->nullable()->after('draft_status');
            $table->timestamp('notified_at')->nullable()->after('draft_error');
        });

        DB::table('news_suggestions')->whereNotNull('excerpt')->orderBy('id')->each(function (object $row) {
            $clean = NewsSuggestion::cleanExcerpt($row->excerpt);
            if ($clean !== $row->excerpt) {
                DB::table('news_suggestions')->where('id', $row->id)->update(['excerpt' => $clean]);
            }
        });

        DB::table('news_suggestions')->update(['notified_at' => now()]);
        DB::table('news_suggestions')->where('status', NewsSuggestion::NEW)->update(['draft_status' => NewsSuggestion::DRAFT_PENDING]);
    }

    public function down(): void
    {
        Schema::table('news_suggestions', function (Blueprint $table) {
            $table->dropColumn(['category', 'draft', 'draft_status', 'draft_error', 'notified_at']);
        });
    }
};
