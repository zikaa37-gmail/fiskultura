<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;

class NewsletterController extends Controller
{
    public function unsubscribe(User $user)
    {
        if ($user->newsletter) {
            $user->forceFill(['newsletter' => false, 'newsletter_unsubscribed_at' => now(), 'newsletter_reminded_at' => null])->save();
        }

        if (request()->isMethod('post')) {
            return response()->json(['message' => 'Odjavljeni ste od pregleda novosti.']);
        }

        return redirect()->away($this->page('odjava'));
    }

    public function resubscribe(User $user)
    {
        $user->forceFill(['newsletter' => true, 'newsletter_unsubscribed_at' => null, 'newsletter_reminded_at' => null])->save();

        return redirect()->away($this->page('prijava'));
    }

    private function page(string $state): string
    {
        return rtrim((string) config('app.frontend_url'), '/').'/newsletter?stanje='.$state;
    }
}
