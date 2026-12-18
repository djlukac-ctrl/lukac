(() => {
  const form = document.getElementById('contact-form');
  const feedback = document.getElementById('contact-feedback');
  if (!form || !feedback) return;
  const button = form.querySelector('button[type="submit"]');
  function report(message, error) {
    feedback.textContent = message;
    feedback.toggleAttribute('data-error', error);
    feedback.hidden = false;
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled || !form.reportValidity()) return;
    if (location.hostname === 'preview.lukac.fr') {
      report('Le formulaire sera activé lors de la mise en ligne du nouveau site.', true);
      return;
    }
    button.disabled = true;
    feedback.hidden = true;
    try {
      const session = await fetch(form.action, {credentials: 'same-origin', cache: 'no-store', headers: {'Accept': 'application/json'}});
      if (!session.ok) throw new Error('Session indisponible');
      const {csrf} = await session.json();
      if (typeof csrf !== 'string') throw new Error('Session indisponible');
      const fields = new FormData(form);
      fields.set('csrf', csrf);
      const response = await fetch(form.action, {method: 'POST', body: fields, credentials: 'same-origin', headers: {'Accept': 'application/json'}});
      const result = await response.json();
      if (response.ok && result.ok === true) {
        form.reset();
        report('Merci ! Votre message a bien été envoyé.', false);
      } else {
        report(typeof result.message === 'string' ? result.message : 'L’envoi a échoué. Veuillez réessayer.', true);
      }
    } catch (error) {
      report('Envoi indisponible. Réessayez ou contactez-moi directement par e-mail.', true);
    } finally { button.disabled = false; }
  });
})();
