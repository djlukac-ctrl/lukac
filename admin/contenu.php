<?php
require_once __DIR__ . '/_layout.php';
require_admin();
$pdo = db();

$definitions = [
    'Réseaux sociaux' => [
        'social.facebook' => ['Facebook', 'url'],
        'social.instagram' => ['Instagram', 'url'],
        'social.tiktok' => ['TikTok', 'url'],
        'social.discord' => ['Discord', 'url'],
    ],
    'Accueil' => [
        'home.hero_line1' => ['Titre principal — ligne 1', 'text'],
        'home.hero_line2' => ['Titre principal — ligne 2', 'text'],
        'home.hero_lead' => ['Texte d’introduction', 'textarea'],
    ],
    'Prestations — introduction' => [
        'prestations.hero_title' => ['Titre', 'text'],
        'prestations.hero_highlight' => ['Titre mis en avant', 'text'],
        'prestations.hero_intro' => ['Texte d’introduction', 'textarea'],
    ],
    'Prestations — DJ' => [
        'prestations.dj.title' => ['Titre', 'text'],
        'prestations.dj.desc' => ['Description', 'textarea'],
        'prestations.dj.items' => ['Points clés — 1 ligne par point', 'textarea'],
    ],
    'Prestations — DJ & Animateur' => [
        'prestations.animations.title' => ['Titre', 'text'],
        'prestations.animations.desc' => ['Description', 'textarea'],
        'prestations.animations.items' => ['Points clés — 1 ligne par point', 'textarea'],
    ],
    'Prestations — Vin d’honneur' => [
        'prestations.cocktail.title' => ['Titre', 'text'],
        'prestations.cocktail.desc' => ['Description', 'textarea'],
        'prestations.cocktail.items' => ['Points clés — 1 ligne par point', 'textarea'],
    ],
    'Formules — introduction' => [
        'formules.hero_title' => ['Titre', 'text'],
        'formules.hero_highlight' => ['Titre mis en avant', 'text'],
        'formules.hero_intro' => ['Texte d’introduction', 'textarea'],
    ],
    'Formule Essentiel' => [
        'formules.essentiel.title' => ['Titre', 'text'],
        'formules.essentiel.intro' => ['Accroche', 'textarea'],
        'formules.essentiel.items' => ['Éléments inclus — 1 ligne par point', 'textarea'],
    ],
    'Formule Ambiance' => [
        'formules.ambiance.title' => ['Titre', 'text'],
        'formules.ambiance.intro' => ['Accroche', 'textarea'],
        'formules.ambiance.items' => ['Éléments inclus — 1 ligne par point', 'textarea'],
    ],
    'Formule Expérience' => [
        'formules.experience.title' => ['Titre', 'text'],
        'formules.experience.intro' => ['Accroche', 'textarea'],
        'formules.experience.items' => ['Éléments inclus — 1 ligne par point', 'textarea'],
    ],
    'Pack Instant Magique' => [
        'formules.signature1.title' => ['Titre', 'text'],
        'formules.signature1.desc' => ['Description', 'textarea'],
        'formules.signature1.items' => ['Éléments inclus — 1 ligne par point', 'textarea'],
    ],
    'Pack Instant Magique Signature' => [
        'formules.signature2.title' => ['Titre', 'text'],
        'formules.signature2.desc' => ['Description', 'textarea'],
        'formules.signature2.items' => ['Éléments inclus — 1 ligne par point', 'textarea'],
    ],
    'Mariages' => ['events.mariage.image.alt' => ['Description alternative de la photo (ALT)', 'text']],
    'Anniversaires & soirées privées' => ['events.privee.image.alt' => ['Description alternative de la photo (ALT)', 'text']],
    'Soirées d’entreprise' => ['events.entreprise.image.alt' => ['Description alternative de la photo (ALT)', 'text']],
    'Événements associatifs' => ['events.association.image.alt' => ['Description alternative de la photo (ALT)', 'text']],
    'Bars & établissements festifs' => ['events.bar.image.alt' => ['Description alternative de la photo (ALT)', 'text']],
];

