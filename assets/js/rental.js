(() => {
  const cards = [...document.querySelectorAll('[data-rental-card]')];
  if (!cards.length) return;
  const isDetail = cards.some(card => card.hasAttribute('data-rental-detail'));
  const status = document.getElementById('rental-status');
  const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/gi, '').toLowerCase();
  const percent = value => value == null || value === '' || !Number.isFinite(Number(value)) ? 50 : Math.max(0, Math.min(100, Number(value)));
  const safeImage = path => typeof path === 'string' && /^(?:uploads\/contenu\/|assets\/img\/)[a-zA-Z0-9_-]+\.(?:png|jpe?g|webp)$/i.test(path);
  const setStatus = (message) => { status.textContent = message; status.hidden = !message; };
  fetch('api/site-data.php', { credentials: 'same-origin', cache: 'no-store' }).then(response => {
    if (!response.ok) throw new Error('Catalogue unavailable');
    return response.json();
  }).then(data => {
    const content = data.content;
    if (!content || typeof content !== 'object') throw new Error('Catalogue unavailable');
    let options = [];
    try { const parsed = JSON.parse(content['options.dynamic'] || '[]'); if (Array.isArray(parsed)) options = parsed; } catch (_) {}
    document.querySelectorAll('[data-rental-text]').forEach(element => {
      const value = content[element.dataset.rentalText];
      if (typeof value === 'string' && value.trim()) element.textContent = value.trim();
    });
    let count = 0;
    cards.forEach(card => {
      const slug = card.dataset.rentalCard;
      if (String(content['rental.' + slug + '.published'] ?? '1') !== '1') return;
      const key = 'rental.' + slug + '.image';
      const fallback = options.find(option => option && normalize(option.title) === (slug === 'audio' ? 'livredoraudio' : 'photobooth') && safeImage(option.image));
      const custom = safeImage(content[key]);
      const path = custom ? content[key] : fallback?.image;
      const frame = card.querySelector('[data-rental-image]');
      if (path) {
        const image = new Image();
        image.alt = card.querySelector('h1, h2').textContent.trim();
        image.decoding = 'async';
        image.style.objectPosition = percent(custom ? content[key + '.position_x'] : fallback.x) + '% ' + percent(custom ? content[key + '.position_y'] : fallback.y) + '%';
        image.addEventListener('load', () => { frame.append(image); frame.classList.add('has-photo'); });
        image.src = path;
      }
      card.hidden = false;
      count++;
    });
    if (location.hash === '#devis-location') requestAnimationFrame(() => document.getElementById('devis-location')?.scrollIntoView());
    setStatus(count ? '' : (isDetail ? 'Cet article n’est pas actuellement présenté. Contactez-nous pour votre projet.' : 'Aucun article n’est actuellement présenté. Contactez-nous pour votre projet.'));
  }).catch(() => { setStatus(isDetail ? 'Cette fiche est momentanément indisponible. Contactez-nous pour votre projet.' : 'Le catalogue est momentanément indisponible. Contactez-nous pour votre projet.'); });
  fetch('api/visit.php', { method: 'POST', credentials: 'same-origin', cache: 'no-store', keepalive: true }).catch(() => {});
})();
