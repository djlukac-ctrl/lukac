(() => {
  const form = document.getElementById('rental-quote-form');
  if (!form) return;
  const fields = document.getElementById('rental-quote-fields');
  const status = document.getElementById('rental-quote-status');
  const camera = form.elements.photobooth;
  const audio = form.elements.audio;
  const prints = form.elements.prints;
  const printsField = document.getElementById('rental-prints-field');
  const button = form.querySelector('button[type="submit"]');
  const buttonLabel = button.textContent;
  const preview = location.hostname === 'preview.lukac.fr';
  const requestedItem = new URLSearchParams(location.search).get('materiel');
  let busy = false;

  function message(text, type = '') {
    status.textContent = text;
    status.className = type ? 'is-' + type : '';
    status.hidden = !text;
  }

  function updatePrints() {
    const active = camera.checked && !camera.disabled;
    printsField.hidden = !active;
    prints.disabled = !active;
    prints.required = active;
    if (!active) prints.value = '';
  }
  camera.addEventListener('change', updatePrints);

  function setItems(items) {
    for (const [slug, input] of [['photobooth',camera],['audio',audio]]) {
      const shown = items[slug] === true;
      input.closest('[data-quote-equipment]').hidden = !shown;
      input.disabled = !shown;
      if (!shown) input.checked = false;
    }
    updatePrints();
    return !camera.disabled || !audio.disabled;
  }

  async function loadConfig() {
    const response = await fetch('api/rental-quote.php', { credentials: 'same-origin', cache: 'no-store' });
    const data = await response.json();
    if (!response.ok || !data.csrf || !data.items) throw new Error('Form unavailable');
    form.elements.csrf.value = data.csrf;
    form.elements.event_date.min = data.today;
    return data.items;
  }

  async function init() {
    try {
      let items;
      if (preview) {
        const response = await fetch('api/site-data.php', { credentials: 'same-origin', cache: 'no-store' });
        if (!response.ok) throw new Error('Form unavailable');
        const {content} = await response.json();
        if (!content) throw new Error('Form unavailable');
        items = {photobooth: String(content['rental.photobooth.published'] ?? '1') === '1', audio: String(content['rental.audio.published'] ?? '1') === '1'};
      } else {
        items = await loadConfig();
      }
      if (!setItems(items)) {
        message('Aucun matériel n’est actuellement proposé à la location.');
        return;
      }
      if (requestedItem === 'photobooth' && !camera.disabled) camera.checked = true;
      if (requestedItem === 'audio' && !audio.disabled) audio.checked = true;
      fields.disabled = false;
      updatePrints();
      message(preview ? 'Prévisualisation : aucune demande ne sera transmise.' : '');
    } catch (_) {
      message('Le formulaire est momentanément indisponible. Vous pouvez me contacter directement.', 'error');
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || fields.disabled) return;
    if (!camera.checked && !audio.checked) {
      message('Sélectionnez au moins un matériel.', 'error');
      status.scrollIntoView({block:'center'});
      return;
    }
    if (!form.reportValidity()) return;
    if (preview) {
      message('Prévisualisation : aucune demande n’a été envoyée.', 'error');
      return;
    }
    busy = true;
    button.disabled = true;
    button.textContent = 'Envoi en cours…';
    message('');
    try {
      const send = () => fetch(form.action, {method:'POST', body:new FormData(form), credentials:'same-origin', cache:'no-store'});
      let response = await send();
      if (response.status === 403) {
        const wasCamera = camera.checked, wasAudio = audio.checked;
        if (!setItems(await loadConfig()) || camera.checked !== wasCamera || audio.checked !== wasAudio || (!camera.checked && !audio.checked)) {
          message('Le matériel sélectionné a changé. Vérifiez votre demande.', 'error');
          return;
        }
        if (!form.reportValidity()) return;
        response = await send();
      }
      const result = await response.json();
      if (response.ok && result.ok === true) {
        form.reset();
        updatePrints();
        message('Merci ! Votre demande de devis a bien été enregistrée. Je reviendrai vers vous dès que possible.', 'success');
      } else {
        message(result.message || 'La demande n’a pas pu être confirmée. Veuillez réessayer.', 'error');
      }
    } catch (_) {
      message('Une erreur réseau est survenue. Si vous avez un doute sur l’envoi, contactez-moi avant de recommencer.', 'error');
    } finally {
      busy = false;
      button.disabled = false;
      button.textContent = buttonLabel;
      status.scrollIntoView({block:'center'});
    }
  });
  init();
})();
