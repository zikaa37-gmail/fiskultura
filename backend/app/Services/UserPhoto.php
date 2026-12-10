<?php

namespace App\Services;

use App\Models\User;
use GdImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class UserPhoto
{
    public const SIZE = 400;

    public const DIRECTORY = 'photos';

    public const RULES = ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:8192'];

    public static function url(?string $photo): ?string
    {
        return $photo ? '/api/photos/'.$photo : null;
    }

    public static function path(string $photo): string
    {
        return self::DIRECTORY.'/'.$photo;
    }

    public function store(User $user, UploadedFile $file): User
    {
        $source = $this->load($file);
        $width = imagesx($source);
        $height = imagesy($source);
        $side = min($width, $height);
        $square = imagecreatetruecolor(self::SIZE, self::SIZE);
        imagefill($square, 0, 0, imagecolorallocate($square, 255, 255, 255));
        imagecopyresampled($square, $source, 0, 0, intdiv($width - $side, 2), intdiv($height - $side, 2), self::SIZE, self::SIZE, $side, $side);

        ob_start();
        imagejpeg($square, null, 85);
        $jpeg = (string) ob_get_clean();

        $name = $user->id.'-'.Str::lower(Str::random(16)).'.jpg';
        Storage::disk('local')->put(self::path($name), $jpeg);
        $this->delete($user->photo);
        $user->forceFill(['photo' => $name])->save();

        return $user;
    }

    public function remove(User $user): User
    {
        $this->delete($user->photo);
        $user->forceFill(['photo' => null])->save();

        return $user;
    }

    private function delete(?string $photo): void
    {
        if ($photo) {
            Storage::disk('local')->delete(self::path($photo));
        }
    }

    private function load(UploadedFile $file): GdImage
    {
        $contents = (string) file_get_contents($file->getRealPath());
        $image = @imagecreatefromstring($contents);
        if (! $image instanceof GdImage) {
            throw ValidationException::withMessages(['photo' => ['Fotografija nije ispravna. Pošaljite JPG, PNG ili WEBP sliku.']]);
        }
        $orientation = function_exists('exif_read_data') && in_array($file->getMimeType(), ['image/jpeg', 'image/jpg'], true)
            ? (int) (@exif_read_data($file->getRealPath())['Orientation'] ?? 1)
            : 1;
        $rotated = match ($orientation) {
            3 => imagerotate($image, 180, 0),
            6 => imagerotate($image, -90, 0),
            8 => imagerotate($image, 90, 0),
            default => $image,
        };

        return $rotated instanceof GdImage ? $rotated : $image;
    }
}
