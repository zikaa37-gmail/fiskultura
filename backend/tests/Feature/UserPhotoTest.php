<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\UserPhoto;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\AuthenticatesWithJwt;
use Tests\TestCase;

class UserPhotoTest extends TestCase
{
    use AuthenticatesWithJwt;
    use RefreshDatabase;

    private User $admin;

    private User $editor;

    private User $author;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        $this->seed(UserSeeder::class);
        $this->admin = User::where('email', 'admin@fiskultura.test')->firstOrFail();
        $this->editor = User::where('email', 'urednik@fiskultura.test')->firstOrFail();
        $this->author = User::where('email', 'autor@fiskultura.test')->firstOrFail();
        $this->user = User::where('email', 'korisnik@fiskultura.test')->firstOrFail();
    }

    public function test_user_uploads_own_photo_cropped_to_square_and_replaces_old_one(): void
    {
        $url = $this->withJwt($this->user)->post('/api/auth/me/photo', ['photo' => UploadedFile::fake()->image('ja.jpg', 1200, 800)], ['Accept' => 'application/json'])
            ->assertOk()->json('photo_url');

        $first = $this->user->fresh()->photo;
        $this->assertSame('/api/photos/'.$first, $url);
        Storage::disk('local')->assertExists(UserPhoto::path($first));
        [$width, $height] = getimagesizefromstring(Storage::disk('local')->get(UserPhoto::path($first)));
        $this->assertSame([400, 400], [$width, $height]);
        $this->get($url)->assertOk()->assertHeader('Content-Type', 'image/jpeg');

        $this->withJwt($this->user)->post('/api/auth/me/photo', ['photo' => UploadedFile::fake()->image('nova.png', 300, 500)], ['Accept' => 'application/json'])->assertOk();
        Storage::disk('local')->assertMissing(UserPhoto::path($first));
        $this->withJwt($this->user)->getJson('/api/auth/me')->assertJsonPath('photo_url', '/api/photos/'.$this->user->fresh()->photo);

        $this->withJwt($this->user)->deleteJson('/api/auth/me/photo')->assertOk()->assertJsonPath('photo_url', null);
        $this->assertNull($this->user->fresh()->photo);
    }

    public function test_only_images_are_accepted(): void
    {
        $this->withJwt($this->user)->post('/api/auth/me/photo', ['photo' => UploadedFile::fake()->create('cv.pdf', 100, 'application/pdf')], ['Accept' => 'application/json'])
            ->assertUnprocessable()->assertJsonValidationErrors(['photo']);
        $this->withJwt($this->user)->post('/api/auth/me/photo', ['photo' => UploadedFile::fake()->create('lazna.jpg', 10, 'image/jpeg')], ['Accept' => 'application/json'])
            ->assertUnprocessable()->assertJsonValidationErrors(['photo']);
        $this->assertNull($this->user->fresh()->photo);
    }

    public function test_editor_and_admin_change_photo_of_others_but_editor_cannot_change_role(): void
    {
        $this->withJwt($this->editor)->post("/api/admin/users/{$this->author->id}/photo", ['photo' => UploadedFile::fake()->image('autor.jpg', 600, 600)], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('id', $this->author->id);
        $this->assertNotNull($this->author->fresh()->photo);
        $this->withJwt($this->editor)->postJson('/api/admin/users/list', [])->assertOk();
        $this->withJwt($this->editor)->patchJson("/api/admin/users/{$this->author->id}", ['role' => 'user'])->assertForbidden();

        $this->withJwt($this->admin)->deleteJson("/api/admin/users/{$this->author->id}/photo")->assertOk()->assertJsonPath('photo_url', null);

        $this->withJwt($this->user)->post("/api/admin/users/{$this->author->id}/photo", ['photo' => UploadedFile::fake()->image('x.jpg')], ['Accept' => 'application/json'])->assertForbidden();
    }

    public function test_photo_file_is_removed_with_account_and_unknown_photo_is_404(): void
    {
        $this->withJwt($this->user)->post('/api/auth/me/photo', ['photo' => UploadedFile::fake()->image('ja.jpg', 500, 500)], ['Accept' => 'application/json'])->assertOk();
        $photo = $this->user->fresh()->photo;

        $this->user->fresh()->delete();

        Storage::disk('local')->assertMissing(UserPhoto::path($photo));
        $this->get('/api/photos/'.$photo)->assertNotFound();
        $this->get('/api/photos/..%2F.env')->assertNotFound();
    }

    public function test_registration_accepts_optional_photo(): void
    {
        $payload = ['name' => 'Nova Koleginica', 'phone' => '+381 64 1234567', 'password' => 'lozinka123', 'password_confirmation' => 'lozinka123', 'directory_consent' => '1', 'surveys_consent' => '0'];

        $this->post('/api/auth/register', [...$payload, 'email' => 'nova@fiskultura.test', 'photo' => UploadedFile::fake()->image('ja.jpg', 600, 600)], ['Accept' => 'application/json'])->assertCreated();
        $photo = User::where('email', 'nova@fiskultura.test')->value('photo');
        $this->assertNotNull($photo);
        Storage::disk('local')->assertExists(UserPhoto::path($photo));

        $this->post('/api/auth/register', [...$payload, 'email' => 'bez@fiskultura.test'], ['Accept' => 'application/json'])->assertCreated();
        $this->assertNull(User::where('email', 'bez@fiskultura.test')->value('photo'));

        $this->post('/api/auth/register', [...$payload, 'email' => 'pdf@fiskultura.test', 'photo' => UploadedFile::fake()->create('cv.pdf', 100, 'application/pdf')], ['Accept' => 'application/json'])->assertUnprocessable();
        $this->assertFalse(User::where('email', 'pdf@fiskultura.test')->exists());
    }
}
