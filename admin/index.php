<?php
require_once __DIR__ . '/_layout.php';
require_admin();

$pdo = db();

$new = (int) $pdo->query("SELECT COUNT(*) FROM quotes WHERE status='new'")->fetchColumn();
$accepted = (int) $pdo->query("SELECT COUNT(*) FROM quotes WHERE status='accepted'")->fetchColumn();
$pending = (int) $pdo->query("SELECT COUNT(*) FROM quotes WHERE status IN ('new','read','sent')")->fetchColumn();
$nextEvent = $pdo->query("
    SELECT
      COALESCE(q.name,p.client_name) AS name,
      COALESCE(q.event_type,p.event_type) AS event_type,
      COALESCE(q.event_date,p.event_date) AS event_date
    FROM prestations p
    LEFT JOIN quotes q ON q.id=p.source_quote_id
    WHERE (p.source_quote_id IS NULL OR q.status='accepted')
      AND COALESCE(q.event_date,p.event_date) IS NOT NULL
      AND COALESCE(q.event_date,p.event_date) >= date('now','localtime')
    ORDER BY COALESCE(q.event_date,p.event_date) ASC
    LIMIT 1
")->fetch();
// Vérification manuelle : les dates enregistrées ne prouvent pas le dernier échange réel.
$retentionReview = $pdo->query("SELECT q.id, q.name, q.status, q.event_type, MAX(q.created_at, COALESCE(NULLIF(q.updated_at,''), q.created_at), COALESCE(NULLIF(q.followed_up_at,''), q.created_at)) AS reference_at, EXISTS(SELECT 1 FROM prestations p WHERE p.source_quote_id=q.id) AS linked_prestation, EXISTS(SELECT 1 FROM commercial_quotes c WHERE c.source_quote_id=q.id) AS linked_quote FROM quotes q WHERE q.status IN ('new','read','sent','refused','contacted','quote_sent') AND date(MAX(q.created_at, COALESCE(NULLIF(q.updated_at,''),q.created_at), COALESCE(NULLIF(q.followed_up_at,''),q.created_at)), '+12 months') <= date('now','localtime','+30 days') ORDER BY reference_at ASC, q.id ASC")->fetchAll();
$quoteActions = $pdo->query("SELECT * FROM quotes WHERE status IN ('new','read','sent')")->fetchAll();

$now = time();
$actionMeta = static function (array $quote) use ($now): array {
    $createdAt = strtotime((string) ($quote['created_at'] ?? '')) ?: $now;

    if (($quote['status'] ?? '') === 'new') {
        return ['priority' => 0, 'due_at' => $createdAt, 'days_since' => 0, 'next_at' => null];
    }

    if (($quote['status'] ?? '') === 'read') {
        return ['priority' => 1, 'due_at' => $createdAt, 'days_since' => 0, 'next_at' => null];
    }

    $referenceDate = !empty($quote['followed_up_at'])
        ? $quote['followed_up_at']
        : (($quote['updated_at'] ?? '') ?: ($quote['created_at'] ?? ''));

    $referenceAt = strtotime((string) $referenceDate) ?: $createdAt;
    $nextAt = $referenceAt + (7 * 86400);
    $daysSince = max(0, (int) floor(($now - $referenceAt) / 86400));

    if ($now >= $nextAt) {
        return ['priority' => 2, 'due_at' => $nextAt, 'days_since' => $daysSince, 'next_at' => $nextAt];
    }

    return ['priority' => 4, 'due_at' => $nextAt, 'days_since' => $daysSince, 'next_at' => $nextAt];
};

$toProcess = [];
foreach ($quoteActions as $quote) {
    $meta = $actionMeta($quote);
    $toProcess[] = [
        'kind' => 'quote',
        'priority' => $meta['priority'],
        'due_at' => $meta['due_at'],
        'data' => $quote,
        'meta' => $meta,
    ];
}

$prestationActions = $pdo->query("
    SELECT
           p.id AS prestation_id,
           COALESCE(q.name,p.client_name) AS name,
           COALESCE(q.event_type,p.event_type) AS event_type,
           COALESCE(q.event_date,p.event_date) AS event_date,
           COALESCE(q.venue,p.venue) AS venue,
           p.final_contact_done, p.client_meeting_status, p.client_meeting_at
    FROM prestations p
    LEFT JOIN quotes q ON q.id=p.source_quote_id
    WHERE (p.source_quote_id IS NULL OR q.status='accepted')
      AND COALESCE(q.event_date,p.event_date) IS NOT NULL
      AND COALESCE(q.event_date,p.event_date) >= date('now','localtime')
      AND COALESCE(p.client_meeting_status,'todo') != 'done'
")->fetchAll();

foreach ($prestationActions as $prep) {
    $eventAt = strtotime((string)$prep['event_date']);
    if (!$eventAt) continue;

    $eventType = mb_strtolower(trim((string)($prep['event_type'] ?? '')), 'UTF-8');
    $isWedding = str_contains($eventType, 'mariage');
    $appointmentLeadDays = $isWedding ? 90 : 60;
    $appointmentDueAt = $eventAt - ($appointmentLeadDays * 86400);

    $meetingStatus = (string)($prep['client_meeting_status'] ?? 'todo');

    if ($meetingStatus === 'planned' && !empty($prep['client_meeting_at'])) {
        $meetingAt = strtotime((string)$prep['client_meeting_at']);
        if ($meetingAt && $meetingAt >= $now) {
            $toProcess[] = [
                'kind' => 'prestation',
                'priority' => 4,
                'due_at' => $meetingAt,
                'data' => $prep,
                'meta' => [
                    'event_at' => $eventAt,
                    'appointment_due_at' => $appointmentDueAt,
                    'meeting_at' => $meetingAt,
                    'meeting_status' => 'planned',
                ],
            ];
        }
    } elseif ($now >= $appointmentDueAt) {
        // Mariage : rendez-vous à prévoir 3 mois avant. Autres prestations : 2 mois avant.
        $toProcess[] = [
            'kind' => 'prestation',
            'priority' => 3,
            'due_at' => $appointmentDueAt,
            'data' => $prep,
            'meta' => [
                'event_at' => $eventAt,
                'appointment_due_at' => $appointmentDueAt,
                'meeting_at' => null,
                'meeting_status' => 'todo',
            ],
        ];
    }
}

usort($toProcess, static function (array $a, array $b): int {
    if ($a['priority'] !== $b['priority']) {
        return $a['priority'] <=> $b['priority'];
    }
    return $a['due_at'] <=> $b['due_at'];
});

$toProcess = array_slice($toProcess, 0, 5);

$todayVisitors = (int) $pdo->query("SELECT COUNT(*) FROM site_visitors WHERE visit_date = date('now','localtime')")->fetchColumn();
$yesterdayVisitors = (int) $pdo->query("SELECT COUNT(*) FROM site_visitors WHERE visit_date = date('now','localtime','-1 day')")->fetchColumn();
$last7Visitors = (int) $pdo->query("SELECT COUNT(*) FROM site_visitors WHERE visit_date >= date('now','localtime','-6 day')")->fetchColumn();
$last30Visitors = (int) $pdo->query("SELECT COUNT(*) FROM site_visitors WHERE visit_date >= date('now','localtime','-29 day')")->fetchColumn();

$calendarRows = $pdo->query("
    SELECT
           p.id AS prestation_id,
           COALESCE(q.name,p.client_name) AS name,
           COALESCE(q.event_type,p.event_type) AS event_type,
           COALESCE(q.event_date,p.event_date) AS event_date,
           COALESCE(q.venue,p.venue) AS venue,
           p.client_meeting_status, p.client_meeting_at
    FROM prestations p
    LEFT JOIN quotes q ON q.id=p.source_quote_id
    WHERE (p.source_quote_id IS NULL OR q.status='accepted')
      AND (
          COALESCE(q.event_date,p.event_date) IS NOT NULL
          OR (p.client_meeting_status='planned' AND p.client_meeting_at IS NOT NULL)
      )
    ORDER BY COALESCE(q.event_date,p.event_date) ASC
")->fetchAll();

$calendarEvents = [];
foreach ($calendarRows as $row) {
    if (!empty($row['event_date'])) {
        $calendarEvents[] = [
            'type' => 'prestation',
            'date' => $row['event_date'],
            'time' => null,
            'title' => $row['name'],
            'subtitle' => trim(($row['event_type'] ?: 'Prestation') . (!empty($row['venue']) ? ' · ' . $row['venue'] : '')),
            'href' => 'prestations.php?id=' . (int)$row['prestation_id'],
        ];
    }

    if (($row['client_meeting_status'] ?? '') === 'planned' && !empty($row['client_meeting_at'])) {
        $meetingAt = strtotime((string)$row['client_meeting_at']);
        if ($meetingAt) {
            $calendarEvents[] = [
                'type' => 'meeting',
                'date' => date('Y-m-d', $meetingAt),
                'time' => date('H:i', $meetingAt),
                'title' => $row['name'],
                'subtitle' => 'Rendez-vous client',
                'href' => 'prestations.php?id=' . (int)$row['prestation_id'],
            ];
        }
    }
}

$calendarJson = json_encode(
    $calendarEvents,
    JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
);

admin_header('Tableau de bord', 'dashboard');
?>
<style>
.dashboard-intro{display:flex;align-items:center;justify-content:space-between;gap:24px;margin:0 0 20px;padding:19px 22px;border:1px solid rgba(24,23,22,.09);border-radius:18px;background:#fff;box-shadow:0 10px 28px rgba(50,38,28,.035)}
.dashboard-intro__copy{max-width:700px}.dashboard-intro__eyebrow{display:block;margin-bottom:6px;color:#c93431;font-size:9px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}.dashboard-intro h2{margin:0 0 5px;font-size:24px;letter-spacing:-.035em}.dashboard-intro p{margin:0;color:#77706a;font-size:12px;line-height:1.5}
.dashboard-intro__actions{display:flex;gap:9px;flex-wrap:wrap;justify-content:flex-end}
.dashboard-calendar{margin:0 0 22px;border:1px solid rgba(255,255,255,.08);border-radius:20px;background:#111;overflow:hidden;box-shadow:0 14px 36px rgba(0,0,0,.1)}
.dashboard-calendar__head{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:18px 20px;border-bottom:1px solid rgba(255,255,255,.07)}
.dashboard-calendar__title span{display:block;margin-bottom:4px;color:#8b8b8b;font-size:9px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}.dashboard-calendar__title h2{margin:0;color:#f7f7f7;font-size:20px;letter-spacing:-.025em}
.dashboard-calendar__controls{display:flex;align-items:center;gap:7px}.calendar-nav{display:inline-flex;align-items:center;justify-content:center;min-width:36px;height:34px;padding:0 10px;border:1px solid rgba(255,255,255,.09);border-radius:10px;background:rgba(255,255,255,.035);color:#ddd;font:inherit;font-size:11px;cursor:pointer}.calendar-nav:hover{border-color:rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff}.calendar-nav--today{padding:0 12px}
.calendar-legend{display:flex;gap:14px;flex-wrap:wrap;padding:10px 20px;border-bottom:1px solid rgba(255,255,255,.06);color:#929292;font-size:9px}.calendar-legend span{display:inline-flex;align-items:center;gap:6px}.calendar-dot{width:7px;height:7px;border-radius:50%;background:#c93431}.calendar-dot--meeting{background:#8d8d8d}
.calendar-scroll{overflow-x:auto}.calendar-weekdays,.calendar-grid{min-width:720px;display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}.calendar-weekdays{border-bottom:1px solid rgba(255,255,255,.07)}.calendar-weekdays div{padding:9px 10px;color:#777;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.08em}
.calendar-day{min-height:112px;padding:9px;border-right:1px solid rgba(255,255,255,.055);border-bottom:1px solid rgba(255,255,255,.055);background:rgba(255,255,255,.008)}.calendar-day:nth-child(7n){border-right:0}.calendar-day.is-outside{background:rgba(255,255,255,.003)}.calendar-day.is-outside .calendar-day__num{color:#3d3d3d}.calendar-day.is-today{background:rgba(201,52,49,.045)}.calendar-day__num{display:flex;align-items:center;justify-content:center;width:24px;height:24px;margin-bottom:6px;border-radius:50%;color:#aaa;font-size:10px;font-weight:800}.calendar-day.is-today .calendar-day__num{background:#c93431;color:#fff}
.calendar-event{display:block;margin-top:5px;padding:6px 7px;border:1px solid rgba(201,52,49,.18);border-left:2px solid #c93431;border-radius:7px;background:rgba(201,52,49,.07);color:#eee;text-decoration:none;line-height:1.25}.calendar-event:hover{background:rgba(201,52,49,.12)}.calendar-event--meeting{border-color:rgba(255,255,255,.1);border-left-color:#929292;background:rgba(255,255,255,.045)}.calendar-event--meeting:hover{background:rgba(255,255,255,.075)}.calendar-event strong{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:9px}.calendar-event span{display:block;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#8d8d8d;font-size:8px}.calendar-empty{padding:18px 20px;color:#777;font-size:11px}
.dashboard-layout{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(300px,.75fr);gap:22px;align-items:start}
.dashboard-panel{background:#fff;border:1px solid rgba(24,23,22,.09);border-radius:20px;box-shadow:0 12px 34px rgba(50,38,28,.04);overflow:hidden}
.dashboard-panel__head{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:22px 22px 15px}.dashboard-panel__head h2{margin:0;font-size:21px}.dashboard-panel__head p{margin:4px 0 0;color:#85807a;font-size:11px}
.dashboard-side{display:grid;gap:18px}
.dashboard-watch{padding:20px 22px}
.dashboard-watch h2,.dashboard-visitors h2{margin:0 0 16px;font-size:18px}
.dashboard-watch__row{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:13px 0;border-bottom:1px solid rgba(24,23,22,.07)}
.dashboard-watch__row:last-child{border-bottom:0;padding-bottom:0}.dashboard-watch__row:first-of-type{padding-top:0}
.dashboard-watch__row span{color:#7c746e;font-size:11px}.dashboard-watch__row strong{font-size:20px;line-height:1;font-weight:800;letter-spacing:-.035em;text-align:right}
.dashboard-watch__alert{color:#c93431!important}
.dashboard-watch__row--event{align-items:flex-start}.dashboard-watch__event{display:flex;flex-direction:column;align-items:flex-end;gap:4px;max-width:58%;text-align:right}.dashboard-watch__event strong{font-size:16px;line-height:1.15}.dashboard-watch__event small{color:#8a817a;font-size:10px;line-height:1.35}
.dashboard-visitors{padding:20px 22px}.dashboard-visitors__grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.dashboard-visitor{padding:14px;border:1px solid rgba(24,23,22,.08);border-radius:14px;background:#faf8f5}.dashboard-visitor span{display:block;margin-bottom:5px;color:#7d766f;font-size:10px}.dashboard-visitor strong{font-size:24px;letter-spacing:-.04em}
.dashboard-shortcuts{padding:20px 22px}.dashboard-shortcuts h2{margin:0 0 14px;font-size:18px}.dashboard-shortcuts__list{display:grid;gap:8px}.dashboard-shortcuts__list a{display:flex;justify-content:space-between;align-items:center;padding:11px 13px;border:1px solid rgba(24,23,22,.08);border-radius:12px;background:#faf8f5;color:#26221f;text-decoration:none;font-size:12px;font-weight:700;transition:.18s}.dashboard-shortcuts__list a:hover{background:#fff;border-color:rgba(201,52,49,.22);transform:translateX(2px)}
.dashboard-todo{padding:0 18px 18px}.dashboard-todo__list{display:grid;gap:8px}.dashboard-todo__item{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px;align-items:center;padding:12px 14px;border:1px solid rgba(255,255,255,.07);border-radius:13px;background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,.018));transition:.18s ease}.dashboard-todo__item:hover{border-color:rgba(255,66,66,.18);background:linear-gradient(180deg,rgba(255,255,255,.055),rgba(255,255,255,.025));transform:translateY(-1px)}.dashboard-todo__main{min-width:0}.dashboard-todo__top{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-bottom:5px}.dashboard-todo__top strong{font-size:14px;color:#f7f7f7}.dashboard-todo__meta{display:flex;gap:7px 13px;flex-wrap:wrap;color:#8e8e8e;font-size:10px;line-height:1.4}.dashboard-todo__task{display:inline-flex;align-items:center;gap:6px;margin-top:8px;padding:6px 9px;border:1px solid rgba(255,255,255,.07);border-radius:9px;background:rgba(255,255,255,.025);color:#d8d8d8;font-size:10px;font-weight:700}.dashboard-todo__task--urgent{border-color:rgba(255,70,70,.18);background:rgba(255,70,70,.07);color:#ff7777}.dashboard-todo__task--wait{color:#aaa}.dashboard-todo__empty{padding:20px;border:1px dashed rgba(255,255,255,.09);border-radius:13px;color:#8d8d8d;font-size:12px;text-align:center;background:rgba(255,255,255,.02)}.dashboard-todo__action{white-space:nowrap;color:#cfcfcf}.dashboard-todo__action:hover{color:#fff}
.dashboard-panel .admin-table-wrap{border:0;border-radius:0;box-shadow:none;margin:0}.dashboard-panel table{margin:0}
@media(max-width:1050px){.dashboard-layout{grid-template-columns:1fr}.dashboard-side{grid-template-columns:1fr 1fr}.dashboard-shortcuts{grid-column:1/-1}}
@media(max-width:720px){.dashboard-calendar__head{align-items:flex-start;flex-direction:column}.dashboard-calendar__controls{width:100%;justify-content:space-between}.dashboard-intro{align-items:flex-start;flex-direction:column;padding:18px}.dashboard-intro__actions{justify-content:flex-start}.dashboard-side{grid-template-columns:1fr}.dashboard-shortcuts{grid-column:auto}.dashboard-visitors__grid{grid-template-columns:1fr 1fr}}
</style>

<section class="dashboard-intro">
  <div class="dashboard-intro__copy">
    <span class="dashboard-intro__eyebrow">Vue d’ensemble</span>
    <h2>Les informations utiles, sans surcharge.</h2>
    <p>Retrouve ici les demandes récentes, les éléments à traiter et un aperçu rapide de la fréquentation du site.</p>
  </div>
  <div class="dashboard-intro__actions">
    <a class="btn btn--primary" href="devis.php">Voir les demandes</a>
    <a class="btn" href="disponibilites.php">Gérer les disponibilités</a>
  </div>
</section>

<section class="dashboard-calendar" aria-label="Calendrier des rendez-vous et prestations">
  <div class="dashboard-calendar__head">
    <div class="dashboard-calendar__title">
      <span>Planning</span>
      <h2 id="calendar-month-label">Calendrier</h2>
    </div>
    <div class="dashboard-calendar__controls">
      <button class="calendar-nav" type="button" id="calendar-prev" aria-label="Mois précédent">←</button>
      <button class="calendar-nav calendar-nav--today" type="button" id="calendar-today">Aujourd’hui</button>
      <button class="calendar-nav" type="button" id="calendar-next" aria-label="Mois suivant">→</button>
    </div>
  </div>
  <div class="calendar-legend">
    <span><i class="calendar-dot" aria-hidden="true"></i>Prestation</span>
    <span><i class="calendar-dot calendar-dot--meeting" aria-hidden="true"></i>Rendez-vous client</span>
  </div>
  <div class="calendar-scroll">
    <div class="calendar-weekdays" aria-hidden="true">
      <div>Lun</div><div>Mar</div><div>Mer</div><div>Jeu</div><div>Ven</div><div>Sam</div><div>Dim</div>
    </div>
    <div class="calendar-grid" id="calendar-grid"></div>
  </div>
</section>

<div class="dashboard-layout">
  <section class="dashboard-panel">
    <div class="dashboard-panel__head">
      <div>
        <h2>À traiter</h2>
        <p>Classées selon la prochaine action à réaliser, de la plus urgente à la moins urgente.</p>
      </div>
      <a class="admin-link" href="devis.php">Toutes les demandes →</a>
    </div>
    <div class="dashboard-todo">
      <?php if (!$toProcess): ?>
        <div class="dashboard-todo__empty">Tout est à jour. Aucune demande en attente de traitement.</div>
      <?php else: ?>
        <div class="dashboard-todo__list">
          <?php foreach ($toProcess as $action): ?>
            <?php if ($action['kind'] === 'quote'): ?>
              <?php
                $quote = $action['data'];
                $taskLabel = '';
                $taskClass = '';
                $meta = $action['meta'];

                if ($quote['status'] === 'new') {
                    $taskLabel = 'À faire maintenant : lire la nouvelle demande';
                    $taskClass = 'dashboard-todo__task--urgent';
                } elseif ($quote['status'] === 'read') {
                    $taskLabel = 'À faire maintenant : préparer et envoyer le devis';
                    $taskClass = 'dashboard-todo__task--urgent';
                } elseif ($quote['status'] === 'sent') {
                    if ($meta['priority'] === 2) {
                        $lateDays = max(0, (int) floor(($now - $meta['next_at']) / 86400));
                        $taskLabel = $lateDays > 0
                            ? 'À faire : relancer le client · retard de ' . $lateDays . ' jour' . ($lateDays > 1 ? 's' : '')
                            : 'À faire aujourd’hui : relancer le client';
                        $taskClass = 'dashboard-todo__task--urgent';
                    } else {
                        if (!empty($quote['followed_up_at'])) {
                            $taskLabel = 'Relancé le ' . date('d/m/Y', strtotime($quote['followed_up_at'])) . ' · prochaine relance le ' . date('d/m/Y', $meta['next_at']);
                        } else {
                            $taskLabel = 'En attente du client · relance prévue le ' . date('d/m/Y', $meta['next_at']);
                        }
                        $taskClass = 'dashboard-todo__task--wait';
                    }
                }
              ?>
              <div class="dashboard-todo__item">
                <div class="dashboard-todo__main">
                  <div class="dashboard-todo__top">
                    <strong><?= e($quote['name']) ?></strong>
                    <span class="status status--<?= e($quote['status']) ?>"><?= e(quote_status_label($quote['status'])) ?></span>
                  </div>
                  <div class="dashboard-todo__meta">
                    <span><?= e($quote['event_type']) ?></span>
                    <span>Événement : <?= $quote['event_date'] ? e(date('d/m/Y', strtotime($quote['event_date']))) : 'à définir' ?></span>
                    <span>Reçue le <?= e(date('d/m/Y à H:i', strtotime($quote['created_at']))) ?></span>
                  </div>
                  <?php if ($taskLabel): ?>
                    <div class="dashboard-todo__task <?= e($taskClass) ?>"><?= e($taskLabel) ?></div>
                  <?php endif; ?>
                </div>
                <a class="admin-link dashboard-todo__action" href="devis.php?id=<?= (int) $quote['id'] ?>">Ouvrir →</a>
              </div>
            <?php else: ?>
              <?php
                $prep = $action['data'];
                $daysUntilEvent = max(0, (int)ceil(($action['meta']['event_at'] - $now) / 86400));
                $leadLabel = str_contains(mb_strtolower((string)$prep['event_type'], 'UTF-8'), 'mariage') ? '3 mois avant' : '2 mois avant';
                $meetingPlanned = ($action['meta']['meeting_status'] ?? 'todo') === 'planned';
                if ($meetingPlanned && !empty($action['meta']['meeting_at'])) {
                    $appointmentLabel = 'Rendez-vous prévu le ' . date('d/m/Y à H:i', $action['meta']['meeting_at']);
                    $appointmentClass = 'dashboard-todo__task--wait';
                } else {
                    $lateDays = max(0, (int)floor(($now - $action['meta']['appointment_due_at']) / 86400));
                    $appointmentLabel = $lateDays > 0
                        ? 'À faire : prendre rendez-vous / faire le point avec le client · échéance ' . $leadLabel . ' · retard de ' . $lateDays . ' jour' . ($lateDays > 1 ? 's' : '')
                        : 'À faire aujourd’hui : prendre rendez-vous / faire le point avec le client · échéance ' . $leadLabel;
                    $appointmentClass = 'dashboard-todo__task--urgent';
                }
              ?>
              <div class="dashboard-todo__item">
                <div class="dashboard-todo__main">
                  <div class="dashboard-todo__top">
                    <strong><?= e($prep['name']) ?></strong>
                    <span class="status status--accepted">Accepté</span>
                  </div>
                  <div class="dashboard-todo__meta">
                    <span><?= e($prep['event_type']) ?></span>
                    <span>Événement : <?= e(date('d/m/Y', strtotime($prep['event_date']))) ?></span>
                    <span><?= $daysUntilEvent ?> jour<?= $daysUntilEvent > 1 ? 's' : '' ?> avant la prestation</span>
                  </div>
                  <div class="dashboard-todo__task <?= e($appointmentClass) ?>"><?= e($appointmentLabel) ?></div>
                </div>
                <a class="admin-link dashboard-todo__action" href="prestations.php?id=<?= (int)$prep['prestation_id'] ?>">Ouvrir →</a>
              </div>
            <?php endif; ?>
          <?php endforeach; ?>
        </div>
      <?php endif; ?>
    </div>
  </section>

  <aside class="dashboard-side">
    <section class="dashboard-panel dashboard-watch">
      <h2>À surveiller</h2>
      <div class="dashboard-watch__row">
        <span>Nouvelles demandes</span>
        <strong class="<?= $new > 0 ? 'dashboard-watch__alert' : '' ?>"><?= $new ?></strong>
      </div>
      <div class="dashboard-watch__row">
        <span>Demandes en cours</span>
        <strong><?= $pending ?></strong>
      </div>
      <div class="dashboard-watch__row">
        <span>Devis acceptés</span>
        <strong><?= $accepted ?></strong>
      </div>
      <div class="dashboard-watch__row dashboard-watch__row--event">
        <span>Prochaine prestation acceptée</span>
        <?php if ($nextEvent): ?>
          <div class="dashboard-watch__event">
            <strong><?= e(date('d/m/Y', strtotime((string)$nextEvent['event_date']))) ?></strong>
            <small><?= e($nextEvent['name']) ?> · <?= e($nextEvent['event_type']) ?></small>
          </div>
        <?php else: ?>
          <strong>—</strong>
        <?php endif; ?>
      </div>
    </section>

    <section class="dashboard-panel dashboard-shortcuts">
      <h2>Données à vérifier</h2>
      <p style="font-size:12px;line-height:1.55;color:#77706a;margin:0 0 12px">Demandes non acceptées à contrôler avant les 12 mois (alerte 30 jours avant). Vérifie la date du dernier échange réel et les éventuelles obligations d’archivage. Aucune suppression automatique.</p>
      <?php if (!$retentionReview): ?>
        <p style="font-size:12px;color:#77706a;margin:0">Aucune demande à vérifier selon les dates enregistrées.</p>
      <?php else: ?>
        <div class="dashboard-shortcuts__list" style="max-height:360px;overflow:auto">
          <?php foreach ($retentionReview as $review): ?>
            <a href="devis.php?id=<?= (int)$review['id'] ?>">
              <span><strong><?= e($review['name']) ?></strong><br>
                <small><?= e(quote_status_label($review['status'])) ?> · dernière activité enregistrée : <?= e(date('d/m/Y', strtotime($review['reference_at']))) ?></small>
                <?php if ($review['linked_prestation'] || $review['linked_quote']): ?>
                  <br><small style="color:#c93431">Dossier lié : ne pas supprimer sans vérification des documents associés.</small>
                <?php endif; ?>
              </span><span>→</span>
            </a>
          <?php endforeach; ?>
        </div>
      <?php endif; ?>
    </section>

    <section class="dashboard-panel dashboard-visitors">
      <h2>Visiteurs du site</h2>
      <div class="dashboard-visitors__grid">
        <div class="dashboard-visitor"><span>Aujourd’hui</span><strong><?= $todayVisitors ?></strong></div>
        <div class="dashboard-visitor"><span>Hier</span><strong><?= $yesterdayVisitors ?></strong></div>
        <div class="dashboard-visitor"><span>7 jours</span><strong><?= $last7Visitors ?></strong></div>
        <div class="dashboard-visitor"><span>30 jours</span><strong><?= $last30Visitors ?></strong></div>
      </div>
    </section>

    <section class="dashboard-panel dashboard-shortcuts">
      <h2>Accès rapides</h2>
      <div class="dashboard-shortcuts__list">
        <a href="prestations.php"><span>Prestations à venir</span><span>→</span></a>
        <a href="disponibilites.php"><span>Disponibilités</span><span>→</span></a>
        <a href="avis.php"><span>Avis clients</span><span>→</span></a>
        <a href="options.php"><span>Options</span><span>→</span></a>
      </div>
    </section>
  </aside>
</div>

<script>
(() => {
  const events = <?= $calendarJson ?: '[]' ?>;
  const grid = document.getElementById('calendar-grid');
  const label = document.getElementById('calendar-month-label');
  const prev = document.getElementById('calendar-prev');
  const next = document.getElementById('calendar-next');
  const todayButton = document.getElementById('calendar-today');
  if (!grid || !label || !prev || !next || !todayButton) return;

  const monthNames = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
  const today = new Date();
  today.setHours(0,0,0,0);
  let current = new Date(today.getFullYear(), today.getMonth(), 1);

  const pad = value => String(value).padStart(2, '0');
  const keyFor = date => date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());

  const grouped = events.reduce((acc, event) => {
    if (!acc[event.date]) acc[event.date] = [];
    acc[event.date].push(event);
    return acc;
  }, {});

  Object.values(grouped).forEach(dayEvents => {
    dayEvents.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'meeting' ? -1 : 1;
      return String(a.time || '').localeCompare(String(b.time || ''));
    });
  });

  const render = () => {
    label.textContent = monthNames[current.getMonth()] + ' ' + current.getFullYear();
    grid.innerHTML = '';

    const first = new Date(current.getFullYear(), current.getMonth(), 1);
    const mondayIndex = (first.getDay() + 6) % 7;
    const start = new Date(first);
    start.setDate(first.getDate() - mondayIndex);

    for (let i = 0; i < 42; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      const key = keyFor(date);
      const cell = document.createElement('div');
      cell.className = 'calendar-day';
      if (date.getMonth() !== current.getMonth()) cell.classList.add('is-outside');
      if (date.getTime() === today.getTime()) cell.classList.add('is-today');

      const num = document.createElement('div');
      num.className = 'calendar-day__num';
      num.textContent = date.getDate();
      cell.appendChild(num);

      (grouped[key] || []).forEach(event => {
        const link = document.createElement('a');
        link.className = 'calendar-event' + (event.type === 'meeting' ? ' calendar-event--meeting' : '');
        link.href = event.href;

        const strong = document.createElement('strong');
        strong.textContent = (event.time ? event.time + ' · ' : '') + event.title;
        const span = document.createElement('span');
        span.textContent = event.subtitle || '';
        link.append(strong, span);
        cell.appendChild(link);
      });

      grid.appendChild(cell);
    }
  };

  prev.addEventListener('click', () => {
    current = new Date(current.getFullYear(), current.getMonth() - 1, 1);
    render();
  });
  next.addEventListener('click', () => {
    current = new Date(current.getFullYear(), current.getMonth() + 1, 1);
    render();
  });
  todayButton.addEventListener('click', () => {
    current = new Date(today.getFullYear(), today.getMonth(), 1);
    render();
  });

  render();
})();
</script>

<?php admin_footer(); ?>
