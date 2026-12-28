/**
 * "Sign in with Cortexis" for a game in its own tab. The same file ships in all
 * four games, as a plain script in <head> so it runs before anything else:
 *
 *   <script src="/js/cx-connect.js" data-game="typedash" data-session="td_account_v1"></script>
 *
 * signIn() keeps a random state in sessionStorage and opens the website's
 * /games/connect in this tab. The website comes back to /cx-return.html with
 * #cx_token=...&state=...: this file takes the # part off the address bar first,
 * then passes the token on only if the state is the one saved here.
 *
 * ?signin=auto (the website's Play links) does the same once per tab without a
 * prompt, for a player who is not signed in. Inside the website's frame nothing
 * leaves the page: the frame's postMessage sign-in does the work.
 *
 * data-session is the localStorage key that says a player is signed in: a game
 * session with a cx_ id, or '1'.
 */
(function () {
  'use strict';
  const { game, session } = document.currentScript.dataset;
  const SAVED = 'cx_connect';
  const TRIED = 'cx_auto_tried';
  const REJOIN = 'cx_rejoin';
  const MAX_AGE_MS = 30 * 60 * 1000;   // time to find a password or open a new account
  const RETURN_PAGE = '/cx-return.html';

  const tab = {
    get(k) { try { return sessionStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); return sessionStorage.getItem(k) === v; } catch (_) { return false; } },
    del(k) { try { sessionStorage.removeItem(k); } catch (_) { /* blocked */ } },
  };
  const embedded = (() => { try { return window.self !== window.top; } catch (_) { return true; } })();
  const signedIn = () => {
    try { const v = localStorage.getItem(session) || ''; return v === '1' || /"id":"cx_/.test(v); } catch (_) { return false; }
  };

  /** A path in this game, or '/': never another site, never the return page. */
  function safePath(path) {
    try {
      const u = new URL(path, location.origin);
      if (u.origin === location.origin && u.pathname !== RETURN_PAGE) return u.pathname + u.search + u.hash;
    } catch (_) { /* not a path */ }
    return '/';
  }

  /** What the website sent back, checked against what this tab saved. The state is good for one return. */
  function readReturn(hash, now = Date.now()) {
    const q = new URLSearchParams(String(hash || '').replace(/^#/, ''));
    let saved = null;
    try { saved = JSON.parse(tab.get(SAVED)); } catch (_) { /* damaged */ }
    const ok = !!saved && typeof saved.state === 'string' && saved.state.length >= 32
      && q.get('state') === saved.state && now - saved.at >= 0 && now - saved.at < MAX_AGE_MS;
    if (!ok) return { ok: false, token: null, back: '/', auto: false, country: null };
    tab.del(SAVED);
    if (saved.rejoin) tab.set(REJOIN, saved.rejoin);
    return { ok: true, token: q.get('cx_token') || null, back: safePath(saved.back), auto: saved.auto === true, country: saved.country || null };
  }

  const config = () => fetch('/api/auth/config', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`config ${r.status}`))));

  async function open(mode, { back, rejoin = null, country = null } = {}) {
    const path = safePath(back || location.pathname + location.search + location.hash);
    const conf = await config();
    const site = new URL(conf.siteUrl);
    if (!conf.ssoReady || !/^https?:$/.test(site.protocol)) throw new Error('sign-in is off');
    const state = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('');
    if (!tab.set(SAVED, JSON.stringify({ state, back: path, rejoin, country, auto: mode === 'auto', at: Date.now() }))) throw new Error('no session storage');
    const url = `${site.origin}/games/connect?${new URLSearchParams({ game, state, mode })}`;
    if (mode === 'auto') location.replace(url); else location.assign(url);
  }

  /**
   * The "Sign in with Cortexis" button. back: the page to return to; rejoin: the
   * code of a room to join again there; country: one picked before signing in.
   * Resolves false when sign-in could not be opened.
   */
  async function signIn(opts) {
    try {
      if (!embedded) { await open('ask', opts); return true; }
      const conf = await config();
      for (const origin of conf.parentOrigins || []) window.parent.postMessage({ type: 'cortexis:sign-in' }, origin);
      return true;
    } catch (err) {
      console.warn('[cx-connect]', err.message);
      return false;
    }
  }

  /** The code of the room to join again after signing in, once. */
  function takeRejoin() {
    const code = tab.get(REJOIN);
    tab.del(REJOIN);
    return /^[A-Za-z0-9]{4,8}$/.test(code || '') ? code : null;
  }

  // The website's answer: off the address bar before anything else happens.
  let hash = null;
  if (location.pathname === RETURN_PAGE) {
    hash = location.hash;
    history.replaceState(null, '', RETURN_PAGE);
  }

  /** cx-return.html: exchange(token, { country }) resolves true when signed in. */
  async function finish(exchange) {
    const r = readReturn(hash);
    hash = null;
    const leave = () => location.replace(r.back);
    if (!r.ok || !r.token) return leave();
    const ok = await exchange(r.token, r).catch(() => false);
    if (ok || r.auto) return leave();
    document.getElementById('cx-wait').hidden = true;
    document.getElementById('cx-failed').hidden = false;
    document.getElementById('cx-back').href = r.back;
  }

  window.cxConnect = { signIn, finish, takeRejoin, readReturn, safePath, embedded };

  const params = new URLSearchParams(location.search);
  if (params.has('signin')) {
    const auto = params.get('signin') === 'auto';
    params.delete('signin');
    const rest = params.toString();
    history.replaceState(history.state, '', location.pathname + (rest ? `?${rest}` : '') + location.hash);
    // Marked before leaving, so whatever comes back, this tab never asks twice.
    if (auto && !embedded && !signedIn() && !tab.get(TRIED) && tab.set(TRIED, '1')) {
      const root = document.documentElement;
      const show = () => { root.style.visibility = ''; };
      root.style.visibility = 'hidden';   // no flash of the guest page on the way
      setTimeout(show, 4000);
      window.addEventListener('pageshow', (e) => { if (e.persisted) show(); });
      open('auto').catch(show);
    }
  }
})();
