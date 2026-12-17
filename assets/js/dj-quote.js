(()=>{const quoteSection=document.querySelector('#devis.home-quote');if(!quoteSection)return;const preview=location.hostname==='preview.lukac.fr';const note=quoteSection.querySelector('[data-preview-note]');if(note)note.hidden=!preview;
  const quoteForm = quoteSection.querySelector('.home-quote__form');
  const csrfInput = quoteForm.querySelector('input[name="csrf"]');
  const quoteMessage = quoteSection.querySelector('.home-quote__message');
  const quoteButton = quoteForm.querySelector('button[type="submit"]');

  async function loadCsrfToken() {
    try {
      const response = await fetch('devis.php', { credentials: 'same-origin' });
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const token = doc.querySelector('input[name="csrf"]')?.value || '';
      csrfInput.value = token;
      return token;
    } catch (error) {
      return '';
    }
  }

  if (!preview) loadCsrfToken();

  quoteForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    quoteMessage.className = 'home-quote__message';
    quoteMessage.textContent = '';

    const servicesChecked = quoteForm.querySelectorAll('input[name="services[]"]:checked').length;
    const selectionsChecked = quoteForm.querySelectorAll('input[name="selections[]"]:checked').length;
    if (!servicesChecked || !selectionsChecked) {
      quoteMessage.className = 'home-quote__message is-error';
      quoteMessage.textContent = 'Merci de sélectionner au moins une prestation et une formule.';
      quoteMessage.scrollIntoView({ behavior: 'auto', block: 'center' });
      return;
    }

    if (preview) {
      quoteMessage.className = 'home-quote__message is-error';
      quoteMessage.textContent = 'Mode prévisualisation : aucune demande n’a été envoyée.';
      quoteMessage.scrollIntoView({behavior:'auto',block:'center'});
      return;
    }
    if (!csrfInput.value && !(await loadCsrfToken())) {
      quoteMessage.className = 'home-quote__message is-error';
      quoteMessage.textContent = 'Impossible de préparer le formulaire pour le moment. Merci de réessayer.';
      return;
    }

    quoteButton.disabled = true;
    quoteButton.textContent = 'Envoi en cours…';

    try {
      const sendQuote = async (retryOnSessionExpiry = true) => {
        const response = await fetch('devis.php', {
          method: 'POST',
          body: new FormData(quoteForm),
          credentials: 'same-origin',
          cache: 'no-store'
        });

        const html = await response.text();

        // Une session/clé CSRF peut expirer si le formulaire reste ouvert longtemps.
        // Dans ce cas, on récupère une nouvelle clé et on retente une seule fois,
        // sans demander au client de ressaisir son formulaire.
        if (response.status === 419 && retryOnSessionExpiry) {
          const refreshed = await loadCsrfToken();
          if (refreshed) return sendQuote(false);
        }

        return { response, html };
      };

      const { response, html } = await sendQuote(true);
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const success = doc.querySelector('.quote-success');
      const error = doc.querySelector('.quote-error');
      const plainServerMessage = !html.includes('<')
        ? html.trim().replace(/\s+/g, ' ').slice(0, 300)
        : '';

      if (success && response.ok) {
        quoteMessage.className = 'home-quote__message is-success';
        quoteMessage.textContent = 'Merci ! Votre demande de devis a bien été envoyée. Je reviendrai vers vous dès que possible.';
        quoteForm.reset();
        quoteForm.querySelector('input[name="event_date"]').dispatchEvent(new Event('change',{bubbles:true}));
        await loadCsrfToken();
      } else {
        quoteMessage.className = 'home-quote__message is-error';

        if (error?.textContent?.trim()) {
          quoteMessage.textContent = error.textContent.trim();
        } else if (response.status === 419) {
          quoteMessage.textContent = 'Votre session a expiré. Merci de recharger la page puis de réessayer.';
        } else if (plainServerMessage && response.status < 500) {
          quoteMessage.textContent = plainServerMessage;
        } else if (!response.ok) {
          quoteMessage.textContent = 'Le serveur n’a pas pu enregistrer votre demande. Merci de réessayer dans quelques instants.';
        } else {
          quoteMessage.textContent = 'La demande n’a pas pu être confirmée. Merci de réessayer ou de me contacter directement.';
        }
      }
    } catch (error) {
      quoteMessage.className = 'home-quote__message is-error';
      quoteMessage.textContent = 'Une erreur réseau est survenue pendant l’envoi. Merci de vérifier votre connexion puis de réessayer.';
    } finally {
      quoteButton.disabled = false;
      quoteButton.innerHTML = 'Vérifier ma demande <span>→</span>';
      quoteMessage.scrollIntoView({ behavior: 'auto', block: 'center' });
    }
  });
