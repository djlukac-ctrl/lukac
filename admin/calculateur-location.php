<?php
require_once __DIR__ . '/_layout.php';
require_admin();
header('Cache-Control: no-store');

// Only fixed IGN endpoints are called; no customer details are saved.
function rental_ign(string $path, array $params): array {
    $url = 'https://data.geopf.fr/' . $path . '?' . http_build_query($params, '', '&', PHP_QUERY_RFC3986);
    $context = stream_context_create(['http' => [
        'timeout' => 8, 'follow_location' => 0,
        'header' => "Accept: application/json\r\nUser-Agent: LukaC-Location/1.0\r\n",
    ]]);
    $raw = @file_get_contents($url, false, $context, 0, 2000000);
    $data = $raw === false ? null : json_decode($raw, true);
    if (!is_array($data)) throw new RuntimeException('Service indisponible');
    return $data;
}
function rental_points(string $query): array {
    $data = rental_ign('geocodage/search', ['q' => $query, 'limit' => 5, 'index' => 'address']);
    $points = [];
    foreach (($data['features'] ?? []) as $feature) {
        $coords = $feature['geometry']['coordinates'] ?? [];
        $label = $feature['properties']['label'] ?? '';
        if (is_string($label) && $label !== '' && count($coords) >= 2 && is_numeric($coords[0]) && is_numeric($coords[1])
            && abs((float)$coords[0]) <= 180 && abs((float)$coords[1]) <= 90) {
            $points[] = ['label' => $label, 'lon' => (float)$coords[0], 'lat' => (float)$coords[1]];
        }
    }
    return $points;
}
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf(is_string($_POST['csrf'] ?? null) ? $_POST['csrf'] : null);
    header('Content-Type: application/json; charset=utf-8');
    $reply = [];
    try {
        $action = $_POST['action'] ?? '';
        if ($action === 'search') {
            $query = is_string($_POST['query'] ?? null) ? trim($_POST['query']) : '';
            if (strlen($query) < 3 || strlen($query) > 250) throw new InvalidArgumentException('Adresse invalide.');
            $reply = ['points' => rental_points($query)];
        } elseif ($action === 'route') {
            $lon = filter_var($_POST['lon'] ?? '', FILTER_VALIDATE_FLOAT);
            $lat = filter_var($_POST['lat'] ?? '', FILTER_VALIDATE_FLOAT);
            if ($lon === false || $lat === false || abs($lon) > 180 || abs($lat) > 90) throw new InvalidArgumentException('Coordonnées invalides.');
            $origin = rental_points('65 rue de Verdun 52290 Éclaron-Braucourt-Sainte-Livière')[0] ?? null;
            if (!$origin) throw new RuntimeException('Départ introuvable');
            $route = rental_ign('navigation/itineraire', [
                'resource' => 'bdtopo-osrm', 'profile' => 'car', 'optimization' => 'fastest',
                'start' => $origin['lon'] . ',' . $origin['lat'], 'end' => $lon . ',' . $lat,
                'distanceUnit' => 'meter', 'getSteps' => 'false', 'getBbox' => 'false',
            ]);
            $distance = $route['distance'] ?? null;
            if (!is_numeric($distance) || !is_finite((float)$distance) || $distance < 0 || $distance > 2000000 || ($route['distanceUnit'] ?? 'meter') !== 'meter') throw new RuntimeException('Distance indisponible');
            $reply = ['km' => round((float)$distance / 1000, 1), 'origin' => $origin['label']];
        } else {
            throw new InvalidArgumentException('Action inconnue.');
        }
    } catch (Throwable $error) {
        http_response_code(400);
        $reply = ['error' => $error instanceof InvalidArgumentException ? $error->getMessage() : 'Le service IGN ne répond pas. Renseigne la distance routière manuellement.'];
    }
    echo json_encode($reply, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
admin_header('Calculateur de location', 'calculateur-location');
?>
<style>
.rent-calc{max-width:1260px;color:var(--text);font-size:14px}
.rent-calc *{box-sizing:border-box}
.rent-calc [hidden]{display:none!important}
.rent-calc p{line-height:1.55;margin:0;color:var(--muted)}
.rent-intro{margin:0 0 20px!important}
.rent-grid{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:20px;align-items:start}
.rent-stack{display:grid;gap:16px;min-width:0}
.rent-card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:24px;box-shadow:var(--admin-shadow)}
.rent-card h2{font:italic 800 29px/1.1 'Barlow Condensed','Arial Narrow',Arial,sans-serif;text-transform:uppercase;margin:0 0 18px;color:var(--text)}
.rent-choices{display:grid;gap:9px}
.rent-choice{display:flex;align-items:center;gap:12px;padding:14px;border:1px solid var(--line);border-radius:10px;cursor:pointer}
.rent-choice:has(input:checked){border-color:#e60020;background:#fff3f4}
.rent-choice input{width:18px;height:18px;flex:0 0 auto;margin:0}
.rent-choice strong{margin-left:auto;white-space:nowrap}
.rent-subtitle{display:block;font-weight:700;margin:16px 0 8px}
.rent-inline{display:flex;gap:8px;align-items:stretch}
.rent-inline input{flex:1;min-width:0}
.rent-calc input:not([type=radio]):not([type=checkbox]),.rent-calc select,.rent-calc textarea{padding:10px 12px;width:100%;font:inherit;border:1px solid var(--line);border-radius:8px}
.rent-help{font-size:12px!important;margin-top:8px!important}
.rent-status{margin:10px 0!important;min-height:1.5em}
.rent-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:18px 0 0}
.rent-metrics div{background:#f8f8f9;border:1px solid var(--line);border-radius:9px;padding:12px}
.rent-metrics span{display:block;font-size:12px;color:var(--muted)}
.rent-metrics strong{display:block;font-size:19px;margin-top:5px;font-variant-numeric:tabular-nums}
.rent-lines{margin:0}
.rent-lines div{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}
.rent-lines dt{color:var(--muted)}
.rent-lines dd{margin:0;font-weight:750;white-space:nowrap;font-variant-numeric:tabular-nums}
.rent-total{background:#fff1f3;border:1px solid #f4cbd0;border-radius:12px;padding:17px;margin:16px 0;color:#b5001a}
.rent-total strong{display:block;font-size:36px;font-weight:850;font-variant-numeric:tabular-nums}
.rent-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.rent-calc .btn{cursor:pointer;white-space:normal}
.rent-calc textarea{margin-top:12px;min-height:150px;resize:vertical}
@media(max-width:1000px){.rent-grid{grid-template-columns:1fr}}
@media(max-width:520px){.rent-card{padding:16px}.rent-inline{flex-direction:column}.rent-metrics{grid-template-columns:1fr}.rent-choice{padding:10px}.rent-total strong{font-size:30px}}
</style>
<div class="rent-calc" id="rental-calculator" data-csrf="<?= e(csrf_token()) ?>">
  <p class="rent-intro">Prépare un devis de location autonome de 24 h, puis reporte les montants dans DJENESIS. Aucun devis ni aucune réservation n’est créé automatiquement.</p>
  <div class="rent-grid">
    <div class="rent-stack">
      <section class="rent-card">
        <h2>Matériel souhaité</h2>
        <div class="rent-choices" role="group" aria-label="Photobooth">
          <label class="rent-choice"><input type="radio" name="booth" value="0" checked> Sans photobooth</label>
          <label class="rent-choice"><input type="radio" name="booth" value="26900"> Photobooth – 150 tirages <strong>269 €</strong></label>
          <label class="rent-choice"><input type="radio" name="booth" value="29900"> Photobooth – 300 tirages <strong>299 €</strong></label>
        </div>
        <label class="rent-choice" style="margin-top:12px"><input type="checkbox" id="audio"> Livre d’or audio <strong>59 €</strong></label>
        <p class="rent-help">Montage et démontage : 20 % du photobooth uniquement. Aucun frais de montage pour le livre d’or audio.</p>
      </section>
      <section class="rent-card">
        <h2>Déplacement</h2>
        <p>Départ : Éclaron · 15 km offerts par trajet simple · 1 €/km supplémentaire.</p>
        <label class="rent-subtitle" for="destination">Lieu de l’événement (adresse ou commune)</label>
        <div class="rent-inline"><input id="destination" maxlength="250" placeholder="Ex. salle des fêtes, 52100 Saint-Dizier" autocomplete="off"><button type="button" class="btn" id="search-route">Rechercher</button></div>
        <p class="rent-help">La recherche transmet le lieu à l’IGN pour estimer l’itinéraire. N’indique pas de nom de client. Le calculateur ne conserve pas l’adresse.</p>
        <div id="route-results" hidden>
          <label class="rent-subtitle" for="route-choice">Confirme le lieu trouvé</label>
          <select id="route-choice"></select>
          <div class="rent-actions"><button type="button" class="btn btn--primary" id="calculate-route">Calculer la distance</button></div>
        </div>
        <p role="status" aria-live="polite" class="rent-status" id="route-status"></p>
        <label class="rent-subtitle" for="distance">Distance routière aller simple (km)</label>
        <input id="distance" type="number" min="0" max="2000" step="0.1" inputmode="decimal" placeholder="À renseigner ou calculer">
        <p class="rent-help">Livraison et récupération : deux allers-retours (4 trajets). Si deux appareils sont livrés ensemble, le déplacement n’est facturé qu’une fois. Distance modifiable à la main.</p>
        <div class="rent-metrics">
          <div><span>Km parcourus</span><strong id="km-total">—</strong></div>
          <div><span>Km offerts</span><strong id="km-free">—</strong></div>
          <div><span>Km facturés</span><strong id="km-paid">—</strong></div>
        </div>
      </section>
    </div>
    <section class="rent-card">
      <h2>Récapitulatif du devis</h2>
      <dl class="rent-lines">
        <div><dt>Photobooth</dt><dd id="out-booth">—</dd></div>
        <div><dt>Livre d’or audio</dt><dd id="out-audio">—</dd></div>
        <div><dt>Montage / démontage</dt><dd id="out-setup">—</dd></div>
        <div><dt>Frais de déplacement</dt><dd id="out-travel">—</dd></div>
      </dl>
      <div class="rent-total"><span>Total de la location</span><strong id="out-total">—</strong></div>
      <dl class="rent-lines">
        <div><dt>Acompte (30 %)</dt><dd id="out-deposit">—</dd></div>
        <div><dt>Solde (70 %)</dt><dd id="out-balance">—</dd></div>
        <div><dt>Caution par chèque (hors total)</dt><dd id="out-security">—</dd></div>
      </dl>
      <p class="rent-help">Acompte et solde par virement. Solde au plus tard le jour de l’événement.</p>
      <p class="rent-status" role="status" id="calc-status"></p>
      <div class="rent-actions"><button type="button" class="btn btn--primary" id="copy-summary" disabled>Copier pour DJENESIS</button><button type="button" class="btn" id="reset-calc">Réinitialiser</button></div>
      <textarea id="copy-fallback" readonly aria-label="Récapitulatif à copier" hidden></textarea>
      <p class="rent-help" role="status" id="copy-status"></p>
    </section>
  </div>
</div>
<script>
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = $('rental-calculator');
  const money = c => (c / 100).toLocaleString('fr-FR', {style:'currency',currency:'EUR'});
  const fmtKm = n => (n / 10).toLocaleString('fr-FR', {maximumFractionDigits:1}) + ' km';
  function calculate(booth, audio, km10) {
    const setup = Math.round(booth * 20 / 100);
    const travel = Math.max(0, km10 - 150) * 4 * 10;
    const total = booth + audio + setup + travel;
    const deposit = Math.round(total * 30 / 100);
    return {setup, travel, total, deposit, balance: total - deposit, security: (booth ? 100000 : 0) + (audio ? 15000 : 0), kmTotal:km10*4, kmFree:Math.min(km10,150)*4, kmPaid:Math.max(0,km10-150)*4};
  }
  let summary = '', candidates = [], generation = 0, busy = false;
  function refresh() {
    const booth = Number(root.querySelector('input[name="booth"]:checked').value);
    const audio = $('audio').checked ? 5900 : 0;
    const field = $('distance');
    const valid = field.value !== '' && field.validity.valid && Number.isFinite(field.valueAsNumber);
    const km10 = valid ? Math.round(field.valueAsNumber * 10) : 0;
    const r = calculate(booth, audio, km10);
    const selected = booth > 0 || audio > 0;
    const ready = selected && valid && !busy;
    $('out-booth').textContent = money(booth);
    $('out-audio').textContent = money(audio);
    $('out-setup').textContent = money(r.setup);
    $('out-travel').textContent = valid ? money(r.travel) : '—';
    $('out-security').textContent = selected ? money(r.security) : '—';
    for (const [id,value] of [['out-total',r.total],['out-deposit',r.deposit],['out-balance',r.balance]]) $(id).textContent = ready ? money(value) : '—';
    for (const [id,value] of [['km-total',r.kmTotal],['km-free',r.kmFree],['km-paid',r.kmPaid]]) $(id).textContent = valid ? fmtKm(value) : '—';
    $('calc-status').textContent = busy ? 'Calcul de l’itinéraire en cours…' : !selected ? 'Sélectionne au moins un appareil.' : !valid ? 'Renseigne la distance pour obtenir le total.' : '';
    summary = ready ? [
      'Location de matériel – 24 h',
      ...(booth ? ['Photobooth – ' + (booth === 26900 ? '150' : '300') + ' tirages : ' + money(booth), 'Montage / démontage (20 %) : ' + money(r.setup)] : []),
      ...(audio ? ['Livre d’or audio : ' + money(audio)] : []),
      'Déplacement : ' + fmtKm(km10) + ' aller simple, 4 trajets, ' + fmtKm(r.kmPaid) + ' facturés à 1 €/km : ' + money(r.travel),
      'Total : ' + money(r.total), 'Acompte 30 % : ' + money(r.deposit), 'Solde : ' + money(r.balance), 'Caution par chèque (hors total) : ' + money(r.security)
    ].join('\n') : '';
    $('copy-summary').disabled = !ready;
    $('copy-fallback').hidden = true;
    $('copy-status').textContent = '';
  }
  function invalidate(clearDistance) {
    generation++;
    busy = false;
    candidates = [];
    $('route-results').hidden = true;
    $('route-status').textContent = '';
    $('search-route').disabled = false;
    $('calculate-route').disabled = false;
    if (clearDistance) $('distance').value = '';
    refresh();
  }
  async function request(values) {
    const body = new URLSearchParams({csrf:root.dataset.csrf,...values});
    const response = await fetch('calculateur-location.php', {method:'POST',body,credentials:'same-origin',cache:'no-store'});
    if (response.redirected) throw new Error('Session expirée. Recharge la page.');
    const data = await response.json().catch(() => { throw new Error('Service indisponible. Saisis la distance manuellement.'); });
    if (!response.ok || data.error) throw new Error(data.error || 'Service indisponible.');
    return data;
  }
  $('destination').addEventListener('input', () => invalidate(true));
  $('distance').addEventListener('input', () => invalidate(false));
  root.querySelectorAll('input[name="booth"], #audio').forEach(el => el.addEventListener('change', refresh));
  $('search-route').addEventListener('click', async () => {
    const query = $('destination').value.trim();
    if (query.length < 3) { $('route-status').textContent = 'Saisis une adresse ou une commune.'; return; }
    invalidate(true);
    const token = generation;
    busy = true; refresh(); $('search-route').disabled = true;
    $('route-status').textContent = 'Recherche des lieux…';
    try {
      const result = await request({action:'search',query});
      if (token !== generation) return;
      candidates = result.points || [];
      if (!candidates.length) { $('route-status').textContent = 'Aucun lieu trouvé. Précise l’adresse ou saisis la distance.'; return; }
      const select = $('route-choice');
      select.replaceChildren(new Option('Choisir un résultat', ''));
      candidates.forEach((point,i) => select.add(new Option(point.label,String(i))));
      $('route-results').hidden = false;
      $('route-status').textContent = 'Sélectionne le résultat correspondant à l’événement.';
    } catch (error) { if (token === generation) $('route-status').textContent = error.message; }
    finally { if (token === generation) { busy = false; $('search-route').disabled = false; refresh(); } }
  });
  $('route-choice').addEventListener('change', () => {
    generation++; busy = false; $('search-route').disabled = false; $('calculate-route').disabled = false; $('distance').value = ''; $('route-status').textContent = ''; refresh();
  });
  $('calculate-route').addEventListener('click', async () => {
    const choice = $('route-choice').value;
    if (choice === '' || !candidates[Number(choice)]) { $('route-status').textContent = 'Choisis d’abord un lieu.'; return; }
    const point = candidates[Number(choice)];
    const token = ++generation;
    busy = true; $('distance').value = ''; refresh(); $('calculate-route').disabled = true; $('search-route').disabled = true;
    $('route-status').textContent = 'Calcul de l’itinéraire routier…';
    try {
      const result = await request({action:'route',lon:String(point.lon),lat:String(point.lat)});
      if (token !== generation) return;
      if (!Number.isFinite(result.km) || result.km < 0 || result.km > 2000) throw new Error('Distance indisponible.');
      $('distance').value = result.km.toFixed(1);
      $('route-status').textContent = 'Estimation IGN : ' + result.origin + ' → ' + point.label + '. Vérifie la distance avant de facturer.';
    } catch (error) { if (token === generation) $('route-status').textContent = error.message; }
    finally { if (token === generation) { busy = false; $('calculate-route').disabled = false; $('search-route').disabled = false; refresh(); } }
  });
  $('copy-summary').addEventListener('click', async () => {
    if (!summary) return;
    try { await navigator.clipboard.writeText(summary); $('copy-status').textContent = 'Récapitulatif copié.'; }
    catch (_) { const area = $('copy-fallback'); area.value = summary; area.hidden = false; area.focus(); area.select(); $('copy-status').textContent = 'Copie le texte sélectionné.'; }
  });
  $('reset-calc').addEventListener('click', () => {
    root.querySelector('input[name="booth"][value="0"]').checked = true;
    $('audio').checked = false; $('destination').value = ''; invalidate(true);
  });
  refresh();
})();
</script>
<?php admin_footer(); ?>
