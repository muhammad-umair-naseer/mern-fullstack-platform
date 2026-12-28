'use strict';
/**
 * The Cortexis session in this browser: sg_token opens the player (app.js),
 * sg_cx is '1' while that player belongs to a Cortexis account (js/cx-connect.js
 * reads it).
 */
window.cxSession = {
  set(on) { try { if (on) localStorage.setItem('sg_cx', '1'); else localStorage.removeItem('sg_cx'); } catch { /* storage blocked */ } },
  get on() { try { return localStorage.getItem('sg_cx') === '1'; } catch { return false; } },
  /** Trade a website game token for this game's session. { name, changed } or null. */
  async exchange(gameToken) {
    try {
      const token = localStorage.getItem('sg_token');
      const res = await fetch('/api/auth/cortexis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameToken, token })
      });
      const data = res.ok ? await res.json() : {};
      if (!data.token) return null;
      localStorage.setItem('sg_token', data.token);
      if (data.name) localStorage.setItem('sg_name', data.name);
      this.set(true);
      return { name: data.name, changed: data.token !== token };
    } catch { return null; }
  }
};
