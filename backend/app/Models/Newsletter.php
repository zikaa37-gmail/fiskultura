<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['period_key', 'subject', 'sections', 'status', 'covers_from', 'recipients_count', 'sent_count', 'sent_at'])]
class Newsletter extends Model
{
    public const SENDING = 'sending';

    public const SENT = 'sent';

    public const SKIPPED = 'skipped';

    protected function casts(): array
    {
        return ['sections' => 'array', 'covers_from' => 'datetime', 'sent_at' => 'datetime'];
    }

    public function deliveries(): HasMany
    {
        return $this->hasMany(NewsletterDelivery::class);
    }
}
