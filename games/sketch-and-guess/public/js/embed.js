// Cortexis website embedding helper
(function () {
  const embedded = (() => {
    try {
      return window.self !== window.top;
    } catch (_) {
      return true;
    }
  })();
  if (!embedded) return;
  document.documentElement.classList.add('in-frame');

  // 1. Report size to parent GameFrame so it can size the iframe dynamically
  const MAX_HEIGHT = 1400;
  let lastH = 0;
  function reportSize() {
    const doc = document.documentElement;
    const h = Math.min(MAX_HEIGHT, Math.ceil(Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0)));
    if (Math.abs(h - lastH) <= 4) return;
    lastH = h;
    try {
      window.parent.postMessage({ type: 'cortexis:size', height: h }, '*');
    } catch (_) {}
  }

  window.addEventListener('resize', reportSize);
  window.addEventListener('hashchange', () => setTimeout(reportSize, 60));
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => reportSize());
    if (document.body) ro.observe(document.body);
  }
  setTimeout(reportSize, 100);
  setInterval(reportSize, 1000);

  // 2. SSO bridge with Cortexis website
  // Only with the configured website: any site can frame the game.
  fetch('/api/auth/config').then((r) => r.json()).then(({ parentOrigins = [] }) => {
    window.addEventListener('message', async (e) => {
      const d = e.data;
      if (!d || typeof d !== 'object' || e.source !== window.parent || !parentOrigins.includes(e.origin)) return;
      if (d.type === 'cortexis:game-token' && typeof d.token === 'string') {
        const r = await window.cxSession.exchange(d.token);
        if (r && r.changed) location.reload();   // the open socket still belongs to the player from before
        else if (r && r.name) {
          const nameInput = document.getElementById('nameInput');
          nameInput.value = r.name;
          nameInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
    });
    for (const origin of parentOrigins) window.parent.postMessage({ type: 'cortexis:need-token' }, origin);
  }).catch(() => {});
})();
