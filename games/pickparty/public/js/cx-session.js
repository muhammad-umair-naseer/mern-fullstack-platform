// The Cortexis session in this browser: pp.token opens the account (net.js),
// pp.cx is '1' while that account is a Cortexis one (js/cx-connect.js reads it).
export const setCortexis = (on) => { try { if (on) localStorage.setItem('pp.cx', '1'); else localStorage.removeItem('pp.cx'); } catch { /* private mode */ } };

/** Trade a website game token for this game's own session, folding in the guest we were. The new session, or null. */
export async function exchangeToken(gameToken) {
  try {
    const token = localStorage.getItem('pp.token');
    const region = (navigator.language || '').split('-')[1];
    const res = await fetch('/api/auth/cortexis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameToken, token, country: region }),
    });
    const data = res.ok ? await res.json() : {};
    if (!data.token) return null;
    localStorage.setItem('pp.token', data.token);
    setCortexis(true);
    return data;
  } catch { return null; }
}