$imageSlots = [
    'Accueil' => ['home_hero' => ['home.hero.image', 'Photo principale de l’accueil']],
    'Prestations — DJ' => ['prestations_dj' => ['prestations.dj.image', 'Image de la prestation DJ']],
    'Prestations — DJ & Animateur' => ['prestations_animations' => ['prestations.animations.image', 'Image des animations']],
    'Prestations — Vin d’honneur' => ['prestations_cocktail' => ['prestations.cocktail.image', 'Image du vin d’honneur']],
    'Formule Essentiel' => ['formules_essentiel' => ['formules.essentiel.image', 'Image de la formule Essentiel']],
    'Formule Ambiance' => ['formules_ambiance' => ['formules.ambiance.image', 'Image de la formule Ambiance']],
    'Formule Expérience' => ['formules_experience' => ['formules.experience.image', 'Image de la formule Expérience']],
    'Pack Instant Magique' => ['signature_1' => ['formules.signature1.image', 'Image du Pack Instant Magique']],
    'Pack Instant Magique Signature' => ['signature_2' => ['formules.signature2.image', 'Image du Pack Instant Magique Signature']],
    'Mariages' => ['events_mariage' => ['events.mariage.image', 'Photo principale — Mariages']],
    'Anniversaires & soirées privées' => ['events_privee' => ['events.privee.image', 'Photo principale — Anniversaires & soirées privées']],
    'Soirées d’entreprise' => ['events_entreprise' => ['events.entreprise.image', 'Photo principale — Soirées d’entreprise']],
    'Événements associatifs' => ['events_association' => ['events.association.image', 'Photo principale — Événements associatifs']],
    'Bars & établissements festifs' => ['events_bar' => ['events.bar.image', 'Photo principale — Bars & établissements festifs']],
];

$legacyPositions = [
    'center' => [50, 50],
    'top' => [50, 0],
    'bottom' => [50, 100],
    'left' => [0, 50],
    'right' => [100, 50],
];

$pages = [
    'reseaux' => [
        'label' => 'Réseaux sociaux',
        'description' => 'Liens affichés sur toutes les pages du site. Laisse un champ vide pour masquer ce réseau.',
        'groups' => ['Réseaux sociaux'],
    ],
    'accueil' => [
        'label' => 'Accueil',
        'description' => 'Photo principale et textes d’introduction de la page d’accueil.',
        'groups' => ['Accueil'],
    ],
    'prestations' => [
        'label' => 'Prestations',
        'description' => 'Introduction et contenu des prestations DJ, animations et vin d’honneur.',
        'groups' => ['Prestations — introduction', 'Prestations — DJ', 'Prestations — DJ & Animateur', 'Prestations — Vin d’honneur'],
    ],
    'formules' => [
        'label' => 'Formules',
        'description' => 'Introduction et contenu des formules Essentiel, Ambiance et Expérience.',
        'groups' => ['Formules — introduction', 'Formule Essentiel', 'Formule Ambiance', 'Formule Expérience'],
    ],
    'evenements' => [
        'label' => 'Événements',
        'description' => 'Photos principales et descriptions alternatives des cinq pages événementielles.',
        'groups' => ['Mariages', 'Anniversaires & soirées privées', 'Soirées d’entreprise', 'Événements associatifs', 'Bars & établissements festifs'],
    ],
];

$page = (string)($_GET['page'] ?? $_POST['page'] ?? 'accueil');
if (!isset($pages[$page])) $page = 'accueil';
$visibleGroups = $pages[$page]['groups'];

function delete_content_image(?string $path): void
{
    if (!$path || !str_starts_with($path, 'uploads/contenu/')) return;
    $full = APP_ROOT . '/' . $path;
    if (is_file($full)) @unlink($full);
}

