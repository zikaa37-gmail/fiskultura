<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\UserPhoto;
use Illuminate\Support\Facades\Storage;

class PhotoController extends Controller
{
    public function show(string $photo)
    {
        $path = UserPhoto::path($photo);
        abort_unless(Storage::disk('local')->exists($path), 404);

        return response(Storage::disk('local')->get($path), 200, [
            'Content-Type' => 'image/jpeg',
            'Cache-Control' => 'public, max-age=31536000, immutable',
        ]);
    }
}
