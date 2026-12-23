const finalPolishStyles = document.createElement('link');
finalPolishStyles.rel = 'stylesheet';
finalPolishStyles.href = 'assets/css/final-polish.css?v=20260909-1';
document.head.appendChild(finalPolishStyles);

const reviewStyles = document.createElement('style');
reviewStyles.textContent = `
  .review__recommendation{font:600 18px 'Space Grotesk',sans-serif;color:#181716;margin-bottom:7px}
  .review__recommendation span{color:#c93431}
  .review__date{font-size:10px;color:#8b847d;margin-bottom:22px}
  .review>p{margin-top:0}
`;
document.head.appendChild(reviewStyles);

document.querySelectorAll('.review').forEach((review) => {
  const stars = review.querySelector('.stars');
  const footer = review.querySelector('footer');
  const text = review.querySelector(':scope > p');
  if (!footer || !text) return;

  const fullName = footer.querySelector('strong')?.textContent?.trim() || 'Un client';
  const firstName = fullName.split(/\s+/)[0];
  const footerText = footer.textContent.replace(fullName, '').trim();

  const recommendation = document.createElement('div');
  recommendation.className = 'review__recommendation';
  recommendation.innerHTML = `${firstName} recommande <span>Luka C.</span>`;

  const date = document.createElement('div');
  date.className = 'review__date';
  date.textContent = footerText;

  if (stars) stars.remove();
  footer.remove();
  review.insertBefore(recommendation, text);
  review.insertBefore(date, text);
});

const homeMain = document.querySelector('body > main');
const homeHero = document.querySelector('main > .hero-modern');
const reviewsSection = document.querySelector('main > #avis');
const homePrestations = document.querySelector('main > .home-prestations');
const homeFormules = document.querySelector('main > .home-formules');
const homeProcess = document.querySelector('main > .home-process');