function store_content_image(array $file): string
{
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        throw new RuntimeException('Le téléversement de l’image a échoué.');
    }
    if (($file['size'] ?? 0) > 5 * 1024 * 1024) {
        throw new RuntimeException('L’image dépasse la taille maximale de 5 Mo.');
    }

    $tmp = (string)($file['tmp_name'] ?? '');
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($tmp) ?: '';
    $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    if (!isset($extensions[$mime]) || @getimagesize($tmp) === false) {
        throw new RuntimeException('Format non accepté. Utilise une image JPG, PNG ou WEBP.');
    }

    $dir = APP_ROOT . '/uploads/contenu';
    if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
        throw new RuntimeException('Impossible de créer le dossier des images.');
    }

    $filename = bin2hex(random_bytes(16)) . '.' . $extensions[$mime];
    if (!move_uploaded_file($tmp, $dir . '/' . $filename)) {
        throw new RuntimeException('Impossible d’enregistrer l’image.');
    }
    return 'uploads/contenu/' . $filename;
}

function clamp_percent($value, int $default = 50): int
{
    if ($value === null || $value === '' || !is_numeric($value)) return $default;
    return max(0, min(100, (int)$value));
}

function valid_social_link(string $key, string $url): bool
{
    if ($url === '') return true;
    $hosts = [
        'social.facebook' => ['facebook.com', 'fb.com', 'fb.me'],
        'social.instagram' => ['instagram.com'],
        'social.tiktok' => ['tiktok.com'],
        'social.discord' => ['discord.gg', 'discord.com'],
    ];
    if (strlen($url) > 2048 || !filter_var($url, FILTER_VALIDATE_URL)) return false;
    $parts = parse_url($url);
    if (!$parts || strtolower($parts['scheme'] ?? '') !== 'https' || isset($parts['user']) || isset($parts['pass']) || isset($parts['port'])) return false;
    $host = strtolower($parts['host'] ?? '');
    foreach ($hosts[$key] ?? [] as $allowed) {
        if ($host === $allowed || str_ends_with($host, '.' . $allowed)) return true;
    }
    return false;
}

$saved = false;
$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf($_POST['csrf'] ?? null);
    $posted = $_POST['content'] ?? [];
    $allowedKeys = [];
    foreach ($visibleGroups as $groupTitle) {
        foreach ($definitions[$groupTitle] ?? [] as $key => $_) $allowedKeys[] = $key;
    }

    $stmt = $pdo->prepare('INSERT INTO content(content_key,value,updated_at) VALUES(:k,:v,CURRENT_TIMESTAMP) ON CONFLICT(content_key) DO UPDATE SET value=excluded.value, updated_at=CURRENT_TIMESTAMP');
    try {
        if (!is_array($posted)) throw new RuntimeException('Contenu invalide.');
        if ($page === 'reseaux') {
            foreach ($allowedKeys as $key) {
                if (!isset($posted[$key]) || !is_string($posted[$key]) || !valid_social_link($key, trim($posted[$key]))) {
                    throw new RuntimeException('Vérifie le lien HTTPS de ' . $definitions['Réseaux sociaux'][$key][0] . '.');
                }
            }
            $pdo->beginTransaction();
        }
        foreach ($allowedKeys as $key) {
            if (array_key_exists($key, $posted)) {
                $stmt->execute([':k' => $key, ':v' => trim((string)$posted[$key])]);
            }
        }
        if ($page === 'reseaux') $pdo->commit();
        $current = site_content();
        foreach ($visibleGroups as $groupTitle) {
            foreach ($imageSlots[$groupTitle] ?? [] as $token => [$key, $label]) {
                $x = clamp_percent($_POST['image_x'][$token] ?? 50);
                $y = clamp_percent($_POST['image_y'][$token] ?? 50);
                $stmt->execute([':k' => $key . '.position_x', ':v' => (string)$x]);
                $stmt->execute([':k' => $key . '.position_y', ':v' => (string)$y]);
                $current[$key . '.position_x'] = (string)$x;
                $current[$key . '.position_y'] = (string)$y;

                if (!empty($_POST['remove_image'][$token])) {
                    delete_content_image($current[$key] ?? null);
                    $stmt->execute([':k' => $key, ':v' => '']);
                    $current[$key] = '';
                }

                if (isset($_FILES['images']['error'][$token]) && $_FILES['images']['error'][$token] !== UPLOAD_ERR_NO_FILE) {
                    $file = [
                        'name' => $_FILES['images']['name'][$token] ?? '',
                        'type' => $_FILES['images']['type'][$token] ?? '',
                        'tmp_name' => $_FILES['images']['tmp_name'][$token] ?? '',
                        'error' => $_FILES['images']['error'][$token],
                        'size' => $_FILES['images']['size'][$token] ?? 0,
                    ];
                    $newPath = store_content_image($file);
                    delete_content_image($current[$key] ?? null);
                    $stmt->execute([':k' => $key, ':v' => $newPath]);
                    $current[$key] = $newPath;
                }
            }
        }
        $saved = true;
    } catch (Throwable $e) {
        if ($page === 'reseaux' && $pdo->inTransaction()) $pdo->rollBack();
        $error = $e->getMessage();
    }
}

