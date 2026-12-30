<?php
declare(strict_types=1);

require_once __DIR__ . '/../src/bootstrap.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function rental_response(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function rental_available_items(): array
{
    $content = site_content();
    return [
        'photobooth' => (string)($content['rental.photobooth.published'] ?? '1') === '1',
        'audio' => (string)($content['rental.audio.published'] ?? '1') === '1',
    ];
}

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if ($method !== 'GET' && $method !== 'POST') {
    header('Allow: GET, POST');
    rental_response(405, ['ok' => false, 'message' => 'Méthode non autorisée.']);
}
if ($method === 'GET') {
    try {
        rental_response(200, ['csrf' => csrf_token(), 'items' => rental_available_items(), 'reserved_dates' => rental_reserved_calendar(), 'today' => date('Y-m-d')]);
    } catch (Throwable $e) {
        rental_response(503, ['ok' => false, 'message' => 'Le formulaire est momentanément indisponible.']);
    }
}

if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 65536) {
    rental_response(413, ['ok' => false, 'message' => 'La demande est trop volumineuse.']);
}
$token = $_POST['csrf'] ?? null;
$sessionToken = $_SESSION['csrf'] ?? null;
if (!is_string($token) || !is_string($sessionToken) || !hash_equals($sessionToken, $token)) {
    rental_response(403, ['ok' => false, 'message' => 'Session expirée. Veuillez réessayer.']);
}

$limits = [
    'name' => 120, 'email' => 254, 'phone' => 40, 'address_street' => 180,
    'address_postcode' => 5, 'address_city' => 120, 'event_type' => 60,
    'event_date' => 10, 'venue' => 250, 'message' => 3000,
    'photobooth' => 1, 'prints' => 3, 'audio' => 1, 'website' => 250,
];
$values = [];
foreach ($limits as $key => $limit) {
    $value = $_POST[$key] ?? '';
    if (!is_string($value) || !preg_match('/^.{0,' . $limit . '}$/us', $value)
        || ($key !== 'message' && preg_match('/[\x00-\x1F\x7F]/', $value))) {
        rental_response(422, ['ok' => false, 'message' => 'Vérifiez les informations saisies.']);
    }
    $values[$key] = trim($value);
}
if ($values['website'] !== '') rental_response(200, ['ok' => true]);

foreach (['name','email','phone','address_street','address_postcode','address_city','event_type','event_date','venue'] as $required) {
    if ($values[$required] === '') rental_response(422, ['ok' => false, 'message' => 'Merci de compléter tous les champs obligatoires.']);
}
if (!filter_var($values['email'], FILTER_VALIDATE_EMAIL)
    || !preg_match('/^[0-9+(). -]{6,40}$/D', $values['phone'])
    || !preg_match('/^\d{5}$/D', $values['address_postcode'])) {
    rental_response(422, ['ok' => false, 'message' => 'Vérifiez votre e-mail, votre téléphone et votre code postal.']);
}
$events = ['Mariage','Anniversaire','Baptême','Retraite','Événement d’entreprise','Événement associatif','Autre'];
if (!in_array($values['event_type'], $events, true)) {
    rental_response(422, ['ok' => false, 'message' => 'Sélectionnez un type d’événement.']);
}
$date = DateTimeImmutable::createFromFormat('!Y-m-d', $values['event_date']);
if (!$date || $date->format('Y-m-d') !== $values['event_date'] || $date < new DateTimeImmutable('today')) {
    rental_response(422, ['ok' => false, 'message' => 'Choisissez une date valide qui n’est pas passée.']);
}
if (!in_array($values['photobooth'], ['','1'], true) || !in_array($values['audio'], ['','1'], true)) {
    rental_response(422, ['ok' => false, 'message' => 'Vérifiez le matériel sélectionné.']);
}
$photobooth = $values['photobooth'] === '1';
$audio = $values['audio'] === '1';
if (!$photobooth && !$audio) rental_response(422, ['ok' => false, 'message' => 'Sélectionnez au moins un matériel.']);
if ($photobooth && !in_array($values['prints'], ['150','300'], true)) {
    rental_response(422, ['ok' => false, 'message' => 'Choisissez 150 ou 300 tirages pour le photobooth.']);
}
if (time() - (int)($_SESSION['rental_quote_last_sent'] ?? 0) < 15) {
    rental_response(429, ['ok' => false, 'message' => 'Veuillez patienter avant une nouvelle demande.']);
}

try {
    $items = rental_available_items();
    if (($photobooth && !$items['photobooth']) || ($audio && !$items['audio'])) {
        rental_response(422, ['ok' => false, 'message' => 'Un matériel sélectionné n’est plus proposé. Actualisez la page.']);
    }
    $selections = [];
    if ($photobooth) $selections[] = 'Photobooth ' . $values['prints'] . ' tirages';
    if ($audio) $selections[] = "Livre d'or audio";

    $pdo = db();
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM quotes WHERE email = :email COLLATE NOCASE AND services = 'Location de matériel' AND created_at >= datetime('now','-1 hour')");
    $stmt->execute([':email' => $values['email']]);
    if ((int)$stmt->fetchColumn() >= 5) rental_response(429, ['ok' => false, 'message' => 'Trop de demandes rapprochées. Réessayez plus tard.']);

    $reserved = rental_reserved_calendar();
    $unavailable = [];
    if ($photobooth && in_array($values['event_date'], $reserved['photobooth'], true)) $unavailable[] = 'Photobooth';
    if ($audio && in_array($values['event_date'], $reserved['audio'], true)) $unavailable[] = 'Livre d’or audio';
    if ($unavailable) {
        rental_response(409, ['ok' => false, 'reserved_dates' => $reserved,
            'message' => 'Le matériel suivant est déjà réservé pour cette date : ' . implode(', ', $unavailable) . '. Choisissez une autre date ou modifiez le matériel.']);
    }
    // Une demande de devis ne constitue pas une réservation.
    $stmt = $pdo->prepare('INSERT INTO quotes(name,email,phone,postal_address,event_type,event_date,venue,services,selections,message)
        VALUES(:name,:email,:phone,:postal_address,:event_type,:event_date,:venue,:services,:selections,:message)');
    $stmt->execute([
        ':name' => $values['name'], ':email' => $values['email'], ':phone' => $values['phone'],
        ':postal_address' => $values['address_street'] . ', ' . $values['address_postcode'] . ' ' . $values['address_city'],
        ':event_type' => $values['event_type'], ':event_date' => $values['event_date'],
        ':venue' => $values['venue'], ':services' => 'Location de matériel',
        ':selections' => implode(' | ', $selections), ':message' => $values['message'] ?: null,
    ]);
    $_SESSION['rental_quote_last_sent'] = time();
    rental_response(200, ['ok' => true]);
} catch (Throwable $e) {
    rental_response(500, ['ok' => false, 'message' => 'La demande n’a pas pu être enregistrée. Veuillez réessayer ou me contacter directement.']);
}
