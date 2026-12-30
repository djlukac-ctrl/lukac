<?php
// Statut public uniquement. Alfred écrit le fichier local hors de la racine web.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, max-age=0');
header('X-Content-Type-Options: nosniff');

$path = '/var/lib/lukac-live/status.json';
$state = ['live' => false, 'expires_at' => 0];
$now = time();
if (is_readable($path)) {
    $raw = @file_get_contents($path, false, null, 0, 4096);
    $data = is_string($raw) ? json_decode($raw, true) : null;
    if (is_array($data) && ($data['live'] ?? null) === true &&
        ($data['account'] ?? '') === 'djluka.c' && is_int($data['updated_at'] ?? null) &&
        $data['updated_at'] >= $now - 180 && $data['updated_at'] <= $now + 5) {
        $state = ['live' => true, 'expires_at' => $data['updated_at'] + 180];
    }
}
echo json_encode($state);