$content = site_content();
admin_header('Contenu du site', 'contenu');
?>
<?php if ($saved): ?><div class="flash flash--success"><?= $page === 'reseaux' ? 'Les liens des réseaux sociaux ont été enregistrés. Recharge le site pour voir les modifications.' : 'Le contenu, les images et leur cadrage précis ont été enregistrés. Recharge le site pour voir les modifications.' ?></div><?php endif; ?>
<?php if ($error): ?><div class="flash flash--error"><?= e($error) ?></div><?php endif; ?>

<nav class="content-page-nav" aria-label="Pages du contenu">
  <?php foreach ($pages as $slug => $meta): ?>
    <a href="contenu.php?page=<?= e($slug) ?>" class="content-page-nav__item <?= $page === $slug ? 'is-active' : '' ?>">
      <span><?= e($meta['label']) ?></span>
    </a>
  <?php endforeach; ?>
</nav>

<div class="content-page-heading">
  <div>
    <span class="content-page-heading__eyebrow">Page du site</span>
    <h2><?= e($pages[$page]['label']) ?></h2>
    <p><?= e($pages[$page]['description']) ?></p>
  </div>
  <?php if ($page !== 'evenements'): ?><a class="btn" href="../index.html" target="_blank" rel="noopener">Voir la page ↗</a><?php endif; ?>
</div>

