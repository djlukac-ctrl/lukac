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
    .catch(() => { /* Keep the original links if the administration is unavailable. */ })
    .finally(initTikTokLive);

  function initTikTokLive() {
    // Ne jamais afficher le live de Luka C sur un autre compte configuré dans le CMS.
    const targets = links.filter(link => {
      if (link.hidden || link.dataset.social !== 'tiktok' || !link.closest('.lc-header-socials')) return false;
      try {
        const url = new URL(link.href);
        return (url.hostname === 'tiktok.com' || url.hostname === 'www.tiktok.com') &&
          /^\/@djluka\.c\/?$/i.test(url.pathname);
      } catch (_) { return false; }
    }).map(link => ({ link, href: link.href, label: link.getAttribute('aria-label'), title: link.getAttribute('title') }));
    if (!targets.length) return;

    const style = document.createElement('style');
    style.textContent = `
      .lc-header-socials a.lc-tiktok-live{position:relative;background:#e60020;color:#fff;border-color:#e60020;z-index:1}
      .lc-header-socials a.lc-tiktok-live::before{content:'';position:absolute;inset:-3px;border:2px solid #e60020;border-radius:50%;pointer-events:none;animation:lc-tiktok-pulse 1.8s ease-out infinite}
      .lc-header-socials a.lc-tiktok-live::after{content:'LIVE';position:absolute;left:50%;bottom:-7px;transform:translateX(-50%);background:#e60020;color:#fff;border:1px solid #fff;border-radius:4px;padding:1px 4px;font:800 9px/1.1 Arial,sans-serif;letter-spacing:.03em;pointer-events:none}
      @keyframes lc-tiktok-pulse{0%{transform:scale(1);opacity:.85}100%{transform:scale(1.35);opacity:0}}
      @media(prefers-reduced-motion:reduce){.lc-header-socials a.lc-tiktok-live::before{animation:none;opacity:.5}}
    `;
    document.head.appendChild(style);

    let expiryTimer, checking = false;
    const restoreAttribute = (link, name, value) => value === null ? link.removeAttribute(name) : link.setAttribute(name, value);
    function setLive(live, expiresAt = 0) {
      clearTimeout(expiryTimer);
      for (const { link, href, label, title } of targets) {
        link.classList.toggle('lc-tiktok-live', live);
        link.href = live ? 'https://www.tiktok.com/@djluka.c/live' : href;
        if (live) {
          link.setAttribute('aria-label', 'Luka C est en direct sur TikTok (nouvel onglet)');
          link.setAttribute('title', 'Rejoindre le live TikTok');
        } else {
          restoreAttribute(link, 'aria-label', label);
          restoreAttribute(link, 'title', title);
        }
      }
      if (live) expiryTimer = setTimeout(() => setLive(false), Math.max(0, expiresAt * 1000 - Date.now()));
    }
    async function refresh() {
      if (checking || document.hidden) return;
      checking = true;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch('/api/tiktok-live.php', { cache: 'no-store', credentials: 'same-origin', signal: controller.signal });
        if (!response.ok) throw new Error('Live status unavailable');
        const status = await response.json();
        const expiry = Number(status.expires_at);
        const live = status.live === true && Number.isFinite(expiry) && expiry * 1000 > Date.now() && expiry * 1000 <= Date.now() + 190000;
        setLive(live, expiry);
      } catch (_) { setLive(false); }
      finally { clearTimeout(timeout); checking = false; }
    }
    refresh();
    setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  }
})();
