import { exchangeToken, setCortexis } from './cx-session.js';

// Cortexis website embedding helper
const embedded = (() => {
  try { return window.self !== window.top; } catch (_) { return true; }
})();

export function setupEmbed(net) {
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
    try { window.parent.postMessage({ type: 'cortexis:size', height: h }, '*'); } catch (_) {}
  }

  window.addEventListener('resize', reportSize);
  window.addEventListener('hashchange', () => setTimeout(reportSize, 60));
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => reportSize());
    if (document.body) ro.observe(document.body);
  }
  setTimeout(reportSize, 100);

  // 2. SSO bridge with the Cortexis website, and only with it: any site can
  // frame the game, so messages count only from the configured origins
  fetch('/api/auth/config').then((r) => r.json()).then(({ parentOrigins = [] }) => {
    window.addEventListener('message', async (e) => {
      const d = e.data;
      if (!d || typeof d !== 'object' || e.source !== window.parent || !parentOrigins.includes(e.origin)) return;
      if (d.type === 'cortexis:game-token' && typeof d.token === 'string') {
        const session = await exchangeToken(d.token);
        if (session) hello(net, session.token);
      } else if (d.type === 'cortexis:signed-out') signOut(net);
    });
    for (const origin of parentOrigins) window.parent.postMessage({ type: 'cortexis:need-token' }, origin);
  }).catch(() => {});
}

function hello(net, token) {
  if (net && net.ws && net.ws.readyState === 1) net.send({ type: 'hello', token, tz: new Date().getTimezoneOffset() });
}

/** Back to a fresh guest in this browser. */
export function signOut(net) {
  try { localStorage.removeItem('pp.token'); } catch { /* private mode */ }
  setCortexis(false);
  hello(net, null);
}
