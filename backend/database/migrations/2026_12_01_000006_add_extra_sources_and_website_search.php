<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('news', function (Blueprint $table) {
            $table->json('extra_sources')->nullable()->after('source_published_at');
        });
        Schema::table('institutions', function (Blueprint $table) {
            $table->timestamp('website_searched_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('news', function (Blueprint $table) {
            $table->dropColumn('extra_sources');
        });
        Schema::table('institutions', function (Blueprint $table) {
            $table->dropColumn('website_searched_at');
        });
    }
};