if (homeMain && homeHero && reviewsSection && homePrestations) {
  homeMain.style.display = 'flex';
  homeMain.style.flexDirection = 'column';
  homeHero.style.order = '1';
  reviewsSection.style.order = '2';
  homePrestations.style.order = '3';
  homePrestations.style.width = '100%';

  if (homeFormules) {
    homeFormules.style.order = '4';
    homeFormules.style.width = '100%';
  }

  if (homeProcess) homeProcess.style.order = '5';

  const quoteSection = document.createElement('section');
  quoteSection.id = 'devis';
  quoteSection.className = 'home-quote reveal';
  quoteSection.style.order = '6';
  quoteSection.innerHTML = `
    <div class="home-quote__head">
      <p class="home-quote__kicker">Demande de devis</p>
      <h2>Créons une soirée <em>qui vous ressemble.</em></h2>
      <p>Parlez-moi de votre date, de votre lieu et de vos envies. Je vous proposerai une prestation pensée pour votre événement et l’ambiance que vous souhaitez créer.</p>
    </div>

    <div class="home-quote__message" aria-live="polite"></div>

    <form class="home-quote__form" method="post" action="devis.php">
      <input type="hidden" name="csrf" value="">
      <div class="home-quote__hp"><label>Entreprise<input name="company" tabindex="-1" autocomplete="off"></label></div>

      <div class="home-quote__grid">
        <div class="home-quote__field"><label>Nom et prénom *</label><input name="name" required autocomplete="name"></div>
        <div class="home-quote__field"><label>E-mail *</label><input name="email" type="email" required autocomplete="email"></div>
        <div class="home-quote__field"><label>Téléphone *</label><input name="phone" type="tel" required autocomplete="tel"></div>
        <div class="home-quote__field"><label>Quelqu’un vous a parlé de moi ?</label><input name="referral"></div>

        <fieldset class="home-quote__group home-quote__group--full">
          <legend>Adresse postale *</legend>
          <div class="home-quote__address">
            <div class="home-quote__field"><label>N° *</label><input name="address_number" required></div>
            <div class="home-quote__field"><label>Rue *</label><input name="address_street" required></div>
            <div class="home-quote__field"><label>Ville *</label><input name="address_city" required></div>
            <div class="home-quote__field"><label>Code postal *</label><input name="address_postcode" required inputmode="numeric" maxlength="5" pattern="[0-9]{5}"></div>
          </div>
        </fieldset>

        <div class="home-quote__field"><label>Type d’événement *</label><select name="event_type" required><option value=""></option><option>Mariage</option><option>Anniversaire</option><option>Baptême</option><option>Retraite</option><option>Autre</option></select></div>
        <div class="home-quote__field"><label>Date de l’événement *</label><input name="event_date" type="date" required></div>
        <div class="home-quote__field"><label>Lieu de réception / commune *</label><input name="venue" required></div>
        <div class="home-quote__field"><label>Nombre d’invités</label><input name="guest_count" type="number" min="1" max="5000"></div>
        <div class="home-quote__field"><label>Arrivée des invités *</label><input name="start_time" type="time" required></div>
        <div class="home-quote__field"><label>Fin de soirée *</label><input name="end_time" type="time" required></div>

        <fieldset class="home-quote__group home-quote__group--full home-quote__group--services">
          <legend>Quelle(s) prestation(s) souhaitez-vous ? *</legend>
          <div class="home-quote__choice-grid home-quote__choice-grid--services">
            <label class="home-quote__choice-card home-quote__choice-card--service">
              <input type="radio" name="services[]" value="DJ">
              <strong>DJ</strong>
              <small>Une programmation musicale adaptée à votre événement et à vos invités.</small>
            </label>
            <label class="home-quote__choice-card home-quote__choice-card--service">
              <input type="radio" name="services[]" value="DJ & Animateur">
              <strong>DJ & Animateur</strong>
              <small>Une prestation DJ complète avec animation au micro, jeux, quiz, blind test ou karaoké selon vos envies.</small>
            </label>
            <label class="home-quote__choice-card home-quote__choice-card--service">
              <input type="checkbox" name="services[]" value="Karaoké">
              <strong>Karaoké</strong>
              <small>Un moment convivial et participatif autour de vos chansons préférées.</small>
            </label>
            <label class="home-quote__choice-card home-quote__choice-card--service">
              <input type="checkbox" name="services[]" value="Sonorisation de vin d’honneur et cérémonie laïque">
              <strong>Vin d’honneur & cérémonie</strong>
              <small>Sonorisation et ambiance musicale pour accompagner ces moments clés.</small>
            </label>
          </div>
        </fieldset>

        <fieldset class="home-quote__group home-quote__group--full home-quote__group--formulas">
          <legend>Choisissez votre formule *</legend>
          <div class="home-quote__choice-grid home-quote__choice-grid--formulas">
            <label class="home-quote__choice-card">
              <input type="radio" name="selections[]" value="Essentiel">
              <strong>Essentiel</strong>
              <small>L’essentiel pour une soirée réussie.</small>
            </label>
            <label class="home-quote__choice-card">
              <input type="radio" name="selections[]" value="Ambiance">
              <strong>Ambiance</strong>
              <small>Plus de lumière et une mise en scène plus dynamique.</small>
            </label>
            <label class="home-quote__choice-card">
              <input type="radio" name="selections[]" value="Expérience">
              <strong>Expérience</strong>
              <small>Une installation complète pour une soirée plus immersive.</small>
            </label>
          </div>
        </fieldset>

        <fieldset class="home-quote__group home-quote__group--full home-quote__group--options">
          <legend>Options complémentaires</legend>
          <p class="home-quote__group-help">Ajoutez uniquement ce qui vous intéresse. Vous pourrez toujours ajuster les options avec moi ensuite.</p>
          <div class="home-quote__choice-grid home-quote__choice-grid--options">
            <label class="home-quote__choice-card home-quote__choice-card--option"><input type="checkbox" name="selections[]" value="Photobooth 150 tirages"><strong>Photobooth — 150 tirages</strong><small>Un photobooth avec 150 impressions pour vos invités.</small></label>
            <label class="home-quote__choice-card home-quote__choice-card--option"><input type="checkbox" name="selections[]" value="Photobooth 300 tirages"><strong>Photobooth — 300 tirages</strong><small>Davantage de tirages pour les événements plus importants.</small></label>
            <label class="home-quote__choice-card home-quote__choice-card--option"><input type="checkbox" name="selections[]" value="Livre d'or audio"><strong>Livre d'or audio</strong><small>Les messages de vos invités enregistrés pendant la soirée.</small></label>
            <label class="home-quote__choice-card home-quote__choice-card--option"><input type="checkbox" name="selections[]" value="Fumée lourde"><strong>Fumée lourde</strong><small>Un nuage au sol pour sublimer l’ouverture de bal.</small></label>
            <label class="home-quote__choice-card home-quote__choice-card--option"><input type="checkbox" name="selections[]" value="Étincelles froides — 2 jets"><strong>Étincelles froides — 2 jets</strong><small>Pour accompagner un temps fort avec un effet spectaculaire.</small></label>
            <label class="home-quote__choice-card home-quote__choice-card--option"><input type="checkbox" name="selections[]" value="Étincelles froides — 4 jets"><strong>Étincelles froides — 4 jets</strong><small>Une mise en scène plus large et encore plus immersive.</small></label>
            <label class="home-quote__choice-card home-quote__choice-card--option"><input type="checkbox" name="selections[]" value="Éclairage mural"><strong>Éclairage mural</strong><small>Pour habiller la salle et créer une ambiance lumineuse.</small></label>
            <label class="home-quote__choice-card home-quote__choice-card--option"><input type="checkbox" name="selections[]" value="Écran & projecteur"><strong>Écran & projecteur</strong><small>Pour diffuser vidéos, diaporamas et surprises.</small></label>
          </div>
        </fieldset>

        <div class="home-quote__field home-quote__field--full"><label>Budget indicatif</label><select name="budget"><option value=""></option><option>Moins de 800 €</option><option>800 à 1 200 €</option><option>1 200 à 1 800 €</option><option>Plus de 1 800 €</option></select></div>
        <div class="home-quote__field home-quote__field--full"><label>Parlez-moi de votre projet</label><textarea name="message"></textarea></div>
      </div>

      <div class="home-quote__actions">
        <p>* Champs obligatoires afin que je puisse étudier votre demande dans les meilleures conditions.</p>
        <button type="submit">Envoyer ma demande <span>→</span></button>
      </div>
    </form>`;

  homeMain.appendChild(quoteSection);

  const quoteStyles = document.createElement('style');
  quoteStyles.textContent = `
    .home-quote{max-width:var(--max);width:100%;margin:0 auto;padding:88px 34px 110px;color:#181716}
    .home-quote__head{max-width:820px;margin-bottom:38px}.home-quote__kicker{margin:0 0 14px;font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:#c93431;font-weight:700}
    .home-quote__head h2{font:600 clamp(42px,4.5vw,68px)/1.02 'Space Grotesk',sans-serif;letter-spacing:-.04em;margin:0 0 16px}.home-quote__head h2 em{font-style:normal;color:#c93431}.home-quote__head>p:last-child{max-width:690px;margin:0;color:#6f6862;font-size:13px;line-height:1.75}
    .home-quote__form{background:#fff;border:1px solid rgba(24,23,22,.10);border-radius:22px;padding:28px;box-shadow:0 16px 40px rgba(50,38,28,.06)}
    .home-quote__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.home-quote__field{display:grid;gap:7px}.home-quote__field--full,.home-quote__group--full{grid-column:1/-1}
    .home-quote__field label,.home-quote__group legend{font-size:11px;color:#6f6862}.home-quote__field input,.home-quote__field select,.home-quote__field textarea{width:100%;border:1px solid rgba(24,23,22,.12);border-radius:12px;background:#faf8f5;color:#181716;padding:13px 14px;outline:none;font:inherit}.home-quote__field textarea{min-height:140px;resize:vertical}
    .home-quote__field input:focus,.home-quote__field select:focus,.home-quote__field textarea:focus{border-color:#a99f95;box-shadow:0 0 0 3px rgba(201,52,49,.06)}
    .home-quote__group{border:1px solid rgba(24,23,22,.10);border-radius:16px;padding:16px;margin:0;background:#fbf9f6}.home-quote__group legend{padding:0 7px}.home-quote__address{display:grid;grid-template-columns:120px 1.5fr 1fr 150px;gap:12px}.home-quote__checks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 14px}.home-quote__checks label{display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border:1px solid rgba(24,23,22,.10);border-radius:11px;background:#fff;color:#393531;font-size:12px;cursor:pointer}.home-quote__checks input{width:16px;height:16px;margin:1px 0 0;accent-color:#c93431}
    .home-quote__group-help{margin:0 0 14px;color:#817a73;font-size:11px;line-height:1.55}
    .home-quote__choice-grid{display:grid;gap:12px}.home-quote__choice-grid--services{grid-template-columns:repeat(2,minmax(0,1fr))}.home-quote__choice-grid--formulas{grid-template-columns:repeat(3,minmax(0,1fr))}.home-quote__choice-grid--options{grid-template-columns:repeat(2,minmax(0,1fr))}
    .home-quote__choice-card{position:relative;display:grid;gap:7px;min-height:118px;padding:17px 17px 16px;border:1px solid rgba(24,23,22,.10);border-radius:15px;background:#fff;cursor:pointer;transition:border-color .18s ease,box-shadow .18s ease,transform .18s ease,background .18s ease}
    .home-quote__choice-card:hover{transform:translateY(-1px);border-color:rgba(201,52,49,.28);box-shadow:0 10px 24px rgba(50,38,28,.06)}
    .home-quote__choice-card input{position:absolute;top:14px;right:14px;width:17px;height:17px;accent-color:#c93431}
    .home-quote__choice-card strong{padding-right:26px;font:600 15px 'Space Grotesk',sans-serif;color:#181716}.home-quote__choice-card small{color:#817a73;font-size:10px;line-height:1.5}
    .home-quote__choice-card:has(input:checked){border-color:#c93431;background:#fff8f7;box-shadow:0 0 0 2px rgba(201,52,49,.07)}
    .home-quote__choice-card--service{min-height:100px}
    .home-quote__choice-card--option{min-height:96px}
    .quote-summary{grid-column:1/-1;margin-top:4px;padding:20px;border:1px solid rgba(201,52,49,.16);border-radius:16px;background:linear-gradient(135deg,#fff,#fff8f7)}
    .quote-summary[hidden]{display:none!important}.quote-summary__head{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:14px}.quote-summary__head span{font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#c93431;font-weight:800}.quote-summary__head strong{font:600 18px 'Space Grotesk',sans-serif}
    .quote-summary__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 18px}.quote-summary__item{display:grid;gap:2px}.quote-summary__item small{font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:#9a938c}.quote-summary__item span{font-size:12px;color:#302c28;line-height:1.45}
    .home-quote__actions{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:20px}.home-quote__actions p{margin:0;color:#817a73;font-size:10px}.home-quote__actions button{border:0;border-radius:999px;background:#181716;color:#fff;padding:14px 20px;font-weight:700;cursor:pointer}.home-quote__actions button:hover{background:#c93431}.home-quote__actions button:disabled{opacity:.55;cursor:wait}
    .home-quote__message{display:none;margin-bottom:16px;padding:16px 18px;border-radius:14px;font-size:13px}.home-quote__message.is-success{display:block;background:#f2f8ee;color:#27451f;border:1px solid rgba(96,128,75,.22)}.home-quote__message.is-error{display:block;background:#fff1f0;color:#9a413d;border:1px solid rgba(168,76,71,.20)}
    .home-quote__hp{position:absolute;left:-9999px;opacity:0;pointer-events:none}
    @media(max-width:850px){.home-quote__address{grid-template-columns:1fr 1fr}}
    @media(max-width:850px){.home-quote__choice-grid--services{grid-template-columns:1fr 1fr}.home-quote__choice-grid--formulas{grid-template-columns:1fr}.home-quote__choice-grid--options{grid-template-columns:1fr 1fr}}
    @media(max-width:700px){.home-quote{padding:64px 18px 80px}.home-quote__grid{grid-template-columns:1fr}.home-quote__field--full,.home-quote__group--full{grid-column:auto}.home-quote__address,.home-quote__checks,.home-quote__choice-grid--services,.home-quote__choice-grid--options,.quote-summary__grid{grid-template-columns:1fr}.home-quote__form{padding:20px}.home-quote__actions{align-items:stretch;flex-direction:column}.home-quote__actions button{width:100%}}
  `;
  document.head.appendChild(quoteStyles);

  document.querySelectorAll('a[href="devis.php"]').forEach(link => {
    link.setAttribute('href', '#devis');
  });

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

  loadCsrfToken();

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
      quoteButton.innerHTML = 'Envoyer ma demande <span>→</span>';
      quoteMessage.scrollIntoView({ behavior: 'auto', block: 'center' });
    }
  });
}

