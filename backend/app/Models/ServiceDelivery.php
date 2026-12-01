<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['news_id', 'kind', 'institution_id', 'user_id', 'email', 'status', 'error', 'sent_at'])]
class ServiceDelivery extends Model
{
    public const SCHOOL = 'school';

    public const USER = 'user';

    public const PENDING = 'pending';

    public const SENT = 'sent';

    public const FAILED = 'failed';

    public const SKIPPED = 'skipped';

    public $timestamps = false;

    protected function casts(): array
    {
        return ['sent_at' => 'datetime'];
    }

    public function news(): BelongsTo
    {
        return $this->belongsTo(News::class);
    }

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