const prints=[...quoteForm.querySelectorAll('input[name="selections[]"][value^="Photobooth "]')];prints.forEach(input=>input.addEventListener('change',()=>{if(input.checked)prints.forEach(other=>{if(other!==input)other.checked=false})}));})();
/* Calendrier de devis relié aux dates réservées */
(() => {
  const dateInputs = Array.from(document.querySelectorAll('input[name="event_date"]'));
  if (!dateInputs.length) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const monthNames = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
  const weekdayNames = ['L','M','M','J','V','S','D'];

  const style = document.createElement('style');
  style.textContent = `
    .lukac-date-picker{position:relative}
    .lukac-date-trigger{width:100%;min-height:48px;display:flex;align-items:center;justify-content:space-between;gap:12px;border:1px solid rgba(24,23,22,.12);border-radius:12px;background:#faf8f5;color:#181716;padding:13px 14px;font:inherit;text-align:left;cursor:pointer;transition:border-color .18s ease,box-shadow .18s ease,background .18s ease}
    .lukac-date-trigger:hover,.lukac-date-trigger[aria-expanded="true"]{border-color:#a99f95;box-shadow:0 0 0 3px rgba(201,52,49,.06);background:#fff}
    .lukac-date-trigger__icon{font-size:18px;line-height:1;color:#c93431}.lukac-date-trigger__placeholder{color:#8a837c}
    .lukac-calendar{position:absolute;left:0;top:calc(100% + 8px);z-index:80;width:min(360px,calc(100vw - 44px));padding:18px;border:1px solid rgba(24,23,22,.12);border-radius:18px;background:#fff;color:#181716;box-shadow:0 24px 60px rgba(43,34,28,.18)}
    .lukac-calendar[hidden]{display:none!important}.lukac-calendar__head{display:grid;grid-template-columns:38px 1fr 38px;gap:8px;align-items:center;margin-bottom:14px}
    .lukac-calendar__title{text-align:center;font:600 17px 'Space Grotesk',sans-serif}.lukac-calendar__nav{width:38px;height:38px;display:grid;place-items:center;border:1px solid rgba(24,23,22,.10);border-radius:50%;background:#faf8f5;color:#181716;cursor:pointer;font-size:18px}
    .lukac-calendar__nav:hover:not(:disabled){background:#181716;color:#fff}.lukac-calendar__nav:disabled{opacity:.25;cursor:not-allowed}
    .lukac-calendar__status{margin:-4px 0 13px;text-align:center;font-size:10px;font-weight:700;letter-spacing:.05em;color:#817a73}
    .lukac-calendar__weekdays,.lukac-calendar__days{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}.lukac-calendar__weekdays span{display:grid;place-items:center;height:26px;font-size:9px;font-weight:800;color:#9a938c}
    .lukac-calendar__empty{height:39px}.lukac-calendar__day{height:39px;border:0;border-radius:10px;background:#f8f5f1;color:#26221f;font-size:12px;font-weight:700;cursor:pointer;transition:transform .15s ease,background .15s ease,color .15s ease}
    .lukac-calendar__day:hover{background:#181716;color:#fff;transform:translateY(-1px)}.lukac-calendar__day.is-selected{background:#c93431;color:#fff;box-shadow:0 5px 14px rgba(201,52,49,.22)}
    .lukac-calendar__day--unavailable{height:39px;display:grid;place-items:center;border-radius:10px;background:#f5f2ee;color:#c1bbb5;font-size:12px;font-weight:600;text-decoration:line-through;cursor:not-allowed}
    .lukac-calendar__day--reserved{background:#f6e9e8;color:#bf7772}.lukac-calendar__day--today{outline:1px solid rgba(201,52,49,.45);outline-offset:-2px}
    .lukac-calendar__legend{display:flex;gap:15px;flex-wrap:wrap;margin-top:14px;padding-top:13px;border-top:1px solid rgba(24,23,22,.08);font-size:10px;color:#817a73}
    .lukac-calendar__legend span{display:inline-flex;align-items:center;gap:6px}.lukac-calendar__legend i{width:8px;height:8px;border-radius:50%;background:#181716}.lukac-calendar__legend .off i{background:#d7a09c}
    .lukac-date-feedback{min-height:18px;margin-top:5px;font-size:11px;line-height:1.45;color:#817a73}.lukac-date-feedback.is-ok{color:#557347;font-weight:600}.lukac-date-feedback.is-error{color:#b24540;font-weight:600}
    @media(max-width:620px){.lukac-calendar{position:fixed;left:14px;right:14px;top:50%;width:auto;max-width:390px;margin:auto;transform:translateY(-50%);padding:16px}.lukac-calendar__day,.lukac-calendar__day--unavailable{height:42px}}
  `;
  document.head.appendChild(style);

  const toIso = (year, month, day) => `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  const parseIso = (value) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
    return match ? {year:Number(match[1]),month:Number(match[2]),day:Number(match[3])} : null;
  };
  const formatFr = (value) => {
    const parsed = parseIso(value);
    if (!parsed) return '';
    return new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(parsed.year,parsed.month-1,parsed.day));
  };
  const isPast = (year,month,day) => {
    const d = new Date(year,month-1,day);
    d.setHours(0,0,0,0);
    return d < today;
  };
  const monthIndex = (year,month) => year * 12 + (month - 1);

  function setupPicker(input, reservedDates) {
    const reserved = new Set((reservedDates || []).map(String));
    const originalValue = input.value;
    const selected = parseIso(originalValue);
    let viewYear = selected?.year || today.getFullYear();
    let viewMonth = selected?.month || (today.getMonth() + 1);
    const minIndex = monthIndex(today.getFullYear(), today.getMonth() + 1);

    input.type = 'hidden';
    input.removeAttribute('required');

    const picker = document.createElement('div');
    picker.className = 'lukac-date-picker';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'lukac-date-trigger';
    trigger.setAttribute('aria-expanded','false');
    const feedback = document.createElement('div');
    feedback.className = 'lukac-date-feedback';
    feedback.setAttribute('aria-live','polite');
    const calendar = document.createElement('div');
    calendar.className = 'lukac-calendar';
    calendar.hidden = true;
    picker.append(trigger,calendar,feedback);
    input.insertAdjacentElement('afterend',picker);

    const updateTrigger = () => {
      trigger.innerHTML = input.value
        ? `<span>${formatFr(input.value)}</span><span class="lukac-date-trigger__icon">▣</span>`
        : '<span class="lukac-date-trigger__placeholder">Choisir une date disponible</span><span class="lukac-date-trigger__icon">▣</span>';
    };

    function monthReservedCount() {
      const prefix = `${viewYear}-${String(viewMonth).padStart(2,'0')}-`;
      return Array.from(reserved).filter(date => date.startsWith(prefix)).length;
    }

    function render() {
      const firstDay = new Date(viewYear,viewMonth-1,1);
      const daysInMonth = new Date(viewYear,viewMonth,0).getDate();
      const mondayOffset = (firstDay.getDay()+6)%7;
      const selectedDate = parseIso(input.value);
      const reservedCount = monthReservedCount();

      calendar.innerHTML = `
        <div class="lukac-calendar__head">
          <button type="button" class="lukac-calendar__nav" data-cal-prev aria-label="Mois précédent">‹</button>
          <div class="lukac-calendar__title">${monthNames[viewMonth-1]} ${viewYear}</div>
          <button type="button" class="lukac-calendar__nav" data-cal-next aria-label="Mois suivant">›</button>
        </div>
        <div class="lukac-calendar__status">${reservedCount ? `${reservedCount} date${reservedCount > 1 ? 's' : ''} déjà réservée${reservedCount > 1 ? 's' : ''} ce mois-ci` : (location.hostname==='preview.lukac.fr'?'Calendrier de test — disponibilités non vérifiées':'Toutes les dates futures sont disponibles')}</div>
        <div class="lukac-calendar__weekdays">${weekdayNames.map(d=>`<span>${d}</span>`).join('')}</div>
        <div class="lukac-calendar__days"></div>
        <div class="lukac-calendar__legend"><span><i></i> Disponible</span><span class="off"><i></i> Réservée</span></div>
      `;

      const days = calendar.querySelector('.lukac-calendar__days');
      for(let i=0;i<mondayOffset;i++){
        const empty=document.createElement('span');
        empty.className='lukac-calendar__empty';
        days.appendChild(empty);
      }

      for(let day=1;day<=daysInMonth;day++){
        const iso=toIso(viewYear,viewMonth,day);
        const past=isPast(viewYear,viewMonth,day);
        const isReserved=reserved.has(iso);
        const available=!past && !isReserved;
        const isSelected=selectedDate && selectedDate.year===viewYear && selectedDate.month===viewMonth && selectedDate.day===day;
        const isToday=today.getFullYear()===viewYear && today.getMonth()+1===viewMonth && today.getDate()===day;

        if(available){
          const button=document.createElement('button');
          button.type='button';
          button.className='lukac-calendar__day';
          if(isSelected) button.classList.add('is-selected');
          if(isToday) button.classList.add('lukac-calendar__day--today');
          button.textContent=String(day);
          button.setAttribute('aria-label',formatFr(iso));
          button.addEventListener('click',()=>{
            input.value=iso;
            updateTrigger();
            feedback.className='lukac-date-feedback is-ok';
            feedback.textContent=location.hostname==='preview.lukac.fr'?'Date de test — disponibilité non vérifiée.':'✓ Cette date est disponible.';
            calendar.hidden=true;
            trigger.setAttribute('aria-expanded','false');
            input.dispatchEvent(new Event('change',{bubbles:true}));
          });
          days.appendChild(button);
        } else {
          const off=document.createElement('span');
          off.className='lukac-calendar__day--unavailable';
          if(isReserved) off.classList.add('lukac-calendar__day--reserved');
          if(isToday) off.classList.add('lukac-calendar__day--today');
          off.textContent=String(day);
          off.title=past ? 'Date passée' : 'Déjà réservée';
          days.appendChild(off);
        }
      }

      const prev=calendar.querySelector('[data-cal-prev]');
      const next=calendar.querySelector('[data-cal-next]');
      prev.disabled=monthIndex(viewYear,viewMonth)<=minIndex;

      prev.addEventListener('click',(event)=>{
        event.preventDefault(); event.stopPropagation();
        if(viewMonth===1){viewMonth=12;viewYear--;}else viewMonth--;
        render();
      });
      next.addEventListener('click',(event)=>{
        event.preventDefault(); event.stopPropagation();
        if(viewMonth===12){viewMonth=1;viewYear++;}else viewMonth++;
        render();
      });
    }

    trigger.addEventListener('click',()=>{
      const opening=calendar.hidden;
      document.querySelectorAll('.lukac-calendar').forEach(other=>{if(other!==calendar) other.hidden=true;});
      calendar.hidden=!opening;
      trigger.setAttribute('aria-expanded',String(opening));
      if(opening) render();
    });

    document.addEventListener('click',(event)=>{
      if(!picker.contains(event.target)){
        calendar.hidden=true;
        trigger.setAttribute('aria-expanded','false');
      }
    });
    document.addEventListener('keydown',(event)=>{
      if(event.key==='Escape'){
        calendar.hidden=true;
        trigger.setAttribute('aria-expanded','false');
      }
    });

    const form=input.closest('form');
    form?.addEventListener('submit',(event)=>{
      if(!input.value){
        event.preventDefault();
        event.stopImmediatePropagation();
        feedback.className='lukac-date-feedback is-error';
        feedback.textContent='Merci de choisir une date disponible dans le calendrier.';
        picker.scrollIntoView({behavior:'auto',block:'center'});
        trigger.focus();
      }
    },true);

    if(originalValue){
      const parsed=parseIso(originalValue);
      if(parsed && !isPast(parsed.year,parsed.month,parsed.day) && !reserved.has(originalValue)){
        feedback.className='lukac-date-feedback is-ok';
        feedback.textContent='✓ Cette date est disponible.';
      }else{
        input.value='';
        feedback.className='lukac-date-feedback is-error';
        feedback.textContent='La date précédemment choisie n’est plus disponible.';
      }
    }
    updateTrigger();
  }

  fetch('api/site-data.php?reserved_calendar='+Date.now(),{credentials:'same-origin',cache:'no-store'})
    .then(response=>response.ok ? response.json() : Promise.reject())
    .then(data=>dateInputs.forEach(input=>setupPicker(input,data?.reserved_dates || [])))
    .catch(()=>{dateInputs.forEach(input=>{input.min=toIso(today.getFullYear(),today.getMonth()+1,today.getDate());if(location.hostname==='preview.lukac.fr')setupPicker(input,[]);});});
})();



/* Récapitulatif avant envoi */
(() => {
  const forms = Array.from(document.querySelectorAll('form.home-quote__form, form.quote-form'));
  if (!forms.length) return;

  const formulaNames = new Set(['Essentiel','Ambiance','Expérience']);

  const summaryStyles = document.createElement('style');
  summaryStyles.textContent = `
    .quote-review{margin-top:18px;padding:22px;border:1px solid rgba(201,52,49,.18);border-radius:18px;background:linear-gradient(135deg,#fff,#fff8f7);color:#181716;box-shadow:0 12px 30px rgba(50,38,28,.05)}
    .quote-review[hidden]{display:none!important}.quote-review__top{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;margin-bottom:18px}
    .quote-review__kicker{display:block;margin-bottom:5px;font-size:9px;letter-spacing:.15em;text-transform:uppercase;color:#c93431;font-weight:800}
    .quote-review h3{margin:0;font:600 22px 'Space Grotesk',sans-serif;letter-spacing:-.02em}.quote-review__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 20px}
    .quote-review__item{display:grid;gap:3px;padding:10px 0;border-bottom:1px solid rgba(24,23,22,.07)}.quote-review__item small{font-size:9px;letter-spacing:.08em;text-transform:uppercase;color:#9a938c;font-weight:700}.quote-review__item span{font-size:12px;line-height:1.5;color:#302c28}
    .quote-review__item--full{grid-column:1/-1}.quote-review__actions{display:flex;justify-content:flex-end;gap:10px;margin-top:18px}.quote-review__actions button{border-radius:999px;padding:11px 16px;font-weight:700;cursor:pointer}
    .quote-review__edit{border:1px solid rgba(24,23,22,.13);background:#fff;color:#181716}.quote-review__confirm{border:0;background:#181716;color:#fff}.quote-review__confirm:hover{background:#c93431}
    .quote-reviewing .quote-submit,.quote-reviewing .home-quote__actions button[type="submit"]{display:none!important}
    @media(max-width:700px){.quote-review__grid{grid-template-columns:1fr}.quote-review__item--full{grid-column:auto}.quote-review__top{display:block}.quote-review__actions{flex-direction:column}.quote-review__actions button{width:100%}}
  `;
  document.head.appendChild(summaryStyles);

  const formatDate = (iso) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!match) return '—';
    return new Intl.DateTimeFormat('fr-FR', {
      weekday:'long', day:'numeric', month:'long', year:'numeric'
    }).format(new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  };

  const getValue = (form, name) => form.querySelector(`[name="${name}"]`)?.value?.trim() || '';

  forms.forEach((form) => {
    let confirmed = false;
    let reviewing = false;

    const originalSubmit = form.querySelector('button[type="submit"]');
    if (originalSubmit && !originalSubmit.dataset.reviewLabel) {
      originalSubmit.dataset.reviewLabel = originalSubmit.innerHTML;
      originalSubmit.innerHTML = 'Vérifier ma demande <span>→</span>';
    }

    const review = document.createElement('section');
    review.className = 'quote-review';
    review.hidden = true;
    review.setAttribute('aria-live','polite');

    const actions = form.querySelector('.home-quote__actions, .quote-actions');
    if (actions) actions.insertAdjacentElement('beforebegin', review);
    else form.appendChild(review);

    const selections = () => Array.from(form.querySelectorAll('input[name="selections[]"]:checked')).map(input => input.value);
    const services = () => Array.from(form.querySelectorAll('input[name="services[]"]:checked')).map(input => input.value);

    function buildReview() {
      const selected = selections();
      const formula = selected.find(value => formulaNames.has(value)) || '—';
      const options = selected.filter(value => !formulaNames.has(value));
      const spark = form.querySelector('input[name="spark_option"]:checked')?.value;
      if (spark && !options.includes(spark)) options.push(spark);

      const start = getValue(form,'start_time');
      const end = getValue(form,'end_time');
      const hours = start && end ? `${start} → ${end}` : (start || end || '—');

      const items = [
        ['Événement', getValue(form,'event_type') || '—', false],
        ['Date', formatDate(getValue(form,'event_date')), false],
        ['Lieu', getValue(form,'venue') || '—', false],
        ['Horaires', hours, false],
        ['Prestations', services().join(', ') || '—', true],
        ['Formule', formula, false],
        ['Options', options.join(', ') || 'Aucune option', true],
      ];

      review.innerHTML = `
        <div class="quote-review__top">
          <div><span class="quote-review__kicker">Avant l’envoi</span><h3>Vérifiez votre demande</h3></div>
        </div>
        <div class="quote-review__grid">
          ${items.map(([label,value,full]) => `
            <div class="quote-review__item${full ? ' quote-review__item--full' : ''}">
              <small>${label}</small><span></span>
            </div>
          `).join('')}
        </div>
        <div class="quote-review__actions">
          <button type="button" class="quote-review__edit">Modifier ma demande</button>
          <button type="button" class="quote-review__confirm">Confirmer et envoyer →</button>
        </div>
      `;

      review.querySelectorAll('.quote-review__item span').forEach((node,index) => {
        node.textContent = items[index][1];
      });

      review.querySelector('.quote-review__edit')?.addEventListener('click', () => {
        reviewing = false;
        confirmed = false;
        review.hidden = true;
        form.classList.remove('quote-reviewing');
        form.scrollIntoView({behavior:'auto',block:'center'});
      });

      review.querySelector('.quote-review__confirm')?.addEventListener('click', () => {
        confirmed = true;
        form.requestSubmit();
      });
    }

    form.addEventListener('submit', (event) => {
      if (confirmed) { confirmed = false; return; }

      event.preventDefault();
      event.stopImmediatePropagation();

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const eventDate = getValue(form,'event_date');
      if (!eventDate) {
        const dateFeedback = form.querySelector('.lukac-date-feedback');
        if (dateFeedback) {
          dateFeedback.className = 'lukac-date-feedback is-error';
          dateFeedback.textContent = 'Merci de choisir une date disponible dans le calendrier.';
          dateFeedback.scrollIntoView({behavior:'auto',block:'center'});
        } else {
          alert('Merci de choisir une date disponible.');
        }
        return;
      }

      const hasService = services().length > 0;
      const selected = selections();
      const hasFormula = selected.some(value => formulaNames.has(value));

      if (!hasService || !hasFormula) {
        const message = form.closest('.home-quote')?.querySelector('.home-quote__message');
        if (message) {
          message.className = 'home-quote__message is-error';
          message.textContent = !hasService
            ? 'Merci de sélectionner au moins une prestation.'
            : 'Merci de choisir une formule.';
          message.scrollIntoView({behavior:'auto',block:'center'});
        } else {
          alert(!hasService ? 'Merci de sélectionner au moins une prestation.' : 'Merci de choisir une formule.');
        }
        return;
      }

      buildReview();
      reviewing = true;
      review.hidden = false;
      form.classList.add('quote-reviewing');
      review.scrollIntoView({behavior:'auto',block:'center'});
    }, true);

    form.addEventListener('input', () => {
      if (!reviewing) return;
      confirmed = false;
      reviewing = false;
      review.hidden = true;
      form.classList.remove('quote-reviewing');
    });

    form.addEventListener('change', () => {
      if (!reviewing) return;
      confirmed = false;
      reviewing = false;
      review.hidden = true;
      form.classList.remove('quote-reviewing');
    });

    form.addEventListener('reset', () => {
      confirmed = false;
      reviewing = false;
      review.hidden = true;
      form.classList.remove('quote-reviewing');
      if (originalSubmit?.dataset.reviewLabel) {
        setTimeout(() => {
          originalSubmit.innerHTML = 'Vérifier ma demande <span>→</span>';
        }, 0);
      }
    });
  });
})();


/* Étincelles froides : un seul choix 2 jets ou 4 jets */
document.querySelectorAll('form').forEach((form) => {
  const sparkChoices = Array.from(form.querySelectorAll(
    'input[name="selections[]"][value="Étincelles froides — 2 jets"], input[name="selections[]"][value="Étincelles froides — 4 jets"]'
  ));
  sparkChoices.forEach((input) => {
    input.addEventListener('change', () => {
      if (!input.checked) return;
      sparkChoices.forEach((other) => {
        if (other !== input) other.checked = false;
      });
    });
  });
});
