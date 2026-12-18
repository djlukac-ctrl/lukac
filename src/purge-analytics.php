<?php
declare(strict_types=1);
// Maintenance CLI uniquement ; simulation par défaut. Ne touche jamais aux devis.
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
if ($argc > 2 || ($argc === 2 && $argv[1] !== '--apply')) {
    fwrite(STDERR, "Usage : php src/purge-analytics.php [--apply]\n");
    exit(2);
}
$apply = $argc === 2;
$database = __DIR__ . '/../storage/lukac.sqlite';
if (!is_file($database)) {
    fwrite(STDERR, "Base SQLite introuvable. Aucun changement.\n");
    exit(1);
}
try {
    $pdo = new PDO('sqlite:' . $database, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $pdo->exec('PRAGMA busy_timeout=10000');
    $cutoff = (new DateTimeImmutable('today', new DateTimeZone('Europe/Paris')))->modify('-12 months')->format('Y-m-d');
    $securityCutoff = (new DateTimeImmutable('now', new DateTimeZone('Europe/Paris')))->modify('-6 months')->getTimestamp();
    if (!$apply) {
        $stmt = $pdo->prepare('SELECT COUNT(*) FROM site_visitors WHERE visit_date <= :cutoff');
        $stmt->execute([':cutoff' => $cutoff]);
        $visitorCount = (int) $stmt->fetchColumn();
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM login_attempts WHERE first_attempt_at <= :cutoff AND locked_until <= :now");
        $stmt->execute([":cutoff" => $securityCutoff, ":now" => time()]);
        echo "Simulation : " . $visitorCount . " identifiant(s) de visite et " . $stmt->fetchColumn() . " ancien(s) état(s) anti-abus à purger. Aucun changement.\n";
        exit(0);
    }
    $pdo->beginTransaction();
    $pdo->exec('CREATE TABLE IF NOT EXISTS site_visitor_daily_totals (visit_date TEXT PRIMARY KEY, visitor_count INTEGER NOT NULL)');
    $stmt = $pdo->prepare('INSERT INTO site_visitor_daily_totals(visit_date,visitor_count) SELECT visit_date,COUNT(*) FROM site_visitors WHERE visit_date <= :cutoff GROUP BY visit_date ON CONFLICT(visit_date) DO UPDATE SET visitor_count=visitor_count+excluded.visitor_count');
    $stmt->execute([':cutoff' => $cutoff]);
    $stmt = $pdo->prepare('DELETE FROM site_visitors WHERE visit_date <= :cutoff');
    $stmt->execute([':cutoff' => $cutoff]);
    $count = $stmt->rowCount();
    $stmt = $pdo->prepare('DELETE FROM login_attempts WHERE first_attempt_at <= :cutoff AND locked_until <= :now');
    $stmt->execute([':cutoff' => $securityCutoff, ':now' => time()]);
    $securityCount = $stmt->rowCount();
    $pdo->commit();
    echo "Identifiants purgés : " . $count . ". Totaux quotidiens conservés. Anciens états anti-abus purgés : " . $securityCount . ".\n";
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    fwrite(STDERR, "Échec de la maintenance : " . $e->getMessage() . "\n");
    exit(1);
}
