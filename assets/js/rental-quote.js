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

  const dateInput = form.elements.event_date;
  // Format ISO explicite, indépendamment du navigateur.
  const parisParts = new Intl.DateTimeFormat('fr-FR', {timeZone:'Europe/Paris', year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(new Date());
  const part = type => parisParts.find(p => p.type === type).value;
  let todayIso = part('year') + '-' + part('month') + '-' + part('day');
  let reserved = {photobooth:new Set(),audio:new Set()};
  let calendarReady = false, calendarBusy = false;
  const monthNames = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
  const weekdays = ['L','M','M','J','V','S','D'];
  const toIso = (y,m,d) => String(y).padStart(4,'0') + '-' + String(m).padStart(2,'0') + '-' + String(d).padStart(2,'0');
  const dateLabel = iso => {const [y,m,d] = iso.split('-').map(Number);return new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(y,m-1,d));};
  const [initialYear,initialMonth] = todayIso.split('-').map(Number);
  let viewYear = initialYear, viewMonth = initialMonth;
  const picker = document.createElement('div');
  picker.className = 'lukac-date-picker';
  const trigger = document.createElement('button');
  trigger.type = 'button'; trigger.id = 'rental-date-trigger'; trigger.className = 'lukac-date-trigger';
  trigger.setAttribute('aria-expanded','false');
  trigger.setAttribute('aria-controls','rental-calendar');
  const feedback = document.createElement('div');
  feedback.className = 'lukac-date-feedback'; feedback.setAttribute('aria-live','polite');
  const calendarPanel = document.createElement('div');
  calendarPanel.className = 'lukac-calendar'; calendarPanel.id = 'rental-calendar'; calendarPanel.hidden = true;
  picker.append(trigger, calendarPanel, feedback);
  dateInput.insertAdjacentElement('afterend',picker);
  dateInput.type = 'hidden'; dateInput.removeAttribute('required');
  const dateLabelNode = form.querySelector('label[for="rental-date"]');
  if (dateLabelNode) dateLabelNode.htmlFor = trigger.id;

  const selectedEquipment = () => [camera.checked && !camera.disabled ? 'photobooth' : null, audio.checked && !audio.disabled ? 'audio' : null].filter(Boolean);
  const equipmentNames = {photobooth:'Photobooth', audio:'Livre d’or audio'};
  const availableEquipment = iso => iso >= todayIso ? selectedEquipment().filter(item => !reserved[item].has(iso)) : [];
  const isPartiallyAvailable = iso => {
    const count = availableEquipment(iso).length;
    return count > 0 && count < selectedEquipment().length;
  };
  const isReserved = iso => selectedEquipment().some(item => reserved[item].has(iso));
  const isAvailable = iso => !!iso && iso >= todayIso && !isReserved(iso);
  function closeCalendar() {calendarPanel.hidden = true;trigger.setAttribute('aria-expanded','false');}
  function updateCalendar(notice = '') {
    const chosen = selectedEquipment().length > 0;
    trigger.disabled = !chosen || !calendarReady || calendarBusy;
    if (dateInput.value && (!chosen || !isAvailable(dateInput.value))) {
      dateInput.value = '';
      notice = chosen ? 'Cette date n’est plus disponible pour le matériel choisi.' : '';
    }
    trigger.textContent = dateInput.value ? dateLabel(dateInput.value) : 'Choisir une date disponible';
    feedback.className = 'lukac-date-feedback' + (notice ? ' is-error' : dateInput.value ? ' is-ok' : '');
    feedback.textContent = notice || (!chosen ? 'Sélectionnez d’abord le matériel souhaité.' : dateInput.value ? (preview ? 'Date de test — aucune réservation.' : '✓ Date disponible selon le calendrier.') : '');
    if (trigger.disabled) closeCalendar();
    else if (!calendarPanel.hidden) renderCalendar();
  }
  function applyReserved(data) {
    if (!data || !Array.isArray(data.photobooth) || !Array.isArray(data.audio)) throw new Error('Dates unavailable');
    reserved = {photobooth:new Set(data.photobooth), audio:new Set(data.audio)};
    calendarReady = true;
    updateCalendar();
  }
  // Keep the popup within the visible viewport, independently of the main section's overflow.
  function positionCalendar() {
    if (calendarPanel.hidden) return;
    const viewport = window.visualViewport;
    const left = viewport?.offsetLeft || 0, top = viewport?.offsetTop || 0;
    const width = viewport?.width || document.documentElement.clientWidth;
    const height = viewport?.height || window.innerHeight;
    const gap = 10;
    const bounds = trigger.getBoundingClientRect();
    const headerBottom = document.querySelector('.lc-header')?.getBoundingClientRect().bottom || top;
    const bottom = top + height - gap;
    // On very short screens, allow the calendar to overlay the sticky header.
    const minTop = bottom - Math.max(top + gap, headerBottom + gap) >= 260
      ? Math.max(top + gap, headerBottom + gap) : top + gap;
    calendarPanel.style.maxHeight = Math.max(0, bottom - minTop) + 'px';
    calendarPanel.style.maxWidth = Math.max(0, width - gap * 2) + 'px';
    const panel = calendarPanel.getBoundingClientRect();
    const mobile = width <= 620;
    let x = mobile ? left + (width - panel.width) / 2 : bounds.left;
    let y = mobile ? minTop + (bottom - minTop - panel.height) / 2 : bounds.bottom + gap;
    if (!mobile && y + panel.height > bottom && bounds.top - gap - panel.height >= minTop) {
      y = bounds.top - gap - panel.height;
    }
    calendarPanel.style.left = Math.max(left + gap, Math.min(x, left + width - gap - panel.width)) + 'px';
    calendarPanel.style.top = Math.max(minTop, Math.min(y, bottom - panel.height)) + 'px';
  }
  function showPartialDate(iso) {
    if (!isPartiallyAvailable(iso)) return;
    const available = availableEquipment(iso);
    const unavailable = selectedEquipment().filter(item => !available.includes(item));
    const details = calendarPanel.querySelector('.lukac-calendar__details');
    calendarPanel.querySelectorAll('.lukac-calendar__day--partial').forEach(day => {
      day.classList.toggle('is-inspected', day.dataset.date === iso);
      day.setAttribute('aria-expanded', String(day.dataset.date === iso));
    });
    details.hidden = false;
    details.replaceChildren();
    const title = document.createElement('strong');
    title.textContent = dateLabel(iso);
    const yes = document.createElement('div');
    yes.className = 'lukac-calendar__availability is-available';
    yes.textContent = '✓ ' + available.map(item=>equipmentNames[item]).join(', ') + ' : disponible';
    const no = document.createElement('div');
    no.className = 'lukac-calendar__availability is-unavailable';
    no.textContent = '✕ ' + unavailable.map(item=>equipmentNames[item]).join(', ') + ' : réservé';
    const continueButton = document.createElement('button');
    continueButton.type = 'button';
    continueButton.className = 'lukac-calendar__continue';
    continueButton.textContent = 'Choisir uniquement : ' + available.map(item=>equipmentNames[item]).join(', ');
    continueButton.addEventListener('click', () => {
      if (!isPartiallyAvailable(iso)) return;
      const keep = availableEquipment(iso);
      if (!keep.includes('photobooth')) camera.checked = false;
      if (!keep.includes('audio')) audio.checked = false;
      dateInput.value = iso;
      closeCalendar();
      updatePrints();
      updateCalendar();
      feedback.textContent = '✓ ' + keep.map(item=>equipmentNames[item]).join(', ') + ' uniquement — date disponible.';
      trigger.focus({preventScroll:true});
    });
    details.append(title,yes,no,continueButton);
    positionCalendar();
    const panelRect = calendarPanel.getBoundingClientRect();
    const detailsRect = details.getBoundingClientRect();
    if (detailsRect.bottom > panelRect.bottom - 8) calendarPanel.scrollTop += detailsRect.bottom - panelRect.bottom + 12;
    continueButton.focus({preventScroll:true});
  }
  function renderCalendar() {
    const first = new Date(viewYear,viewMonth-1,1);
    const count = new Date(viewYear,viewMonth,0).getDate();
    const prefix = toIso(viewYear,viewMonth,1).slice(0,7);
    const blocked = new Set(selectedEquipment().flatMap(item=>[...reserved[item]].filter(iso=>iso.startsWith(prefix))));
    const partialCount = [...blocked].filter(isPartiallyAvailable).length;
    const fullyBlocked = blocked.size - partialCount;
    const monthSummary = [
      partialCount ? partialCount + ' date(s) partiellement disponible(s)' : '',
      fullyBlocked ? fullyBlocked + ' date(s) indisponible(s)' : ''
    ].filter(Boolean).join(' · ');
    const [ty,tm] = todayIso.split('-').map(Number);
    calendarPanel.innerHTML = '<div class="lukac-calendar__head"><button type="button" class="lukac-calendar__nav" data-cal-prev aria-label="Mois précédent">‹</button><div class="lukac-calendar__title"></div><button type="button" class="lukac-calendar__nav" data-cal-next aria-label="Mois suivant">›</button></div><div class="lukac-calendar__status"></div><div class="lukac-calendar__weekdays"></div><div class="lukac-calendar__days"></div><div class="lukac-calendar__legend"><span><i></i> Disponible</span><span class="partial"><i></i> Partiellement disponible</span><span class="off"><i></i> Réservée</span></div><div class="lukac-calendar__details" id="rental-calendar-details" hidden></div>';
    calendarPanel.querySelector('.lukac-calendar__title').textContent = monthNames[viewMonth-1] + ' ' + viewYear;
    calendarPanel.querySelector('.lukac-calendar__status').textContent = preview ? 'Calendrier de test' : monthSummary || 'Toutes les dates futures sont disponibles ce mois-ci';
    calendarPanel.querySelector('.lukac-calendar__legend .partial').hidden = selectedEquipment().length < 2;
    const week = calendarPanel.querySelector('.lukac-calendar__weekdays');
    weekdays.forEach(day=>{const el=document.createElement('span');el.textContent=day;week.append(el);});
    const days = calendarPanel.querySelector('.lukac-calendar__days');
    const offset = (first.getDay()+6)%7;
    for(let i=0;i<offset;i++){const blank=document.createElement('span');blank.className='lukac-calendar__empty';days.append(blank);}
    for(let d=1;d<=count;d++){
      const iso = toIso(viewYear,viewMonth,d);
      const el = document.createElement('button');
      el.type='button'; el.textContent=String(d);
      const available = isAvailable(iso);
      const partial = isPartiallyAvailable(iso);
      el.className = partial ? 'lukac-calendar__day lukac-calendar__day--partial' : available ? 'lukac-calendar__day' : 'lukac-calendar__day--unavailable' + (isReserved(iso) && iso >= todayIso ? ' lukac-calendar__day--reserved' : '');
      if(iso===todayIso) el.classList.add('lukac-calendar__day--today');
      if(iso===dateInput.value) el.classList.add('is-selected');
      el.disabled = !available && !partial;
      el.setAttribute('aria-label',dateLabel(iso)+(available?' — disponible':partial?' — disponibilité partielle : '+availableEquipment(iso).map(item=>equipmentNames[item]).join(', ')+' disponible':iso<todayIso?' — date passée':' — indisponible'));
      if (partial) {
        el.dataset.date = iso;
        el.setAttribute('aria-controls','rental-calendar-details');
        el.setAttribute('aria-expanded','false');
        el.addEventListener('click',()=>showPartialDate(iso));
      } else {
        el.setAttribute('aria-pressed',String(iso===dateInput.value));
        if(available) el.addEventListener('click',()=>{dateInput.value=iso;closeCalendar();updateCalendar();trigger.focus();});
      }
      days.append(el);
    }
    const prev=calendarPanel.querySelector('[data-cal-prev]'), next=calendarPanel.querySelector('[data-cal-next]');
    prev.disabled = viewYear*12+viewMonth<=ty*12+tm;
    next.disabled = viewYear>=9999&&viewMonth===12;
    prev.addEventListener('click',()=>{if(--viewMonth===0){viewMonth=12;viewYear--;}renderCalendar();calendarPanel.querySelector('[data-cal-prev]').focus({preventScroll:true});});
    next.addEventListener('click',()=>{if(++viewMonth===13){viewMonth=1;viewYear++;}renderCalendar();calendarPanel.querySelector('[data-cal-next]').focus({preventScroll:true});});
    positionCalendar();
  }
  trigger.addEventListener('click', async () => {
    if (!calendarPanel.hidden) {closeCalendar();return;}
    calendarBusy = true;updateCalendar();
    try {
      if (preview) {
        const response = await fetch('api/site-data.php', {credentials:'same-origin',cache:'no-store'});
        if(!response.ok) throw new Error('Dates unavailable');
        const data = await response.json(); applyReserved(data.rental_reserved_dates);
      } else {
        await loadConfig();
      }
      calendarBusy=false;updateCalendar();
      if (!selectedEquipment().length) return;
      calendarPanel.hidden=false;trigger.setAttribute('aria-expanded','true');renderCalendar();
      calendarPanel.querySelector('.lukac-calendar__day:not(:disabled)')?.focus({preventScroll:true});
    } catch (_) {
      calendarBusy=false;updateCalendar('Impossible d’actualiser les disponibilités. Réessayez.');
    }
  });
  // The original event path survives a calendar redraw, even if its clicked button was removed.
  document.addEventListener('click',event=>{if(!event.composedPath().includes(picker))closeCalendar();});
  window.addEventListener('resize',positionCalendar);
  window.addEventListener('scroll',positionCalendar,{passive:true});
  window.visualViewport?.addEventListener('resize',positionCalendar);
  window.visualViewport?.addEventListener('scroll',positionCalendar);
  picker.addEventListener('keydown',event=>{if(event.key==='Escape'){closeCalendar();trigger.focus();}});
  camera.addEventListener('change',()=>updateCalendar());
  audio.addEventListener('change',()=>updateCalendar());
  updateCalendar();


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
    if (/^\d{4}-\d{2}-\d{2}$/.test(data.today)) todayIso = data.today;
    applyReserved(data.reserved_dates);
    return data.items;
  }

  async function init() {
    try {
      let items;
      if (preview) {
        const response = await fetch('api/site-data.php', { credentials: 'same-origin', cache: 'no-store' });
        if (!response.ok) throw new Error('Form unavailable');
        const {content, rental_reserved_dates} = await response.json();
        applyReserved(rental_reserved_dates);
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
      updateCalendar();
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
    if (!calendarReady || !isAvailable(dateInput.value)) {
      updateCalendar('Choisissez une date disponible pour le matériel souhaité.');
      trigger.scrollIntoView({block:'center'});
      trigger.focus();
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
        if (!isAvailable(dateInput.value) || !form.reportValidity()) { updateCalendar('Choisissez une date disponible.'); return; }
        response = await send();
      }
      const result = await response.json();
      if (response.ok && result.ok === true) {
        form.reset();
        dateInput.value = '';
        updatePrints();
        updateCalendar();
        message('Merci ! Votre demande de devis a bien été enregistrée. Je reviendrai vers vous dès que possible.', 'success');
      } else {
        if (response.status === 409 && result.reserved_dates) applyReserved(result.reserved_dates);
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
