<?php
require_once __DIR__ . '/_layout.php';
require_admin();
$pdo = db();

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    $token = $_POST['csrf'] ?? null;
    verify_csrf(is_string($token) ? $token : null);
    $id = (int) ($_POST['id'] ?? 0);
    $action = $_POST['action'] ?? '';
    if ($id > 0) {
        if ($action === 'delete') {
            $stmt = $pdo->prepare('DELETE FROM contact_messages WHERE id=:id');
            $stmt->execute([':id' => $id]);
            header('Location: messages.php?deleted=1');
            exit;
        } elseif ($action === 'read' || $action === 'unread') {
            $stmt = $pdo->prepare('UPDATE contact_messages SET is_read=:read WHERE id=:id');
            $stmt->execute([':read' => $action === 'read' ? 1 : 0, ':id' => $id]);
        } elseif ($action === 'exchange') {
            $stmt = $pdo->prepare('UPDATE contact_messages SET last_exchange_at=CURRENT_TIMESTAMP, is_read=1 WHERE id=:id');
            $stmt->execute([':id' => $id]);
        }
        header('Location: messages.php?id=' . $id);
        exit;
    }
}

$id = (int) ($_GET['id'] ?? 0);
if ($id > 0) {
    $stmt = $pdo->prepare('SELECT * FROM contact_messages WHERE id=:id');
    $stmt->execute([':id' => $id]);
    $item = $stmt->fetch();
    if (!$item) {
        http_response_code(404);
        exit('Message introuvable.');
    }
    admin_header('Message de contact', 'messages');
    ?>
    <div class="admin-section__head"><a class="btn" href="messages.php">← Tous les messages</a></div>
    <section style="background:#fff;border:1px solid #e4e4e8;border-radius:16px;padding:24px;color:#171717">
      <h2 style="margin:0 0 8px;overflow-wrap:anywhere"><?= e($item['name']) ?></h2>
      <p style="margin:0;color:#666;overflow-wrap:anywhere"><?= e($item['email']) ?> · Reçu le <?= e(date('d/m/Y à H:i', strtotime($item['created_at'] . ' UTC'))) ?></p>
      <div style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7;margin:24px 0;padding:16px;border:1px solid #e4e4e8;border-radius:10px"><?= e($item['message']) ?></div>
      <p style="font-size:12px;color:#666">Dernier échange enregistré : <?= e(date('d/m/Y', strtotime($item['last_exchange_at'] . ' UTC'))) ?></p>
      <form method="post" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
        <input type="hidden" name="csrf" value="<?= e(csrf_token()) ?>">
        <input type="hidden" name="id" value="<?= (int)$item['id'] ?>">
        <a class="btn btn--primary" href="mailto:<?= e(str_replace('%40', '@', rawurlencode($item['email']))) ?>?subject=<?= e(rawurlencode('Votre message à Luka C')) ?>">Répondre par e-mail</a>
        <button class="btn" type="submit" name="action" value="<?= $item['is_read'] ? 'unread' : 'read' ?>"><?= $item['is_read'] ? 'Marquer non lu' : 'Marquer comme lu' ?></button>
        <button class="btn" type="submit" name="action" value="exchange">Enregistrer un échange aujourd’hui</button>
        <button class="btn btn--danger" type="submit" name="action" value="delete" onclick="return confirm('Supprimer définitivement ce message ?');">Supprimer</button>
      </form>
    </section>
    <?php admin_footer(); exit;
}

$filter = $_GET['filter'] ?? '';
$where = $filter === 'unread' ? 'WHERE is_read=0' : ($filter === 'retention' ? "WHERE date(last_exchange_at,'+12 months') <= date('now','+30 days')" : '');
$items = $pdo->query("SELECT *, date(last_exchange_at,'+12 months') <= date('now','+30 days') AS review_due FROM contact_messages $where ORDER BY is_read ASC, created_at DESC, id DESC")->fetchAll();
$retentionCount = (int) $pdo->query("SELECT COUNT(*) FROM contact_messages WHERE date(last_exchange_at,'+12 months') <= date('now','+30 days')")->fetchColumn();
admin_header('Messages de contact', 'messages');
?>
<?php if (isset($_GET['deleted'])): ?><div class="flash flash--success">Message supprimé.</div><?php endif; ?>
<div class="admin-section__head">
  <div style="display:flex;gap:8px;flex-wrap:wrap">
    <a class="btn" href="messages.php">Tous</a>
    <a class="btn" href="messages.php?filter=unread">Non lus</a>
    <a class="btn" href="messages.php?filter=retention">À vérifier (<?= $retentionCount ?>)</a>
  </div>
</div>
<?php if ($filter === 'retention'): ?><p>Vérifie les derniers échanges et l’existence éventuelle d’une obligation d’archivage avant de supprimer les messages anciens. Aucune suppression automatique.</p><?php endif; ?>
<div class="admin-table-wrap">
<table><thead><tr><th>Expéditeur</th><th>Reçu le</th><th>Statut</th><th></th></tr></thead><tbody>
<?php if (!$items): ?><tr><td colspan="4">Aucun message dans cette catégorie.</td></tr><?php else: foreach ($items as $item): ?>
<tr>
  <td><strong><?= e($item['name']) ?></strong><br><span style="color:#777;overflow-wrap:anywhere"><?= e($item['email']) ?></span></td>
  <td><?= e(date('d/m/Y H:i', strtotime($item['created_at'] . ' UTC'))) ?></td>
  <td><span class="status status--<?= $item['is_read'] ? 'read' : 'new' ?>"><?= $item['is_read'] ? 'Lu' : 'Non lu' ?></span><?php if ($item['review_due']): ?><br><small style="color:#c93431">Conservation à vérifier</small><?php endif; ?></td>
  <td><a class="admin-link" href="messages.php?id=<?= (int)$item['id'] ?>">Ouvrir →</a></td>
</tr>
<?php endforeach; endif; ?>
</tbody></table></div>
<?php admin_footer(); ?>
