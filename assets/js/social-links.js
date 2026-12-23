(() => {
  const links = [...document.querySelectorAll('a[data-social]')];
  if (!links.length) return;
  const hosts = {
    facebook: ['facebook.com', 'fb.com', 'fb.me'],
    instagram: ['instagram.com'],
    tiktok: ['tiktok.com'],
    discord: ['discord.gg', 'discord.com']
  };
  fetch('/api/site-data.php', { credentials: 'same-origin', cache: 'no-store' })
    .then(response => { if (!response.ok) throw new Error('Social links unavailable'); return response.json(); })
    .then(({ content }) => {
      if (!content) return;
      links.forEach(link => {
        const network = link.dataset.social;
        const key = 'social.' + network;
        if (!Object.prototype.hasOwnProperty.call(content, key)) return;
        const value = String(content[key]).trim();
        if (!value) {
          link.hidden = true;
          link.style.display = 'none';
          return;
        }
        try {
          const url = new URL(value);
          if (url.protocol !== 'https:' || url.username || url.password || url.port ||
              !(hosts[network] || []).some(host => url.hostname === host || url.hostname.endsWith('.' + host))) return;
          if (link.hasAttribute('data-social-review')) url.searchParams.set('sk', 'reviews');
          link.href = url.href;
        } catch (_) { /* Keep the safe HTML fallback. */ }
      });
      document.querySelectorAll('.lc-header-socials, .header-socials, .site-footer__socials').forEach(group => {
        if (![...group.querySelectorAll('a[data-social]')].some(link => !link.hidden)) group.style.display = 'none';
      });
    })
    .catch(() => { /* Keep the original links if the administration is unavailable. */ });
})();
