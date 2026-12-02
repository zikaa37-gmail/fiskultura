<?php

namespace App\Services\Ai;

interface Assistant
{
    public function available(): bool;

    public function json(string $system, string $prompt, array $schema): array;

    public function research(string $system, string $prompt): array;

    public function researchJson(string $system, string $prompt, array $schema, int $maxUses = 10): array;
}
