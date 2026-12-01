<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('newsletter')->default(true)->after('surveys_consent_at');
            $table->timestamp('newsletter_unsubscribed_at')->nullable()->after('newsletter');
            $table->timestamp('newsletter_reminded_at')->nullable()->after('newsletter_unsubscribed_at');
        });

        Schema::create('newsletters', function (Blueprint $table) {
            $table->id();
            $table->string('period_key', 10)->unique();
            $table->string('subject', 255);
            $table->json('sections')->nullable();
            $table->string('status', 10);
            $table->timestamp('covers_from')->nullable();
            $table->unsignedInteger('recipients_count')->default(0);
            $table->unsignedInteger('sent_count')->default(0);
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();
        });

        Schema::create('newsletter_deliveries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('newsletter_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('status', 10)->default('pending');
            $table->string('error', 255)->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->unique(['newsletter_id', 'user_id']);
            $table->index(['status', 'newsletter_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('newsletter_deliveries');
        Schema::dropIfExists('newsletters');
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['newsletter', 'newsletter_unsubscribed_at', 'newsletter_reminded_at']);
        });
    }
};