const menuToggle = document.querySelector('.menu-toggle');
const mobileNav = document.querySelector('.mobile-nav');

if (menuToggle && mobileNav) {
  menuToggle.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!open));
    mobileNav.hidden = open;
  });

  mobileNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      menuToggle.setAttribute('aria-expanded', 'false');
      mobileNav.hidden = true;
    });
  });
}

document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));

// Navigation dans l'ordre réel des blocs de la page.
const isHomeNavigation = Boolean(homeHero && reviewsSection && homePrestations);
const homeNavPrefix = isHomeNavigation ? '' : '/';
const navItems = [
  ['Accueil', isHomeNavigation ? '#top' : '/'],
  ['Avis clients', homeNavPrefix + '#avis'],
  ['Prestations', homeNavPrefix + '#prestations'],
  ['Formules', homeNavPrefix + '#formules']
];

const desktopNav = document.querySelector('.desktop-nav');
if (desktopNav) {
  desktopNav.innerHTML = navItems.map(([label, href]) => `<a href="${href}">${label}</a>`).join('');
}

if (mobileNav) {
  mobileNav.innerHTML = navItems.map(([label, href]) => `<a href="${href}">${label}</a>`).join('') + '<a class="mobile-nav__cta" href="' + (isHomeNavigation ? '#devis' : '/devis.php') + '">Demander un devis</a>';
  mobileNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
      mobileNav.hidden = true;
    });
  });
}

