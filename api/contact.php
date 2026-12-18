<?php
declare(strict_types=1);

require_once __DIR__ . '/../src/bootstrap.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function contact_response(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if ($method === 'GET') {
    contact_response(200, ['csrf' => csrf_token()]);
}
if ($method !== 'POST') {
    header('Allow: GET, POST');
    contact_response(405, ['ok' => false, 'message' => 'Méthode non autorisée.']);
}
if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 65536) {
    contact_response(413, ['ok' => false, 'message' => 'Le message est trop volumineux.']);
}
$token = $_POST['csrf'] ?? null;
$sessionToken = $_SESSION['csrf'] ?? null;
if (!is_string($token) || !is_string($sessionToken) || !hash_equals($sessionToken, $token)) {
    contact_response(403, ['ok' => false, 'message' => 'Session expirée. Veuillez réessayer.']);
}

foreach (['name', 'email', 'message', 'website'] as $field) {
    if (isset($_POST[$field]) && !is_string($_POST[$field])) {
        contact_response(400, ['ok' => false, 'message' => 'Vérifiez les informations saisies.']);
    }
}
if (trim($_POST['website'] ?? '') !== '') {
    contact_response(200, ['ok' => true]);
}

$name = trim($_POST['name'] ?? '');
$email = trim($_POST['email'] ?? '');
$message = trim($_POST['message'] ?? '');
if (!preg_match('/^.{1,120}$/us', $name) || preg_match('/[\r\n]/', $name)
    || strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)
    || !preg_match('/^.{1,3000}$/us', $message)) {
    contact_response(422, ['ok' => false, 'message' => 'Renseignez un nom, une adresse e-mail valide et un message de 3 000 caractères maximum.']);
}
if (time() - (int) ($_SESSION['contact_last_sent'] ?? 0) < 15) {
    contact_response(429, ['ok' => false, 'message' => 'Patientez quelques instants avant un nouvel envoi.']);
}

try {
    $pdo = db();
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM contact_messages WHERE email = :email COLLATE NOCASE AND created_at >= datetime('now','-1 hour')");
    $stmt->execute([':email' => $email]);
    if ((int) $stmt->fetchColumn() >= 5) {
        contact_response(429, ['ok' => false, 'message' => 'Trop de messages rapprochés. Réessayez plus tard.']);
    }
    $stmt = $pdo->prepare('INSERT INTO contact_messages (name,email,message) VALUES (:name,:email,:message)');
    $stmt->execute([':name' => $name, ':email' => $email, ':message' => $message]);
    $_SESSION['contact_last_sent'] = time();
    contact_response(200, ['ok' => true]);
} catch (Throwable $e) {
    contact_response(500, ['ok' => false, 'message' => 'L’envoi est momentanément indisponible. Contactez-moi directement par e-mail.']);
}