<p class="content-help"><?= $page === 'reseaux' ? 'Utilise les liens complets en https://. Un champ vide masque le réseau correspondant.' : 'Modifie uniquement le contenu de cette page. Les images acceptées sont JPG, PNG et WEBP, jusqu’à 5 Mo. Les deux curseurs permettent d’ajuster précisément le cadrage.' ?></p>
<form method="post" enctype="multipart/form-data" class="admin-form">
  <input type="hidden" name="csrf" value="<?= e(csrf_token()) ?>">
  <input type="hidden" name="page" value="<?= e($page) ?>">
  <div class="content-groups">
    <?php foreach ($visibleGroups as $groupTitle): $fields = $definitions[$groupTitle] ?? []; ?>
      <section class="form-card">
        <h2><?= e($groupTitle) ?></h2>
        <?php $eventLinks = ['Mariages' => 'dj-mariage.html', 'Anniversaires & soirées privées' => 'dj-soiree-privee.html', 'Soirées d’entreprise' => 'dj-entreprise.html', 'Événements associatifs' => 'dj-association.html', 'Bars & établissements festifs' => 'dj-bar.html']; if ($page === 'evenements' && isset($eventLinks[$groupTitle])): ?><p><a class="btn" href="../<?= e($eventLinks[$groupTitle]) ?>" target="_blank" rel="noopener">Voir la page ↗</a></p><?php endif; ?>
        <?php if (!empty($imageSlots[$groupTitle])): ?>
          <div class="content-images">
            <?php foreach ($imageSlots[$groupTitle] as $token => [$imageKey, $imageLabel]):
              $currentImage = trim((string)($content[$imageKey] ?? ''));
              $previewImage = $currentImage ?: (str_starts_with($imageKey, 'events.') ? 'assets/img/hero-lukac.png' : '');
              $legacy = (string)($content[$imageKey . '.position'] ?? 'center');
              [$legacyX, $legacyY] = $legacyPositions[$legacy] ?? [50, 50];
              $currentX = clamp_percent($content[$imageKey . '.position_x'] ?? null, $legacyX);
              $currentY = clamp_percent($content[$imageKey . '.position_y'] ?? null, $legacyY);
            ?>
              <div class="content-image-editor" data-image-editor>
                <div class="content-image-editor__preview <?= $previewImage ? 'has-image' : '' ?>" data-image-preview<?= $previewImage ? ' style="background-image:url(../' . e($previewImage) . ');background-position:' . e((string)$currentX) . '% ' . e((string)$currentY) . '%"' : '' ?>>
                  <?php if (!$previewImage): ?><span>Aucune image personnalisée</span><?php endif; ?>
                </div>
                <div class="content-image-editor__controls">
                  <strong><?= e($imageLabel) ?></strong>
                  <?php if (!$currentImage && $previewImage): ?><small>Photo par défaut</small><?php endif; ?>
                  <label class="field"><span>Choisir / remplacer l’image</span><input type="file" name="images[<?= e($token) ?>]" accept="image/jpeg,image/png,image/webp"></label>
                  <label class="field">
                    <span>Position horizontale : <b data-x-value><?= e((string)$currentX) ?>%</b></span>
                    <input type="range" min="0" max="100" step="1" value="<?= e((string)$currentX) ?>" name="image_x[<?= e($token) ?>]" data-image-x>
                  </label>
                  <label class="field">
                    <span>Position verticale : <b data-y-value><?= e((string)$currentY) ?>%</b></span>
                    <input type="range" min="0" max="100" step="1" value="<?= e((string)$currentY) ?>" name="image_y[<?= e($token) ?>]" data-image-y>
                  </label>
                  <button class="btn" type="button" data-image-center>Recentrer l’image</button>
                  <?php if ($currentImage): ?><label class="content-image-remove"><input type="checkbox" name="remove_image[<?= e($token) ?>]" value="1"> <?= $page === 'evenements' ? 'Revenir à la photo par défaut' : 'Supprimer l’image actuelle' ?></label><?php endif; ?>
                </div>
              </div>
            <?php endforeach; ?>
          </div>
        <?php endif; ?>
        <div class="fields">
          <?php foreach ($fields as $key => [$label, $type]): ?>
            <div class="field <?= $type === 'textarea' ? 'field--full' : '' ?>">
              <label for="<?= e($key) ?>"><?= e($label) ?></label>
              <?php if ($type === 'textarea'): ?>
                <textarea id="<?= e($key) ?>" name="content[<?= e($key) ?>]"><?= e($content[$key] ?? '') ?></textarea>
              <?php else: ?>
                <input type="<?= $type === 'url' ? 'url' : 'text' ?>" id="<?= e($key) ?>" name="content[<?= e($key) ?>]" value="<?= e($content[$key] ?? '') ?>"<?= $type === 'url' ? ' maxlength="2048" placeholder="https://"' : '' ?>>
              <?php endif; ?>
            </div>
          <?php endforeach; ?>
        </div>
      </section>
    <?php endforeach; ?>
  </div>
  <div class="admin-actions admin-actions--sticky"><button class="btn btn--primary" type="submit">Enregistrer <?= e(strtolower($pages[$page]['label'])) ?></button></div>
</form>
<script>
document.querySelectorAll('[data-image-editor]').forEach((editor) => {
  const preview = editor.querySelector('[data-image-preview]');
  const x = editor.querySelector('[data-image-x]');
  const y = editor.querySelector('[data-image-y]');
  const xv = editor.querySelector('[data-x-value]');
  const yv = editor.querySelector('[data-y-value]');
  const center = editor.querySelector('[data-image-center]');
  const update = () => {
    if (preview) preview.style.backgroundPosition = `${x.value}% ${y.value}%`;
    if (xv) xv.textContent = `${x.value}%`;
    if (yv) yv.textContent = `${y.value}%`;
  };
  const file = editor.querySelector('input[type="file"]');
  let previewUrl = null;
  file?.addEventListener('change', () => {
    if (!file.files?.[0] || !preview) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(file.files[0]);
    preview.style.backgroundImage = 'url("' + previewUrl + '")';
    preview.classList.add('has-image');
    preview.querySelector('span')?.remove();
    update();
  });
  x?.addEventListener('input', update);
  y?.addEventListener('input', update);
  center?.addEventListener('click', () => { x.value = 50; y.value = 50; update(); });
});
</script>
<?php admin_footer(); ?>