// Réseaux sociaux Luka C dans le pied de page.
const footer = document.querySelector('.site-footer');
if (footer && !footer.querySelector('.site-footer__socials')) {
  const socials = document.createElement('div');
  socials.className = 'site-footer__socials';
  socials.setAttribute('aria-label', 'Réseaux sociaux');
  socials.innerHTML = `
    <a data-social="facebook" href="https://www.facebook.com/profile.php?id=100093212362664" target="_blank" rel="noopener noreferrer">Facebook</a>
    <a data-social="instagram" href="https://www.instagram.com/djlukac" target="_blank" rel="noopener noreferrer">Instagram</a>
    <a data-social="tiktok" href="https://www.tiktok.com/@djluka.c" target="_blank" rel="noopener noreferrer">TikTok</a>
    <a data-social="discord" href="https://discord.gg/cUqnnTtzyD" target="_blank" rel="noopener noreferrer">Discord</a>
  `;
  const footerSmall = footer.querySelector('small');
  if (footerSmall) footer.insertBefore(socials, footerSmall);
  else footer.appendChild(socials);
}

// Réseaux sociaux dans le header, sous forme d'icônes discrètes.
const siteHeader = document.querySelector('.site-header');
if (siteHeader && !siteHeader.querySelector('.header-socials')) {
  const headerSocials = document.createElement('div');
  headerSocials.className = 'header-socials';
  headerSocials.setAttribute('aria-label', 'Réseaux sociaux');
  headerSocials.innerHTML = `
    <a data-social="facebook" href="https://www.facebook.com/profile.php?id=100093212362664" target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 22v-9h3l.45-3.5H13.5V7.25c0-1.01.28-1.7 1.73-1.7H17V2.42c-.31-.04-1.38-.13-2.62-.13-2.6 0-4.38 1.59-4.38 4.5V9.5H7v3.5h3v9h3.5z"/></svg>
    </a>
    <a data-social="instagram" href="https://www.instagram.com/djlukac" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7zm5 3.5A4.5 4.5 0 1 1 7.5 12 4.5 4.5 0 0 1 12 7.5zm0 2A2.5 2.5 0 1 0 14.5 12 2.5 2.5 0 0 0 12 9.5zm5.25-3.2a1.05 1.05 0 1 1-1.05 1.05 1.05 1.05 0 0 1 1.05-1.05z"/></svg>
    </a>
    <a data-social="tiktok" href="https://www.tiktok.com/@djluka.c" target="_blank" rel="noopener noreferrer" aria-label="TikTok" title="TikTok">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.2 2h3.1c.2 1.6 1.1 2.9 2.7 3.7v3.1a7.8 7.8 0 0 1-2.8-.8v6.4a6.4 6.4 0 1 1-5.5-6.3v3.2a3.3 3.3 0 1 0 2.5 3.1V2z"/></svg>
    </a>
    <a data-social="discord" href="https://discord.gg/cUqnnTtzyD" target="_blank" rel="noopener noreferrer" aria-label="Rejoindre Le Palace sur Discord (nouvel onglet)" title="Rejoindre Le Palace sur Discord"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52c-.21.38-.45.89-.62 1.29a18.3 18.3 0 0 0-5.62 0c-.17-.4-.42-.91-.63-1.29a19.7 19.7 0 0 0-4.89 1.53C.58 8.99-.25 13.48.17 17.91a19.9 19.9 0 0 0 6 3.04c.49-.66.93-1.36 1.31-2.1-.72-.27-1.42-.6-2.08-.99l.51-.39c4.01 1.85 8.36 1.85 12.32 0l.51.39c-.66.39-1.36.72-2.08.99.38.74.81 1.44 1.31 2.1a19.8 19.8 0 0 0 6-3.04c.49-5.14-.84-9.59-3.65-13.54ZM8.1 15.22c-1.2 0-2.18-1.1-2.18-2.45s.96-2.46 2.18-2.46c1.23 0 2.2 1.11 2.18 2.46 0 1.35-.96 2.45-2.18 2.45Zm7.8 0c-1.2 0-2.18-1.1-2.18-2.45s.96-2.46 2.18-2.46 2.2 1.11 2.18 2.46c0 1.35-.96 2.45-2.18 2.45Z"/></svg></a>
  `;
  const headerCta = siteHeader.querySelector('.header-cta');
  if (headerCta) siteHeader.insertBefore(headerSocials, headerCta);
  else siteHeader.appendChild(headerSocials);
}

