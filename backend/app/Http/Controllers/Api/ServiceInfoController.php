<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Institution;
use App\Models\User;
use App\Services\SchoolEmailFinder;
use Illuminate\Http\Request;

class ServiceInfoController extends Controller
{
    public function unsubscribeSchool(Institution $institution)
    {
        if (! $institution->mailing_unsubscribed_at) {
            $institution->forceFill(['mailing_unsubscribed_at' => now()])->save();
        }

        return $this->done('skola-odjava');
    }

    public function unsubscribeUser(User $user)
    {
        if ($user->service_info) {
            $user->forceFill(['service_info' => false])->save();
        }

        return $this->done('odjava');
    }

    public function schoolEmail(Request $request, Institution $institution)
    {
        $user = $request->user();
        $own = collect($user->schools ?? [])->pluck('institution_id')->contains($institution->id);
        abort_unless($own || in_array($user->role, [User::EDITOR, User::ADMIN], true), 403, 'Mejl škole menja kolega kome je škola u profilu ili urednik.');

        $data = $request->validate(['email' => ['required', 'email', 'max:190']], ['email.email' => 'Upišite ispravan mejl škole (sekretarijat ili opšti mejl).']);
        $email = app(SchoolEmailFinder::class)->pick([$data['email']]) ?? mb_strtolower($data['email']);

        $institution->forceFill([
            'email' => $email,
            'email_source' => $own ? 'kolega' : 'urednik',
            'email_checked_at' => now(),
            'mailing_unsubscribed_at' => null,
        ])->save();

        return response()->json(['id' => $institution->id, 'email' => $institution->email, 'email_source' => $institution->email_source]);
    }

    private function done(string $state)
    {
        if (request()->isMethod('post')) {
            return response()->json(['message' => 'Odjava je sačuvana.']);
        }

        return redirect()->away(rtrim((string) config('app.frontend_url'), '/').'/servisne-informacije?stanje='.$state);
    }
}
