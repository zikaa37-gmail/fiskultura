<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('institutions', function (Blueprint $table) {
            $table->string('email_source', 20)->nullable()->after('email');
            $table->timestamp('email_checked_at')->nullable()->after('email_source');
            $table->timestamp('mailing_unsubscribed_at')->nullable()->after('email_checked_at');
        });

        Schema::table('news', function (Blueprint $table) {
            $table->string('audience_level', 10)->nullable()->after('category');
            $table->string('audience_district', 120)->nullable()->after('audience_level');
            $table->timestamp('service_queued_at')->nullable()->after('audience_district');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->boolean('service_info')->default(true)->after('surveys_consent_at');
        });

        Schema::create('service_deliveries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('news_id')->constrained()->cascadeOnDelete();
            $table->string('kind', 10);
            $table->foreignId('institution_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('email', 190);
            $table->string('status', 10)->default('pending');
            $table->string('error', 255)->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->unique(['news_id', 'email']);
            $table->index(['status', 'kind']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_deliveries');
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('service_info'));
        Schema::table('news', fn (Blueprint $table) => $table->dropColumn(['audience_level', 'audience_district', 'service_queued_at']));
        Schema::table('institutions', fn (Blueprint $table) => $table->dropColumn(['email_source', 'email_checked_at', 'mailing_unsubscribed_at']));
    }
};