const socialStyles = document.createElement('style');
socialStyles.textContent = `
  .site-footer__socials{display:flex;flex-wrap:wrap;gap:10px 18px;margin:18px 0 22px}
  .site-footer__socials a{font-size:12px;font-weight:600;color:#d4cec7!important}
  .site-footer__socials a:hover{color:#fff!important}
  .header-socials{display:flex;align-items:center;gap:6px;margin-left:auto;margin-right:10px}
  .header-socials a{display:grid;place-items:center;width:34px;height:34px;border:1px solid rgba(24,23,22,.12);border-radius:50%;background:rgba(255,255,255,.58);color:#181716;transition:background .18s ease,color .18s ease,border-color .18s ease,transform .18s ease}
  .header-socials a:hover{background:#c93431;color:#fff;border-color:#c93431;transform:translateY(-1px)}
  .header-socials svg{width:16px;height:16px;fill:currentColor}
  @media(max-width:1180px){.header-socials{display:none}}
`;
document.head.appendChild(socialStyles);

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
        <div class="lukac-calendar__status">${reservedCount ? `${reservedCount} date${reservedCount > 1 ? 's' : ''} déjà réservée${reservedCount > 1 ? 's' : ''} ce mois-ci` : 'Toutes les dates futures sont disponibles'}</div>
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
            feedback.textContent='✓ Cette date est disponible.';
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
    .catch(()=>{});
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
      if (confirmed) return;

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
