<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\AccountVerificationMail;
use App\Mail\PasswordResetMail;
use App\Models\Question;
use App\Models\RefreshToken;
use App\Models\Subscription;
use App\Models\User;
use App\Models\UserToken;
use App\Rules\PhoneNumber;
use App\Services\Inbox;
use App\Services\JwtService;
use App\Services\UserTokenService;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use App\Services\UserPhoto;
use App\Support\Honeypot;

class AuthController extends Controller
{
    private const VERIFY_TTL_MINUTES = 2880;

    private const RESET_TTL_MINUTES = 60;

    public function __construct(private JwtService $jwt, private UserTokenService $tokens) {}

    public function register(Request $request)
    {
        if (Honeypot::tripped($request)) {
            return response()->json(['message' => 'Neispravni podaci.'], 422);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190', 'unique:users,email'],
            'phone' => ['required', 'string', 'max:40', new PhoneNumber],
            'password' => ['required', 'string', Password::min(8), 'confirmed'],
            'member_status' => ['nullable', Rule::in(User::MEMBER_STATUSES)],
            'school' => ['nullable', 'string', 'max:190'],
            ...User::schoolRules(),
            'municipality' => ['nullable', 'string', 'max:120'],
            'district' => ['nullable', 'string', 'max:120'],
            'source' => ['nullable', 'string'],
            'directory_consent' => ['sometimes', 'boolean'],
            'surveys_consent' => ['sometimes', 'boolean'],
            'photo' => ['nullable', ...UserPhoto::RULES],
        ]);

        $source = isset($data['source']) && preg_match(User::SOURCE_PATTERN, $data['source']) ? $data['source'] : null;

        $user = DB::transaction(function () use ($data, $source, $request) {
            $user = User::create([...Arr::except($data, ['directory_consent', 'surveys_consent', 'photo']), 'email' => Str::lower($data['email']), 'role' => User::USER, 'source' => $source]);
            $user->forceFill([
                'directory_consent_at' => ($data['directory_consent'] ?? true) ? now() : null,
                'surveys_consent_at' => ($data['surveys_consent'] ?? true) ? now() : null,
            ])->save();

            return $request->hasFile('photo') ? app(UserPhoto::class)->store($user, $request->file('photo')) : $user;
        });

        $this->sendVerification($user);

