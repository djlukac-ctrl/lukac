<?php
require_once __DIR__ . '/../src/bootstrap.php';

if (!admin_exists()) {
    header('Location: setup.php');
    exit;
}
if (admin_logged_in()) {
    header('Location: index.php');
    exit;
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf($_POST['csrf'] ?? null);
    $email = trim((string) ($_POST['email'] ?? ''));
    $password = (string) ($_POST['password'] ?? '');

    $lockedFor = login_rate_limit_status($email);
    if ($lockedFor > 0) {
        $error = 'Trop de tentatives. Réessaie dans quelques minutes.';
    } else {
        $stmt = db()->prepare('SELECT * FROM admins WHERE email = :email LIMIT 1');
        $stmt->execute([':email' => $email]);
        $admin = $stmt->fetch();

        if ($admin && password_verify($password, $admin['password_hash'])) {
            login_rate_limit_clear($email);
            session_regenerate_id(true);
            $_SESSION['admin_id'] = (int) $admin['id'];
            $_SESSION['admin_email'] = $admin['email'];
            $_SESSION['admin_last_activity'] = time();
            $_SESSION['admin_regenerated_at'] = time();
            header('Location: index.php');
            exit;
        }

        login_rate_limit_fail($email);
        usleep(450000);
        $error = 'Identifiants incorrects.';
    }
}
?>
<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connexion — Administration Luka C</title><link rel="stylesheet" href="../assets/css/admin.css?v=20260909-1"><link rel="stylesheet" href="../assets/css/admin-light.css?v=20261217-1">
  <link rel="stylesheet" href="../assets/css/admin-refonte-2027.css?v=1"></head><body class="login-page">
<div class="login-stage" aria-hidden="true">
  <span class="login-beam login-beam--left"></span>
  <span class="login-beam login-beam--right"></span>
  <span class="login-eq login-eq--left"></span>
  <span class="login-eq login-eq--right"></span>
</div>
<div class="login-card">
  <div class="login-brand-wrap">
    <img src="../assets/img/logo-lukac.png" alt="Luka C">
    <span class="login-brand-line"></span>
  </div>
  <div class="login-kicker">Gestion du site <strong>lukac.fr</strong></div>
  <h1>Administration</h1>
  <p>Connecte-toi pour gérer les devis, les disponibilités et le contenu du site.</p>
  <?php if (isset($_GET['setup'])): ?><div class="flash flash--success">Compte administrateur créé. Tu peux maintenant te connecter.</div><?php endif; ?>
  <?php if (isset($_GET['expired'])): ?><div class="flash flash--error">Ta session a expiré après une période d’inactivité. Reconnecte-toi.</div><?php endif; ?>
  <?php if ($error): ?><div class="flash flash--error"><?= e($error) ?></div><?php endif; ?>
  <form method="post" class="admin-form">
    <input type="hidden" name="csrf" value="<?= e(csrf_token()) ?>">
    <div class="field"><label for="email">Adresse e-mail</label><input id="email" name="email" type="email" autocomplete="username" required></div>
    <div class="field"><label for="password">Mot de passe</label><input id="password" name="password" type="password" autocomplete="current-password" required></div>
    <button class="btn btn--primary" type="submit">Se connecter</button>
  </form>
</div></body></html>