        return response()->json(['message' => 'Nalog je napravljen. Proverite mejl i potvrdite adresu.'], 201);
    }

    public function verifyEmail(Request $request)
    {
        $data = $request->validate(['token' => ['required', 'string']]);

        $user = $this->tokens->consume($data['token'], UserToken::VERIFY_EMAIL);

        if (! $user) {
            throw ValidationException::withMessages(['token' => ['Link za potvrdu je istekao ili je već iskorišćen.']]);
        }

        if (! $user->email_verified_at) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        return response()->json($this->tokensFor($user));
    }

    public function resendVerification(Request $request)
    {
        $data = $request->validate(['email' => ['required', 'email']]);

        $user = User::where('email', Str::lower($data['email']))->first();

        if ($user && ! $user->email_verified_at && ! Honeypot::tripped($request) && Honeypot::allowMail('resend-verification', $user->email)) {
            $this->sendVerification($user);
        }

        return response()->json(['message' => 'Ako nalog postoji i nije potvrđen, poslali smo novi link.']);
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', Str::lower($credentials['email']))->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => ['Pogrešan mejl ili lozinka.']]);
        }

        if ($user->isBlocked()) {
            throw ValidationException::withMessages(['email' => ['Nalog je blokiran. Javite se administratoru.']]);
        }

        if (! $user->email_verified_at) {
            throw ValidationException::withMessages(['email' => ['Mejl adresa još nije potvrđena. Proverite poštu ili zatražite novi link.']]);
        }

        return response()->json($this->tokensFor($user));
    }

    public function refresh(Request $request)
    {
        $data = $request->validate(['refresh_token' => ['required', 'string']]);

        $stored = RefreshToken::where('token_hash', hash('sha256', $data['refresh_token']))->first();

        if (! $stored || ! $stored->isValid() || $stored->user->isBlocked()) {
            throw ValidationException::withMessages(['refresh_token' => ['Sesija je istekla. Potrebna je ponovna prijava.']]);
        }

        $stored->update(['revoked_at' => now()]);

        return response()->json($this->tokensFor($stored->user));
    }

    public function logoutAll(Request $request)
    {
        $request->user()->refreshTokens()->whereNull('revoked_at')->update(['revoked_at' => now()]);

        return response()->json(['message' => 'Odjavljeni ste sa svih uređaja.']);
    }

    public function logout(Request $request)
    {
        $data = $request->validate(['refresh_token' => ['sometimes', 'nullable', 'string']]);

        if (! empty($data['refresh_token'])) {
            RefreshToken::where('token_hash', hash('sha256', $data['refresh_token']))->update(['revoked_at' => now()]);
        }

        return response()->json(['message' => 'Odjavljeni ste.']);
    }

    public function forgotPassword(Request $request)
    {
        $data = $request->validate(['email' => ['required', 'email']]);

        $user = User::where('email', Str::lower($data['email']))->first();

        if ($user && ! $user->isBlocked() && ! Honeypot::tripped($request) && Honeypot::allowMail('forgot-password', $user->email)) {
            $token = $this->tokens->issue($user, UserToken::RESET_PASSWORD, self::RESET_TTL_MINUTES);
            Mail::to($user->email)->send(new PasswordResetMail($user, $this->frontendUrl('nova-lozinka', $token)));
            app(Inbox::class)->record($user, 'password_reset', 'Zatražena je nova lozinka', 'Link za novu lozinku je poslat mejlom. Ako to niste bili vi, slobodno zanemarite mejl; lozinka ostaje ista.');
        }

        return response()->json(['message' => 'Ako nalog postoji, poslali smo link za novu lozinku.']);
    }

    public function resetPassword(Request $request)
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'password' => ['required', 'string', Password::min(8), 'confirmed'],
        ]);

        $user = $this->tokens->consume($data['token'], UserToken::RESET_PASSWORD);

        if (! $user) {
            throw ValidationException::withMessages(['token' => ['Link za novu lozinku je istekao ili je već iskorišćen.']]);
        }

        $user->forceFill([
            'password' => $data['password'],
            'email_verified_at' => $user->email_verified_at ?? now(),
        ])->save();
        $user->refreshTokens()->update(['revoked_at' => now()]);

        return response()->json(['message' => 'Lozinka je promenjena. Prijavite se novom lozinkom.', 'email' => $user->email]);
    }

    public function me(Request $request)
    {
        return response()->json($this->presentUser($request->user()));
    }

    public function updateProfile(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:40', new PhoneNumber],
            'member_status' => ['nullable', Rule::in(User::MEMBER_STATUSES)],
            'school' => ['nullable', 'string', 'max:190'],
            ...User::schoolRules(),
            'municipality' => ['nullable', 'string', 'max:120'],
            'district' => ['nullable', 'string', 'max:120'],
            'byline' => ['sometimes', 'nullable', 'string', 'max:160'],
            'bio' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'directory_consent' => ['sometimes', 'boolean'],
            'surveys_consent' => ['sometimes', 'boolean'],
            'newsletter' => ['sometimes', 'boolean'],
            'service_info' => ['sometimes', 'boolean'],
        ]);

        $user = $request->user();
        $this->applyMail($user, $data);
        unset($data['newsletter'], $data['service_info']);
        $user->fill(Arr::except($data, ['directory_consent', 'surveys_consent']));

        foreach (['directory_consent', 'surveys_consent'] as $consent) {
            if (array_key_exists($consent, $data)) {
                $column = "{$consent}_at";
                $user->{$column} = $data[$consent] ? ($user->{$column} ?? now()) : null;
            }
        }

        $user->save();

        return response()->json($this->presentUser($user));
    }

    public function updateMail(Request $request)
    {
        $data = $request->validate([
            'newsletter' => ['sometimes', 'boolean'],
            'service_info' => ['sometimes', 'boolean'],
        ]);
        $user = $request->user();
        $this->applyMail($user, $data);
        $user->save();
        if (($data['newsletter'] ?? false) || ($data['service_info'] ?? false)) {
            Subscription::where('email', mb_strtolower($user->email))->whereNotNull('unsubscribed_at')->update(['unsubscribed_at' => null]);
        }

        return response()->json($this->presentUser($user->fresh()));
    }

    private function applyMail(User $user, array $data): void
    {
        if (array_key_exists('newsletter', $data) && $data['newsletter'] !== (bool) $user->newsletter) {
            $user->forceFill([
                'newsletter' => $data['newsletter'],
                'newsletter_unsubscribed_at' => $data['newsletter'] ? null : now(),
                'newsletter_reminded_at' => null,
            ]);
        }
        if (array_key_exists('service_info', $data)) {
            $user->forceFill(['service_info' => $data['service_info']]);
        }
    }

    public function updateScript(Request $request)
    {
        $data = $request->validate(['script' => ['required', Rule::in(User::SCRIPTS)]]);
        $request->user()->forceFill(['script' => $data['script']])->save();

        return response()->json($this->presentUser($request->user()));
    }

    public function changePassword(Request $request)
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', Password::min(8), 'confirmed'],
        ]);

        $user = $request->user();

        if (! Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages(['current_password' => ['Trenutna lozinka nije tačna.']]);
        }

        $user->forceFill(['password' => $data['password']])->save();
        $user->refreshTokens()->update(['revoked_at' => now()]);

        return response()->json(['message' => 'Lozinka je promenjena. Prijavite se ponovo.']);
    }

    public function export(Request $request)
    {
        $user = $request->user();
        $subscription = Subscription::where('user_id', $user->id)->orWhere('email', $user->email)->first();

        return response()->json([
            'exported_at' => now()->toIso8601String(),
            'account' => [
                ...$this->presentUser($user),
                'source' => $user->source,
                'created_at' => $user->created_at?->toIso8601String(),
                'email_verified_at' => $user->email_verified_at?->toIso8601String(),
                'last_active_at' => $user->last_active_at?->toIso8601String(),
            ],
            'subscription' => $subscription ? [
                'email' => $subscription->email,
                'frequency' => $subscription->frequency,
                'categories' => $subscription->categories,
                'organization_ids' => $subscription->organization_ids,
                'confirmed_at' => $subscription->confirmed_at?->toIso8601String(),
                'unsubscribed_at' => $subscription->unsubscribed_at?->toIso8601String(),
            ] : null,
            'questions' => Question::where('asked_by', $user->id)->orderBy('created_at')->get()->map(fn (Question $question) => [
                'title' => $question->title,
                'text' => $question->original ?? $question->body,
                'status' => $question->status,
                'created_at' => $question->created_at?->toIso8601String(),
            ])->values(),
        ]);
    }

    public function destroy(Request $request)
    {
        $data = $request->validate(['password' => ['required', 'string']]);
        $user = $request->user();

        if (! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['password' => ['Lozinka nije tačna.']]);
        }

        if ($user->isAdmin() && User::where('role', User::ADMIN)->count() === 1) {
            throw ValidationException::withMessages(['password' => ['Poslednji administrator ne može da obriše nalog.']]);
        }

        DB::transaction(function () use ($user) {
            Subscription::where('user_id', $user->id)->orWhere('email', $user->email)->delete();
            $user->delete();
        });

        return response()->json(['message' => 'Nalog i podaci su obrisani.']);
    }

    private function sendVerification(User $user): void
    {
        $token = $this->tokens->issue($user, UserToken::VERIFY_EMAIL, self::VERIFY_TTL_MINUTES);
        Mail::to($user->email)->send(new AccountVerificationMail($user, $this->frontendUrl('potvrda-naloga', $token)));
    }

    private function frontendUrl(string $path, string $token): string
    {
        return rtrim((string) config('app.frontend_url'), '/')."/{$path}?token={$token}";
    }

    private function tokensFor(User $user): array
    {
        $refreshToken = Str::random(80);
        $user->forceFill(['last_active_at' => now()])->save();

        $user->refreshTokens()->create([
            'token_hash' => hash('sha256', $refreshToken),
            'expires_at' => now()->addDays((int) config('auth_jwt.refresh_ttl_days')),
        ]);

        return [
            'access_token' => $this->jwt->issueAccessToken($user),
            'refresh_token' => $refreshToken,
            'user' => $this->presentUser($user),
        ];
    }

    public function uploadPhoto(Request $request, UserPhoto $photos)
    {
        $request->validate(['photo' => ['required', ...UserPhoto::RULES]]);

        return response()->json($this->presentUser($photos->store($request->user(), $request->file('photo'))));
    }

    public function deletePhoto(Request $request, UserPhoto $photos)
    {
        return response()->json($this->presentUser($photos->remove($request->user())));
    }

    private function presentUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'phone' => $user->phone,
            'email' => $user->email,
            'role' => $user->role,
            'member_status' => $user->member_status,
            'school' => $user->school,
            'schools' => $user->schools ?? [],
            'municipality' => $user->municipality,
            'district' => $user->district,
            'byline' => $user->byline,
            'bio' => $user->bio,
            'photo_url' => UserPhoto::url($user->photo),
            'script' => $user->script ?? User::LATIN,
            'directory_consent' => $user->directory_consent_at !== null,
            'surveys_consent' => $user->surveys_consent_at !== null,
            'newsletter' => (bool) ($user->newsletter ?? true),
            'service_info' => (bool) ($user->service_info ?? true),
        ];
    }
}
