import { api } from './api.js';

/**
 * Signing a player in to a game that runs in its own tab (/games/connect).
 *
 * The site session is kept per tab (lib/api.js), so the tab a game opened in
 * does not have it. It asks the visitor's other Cortexis tabs over a
 * BroadcastChannel, which only pages of this origin can join. A signed-in tab
 * offers, is picked, and sends back a one-use game token; the session itself
 * never leaves its tab.
 */
const CHANNEL = 'cortexis-game-connect';
const OFFER_MS = 700;
const TOKEN_MS = 6000;

export const mintGameToken = async (game) => (await api('/auth/game-token', { method: 'POST', body: { game } })).token;

/** ?game=&state=&mode= as a request, or null when it is not one a game makes. */
export const parseConnect = (search) => {
  const q = new URLSearchParams(search);
  const game = q.get('game') || '';
  const state = q.get('state') || '';
  if (!/^[a-z-]{1,40}$/.test(game) || !/^[A-Za-z0-9_-]{22,128}$/.test(state)) return null;
  return { game, state, auto: q.get('mode') === 'auto' };
};

/**
 * Back to the game, with a token or (without one) as a guest. Everything goes
 * after the #, which browsers never send to a server.
 */
export const returnUrl = (gameUrl, state, token) =>
  `${new URL(gameUrl).origin}/cx-return.html#${new URLSearchParams(token ? { cx_token: token, state } : { cx_guest: '1', state })}`;

/** A game token from another tab that is signed in, or null when none is. */
export const askTabs = (game, { offerMs = OFFER_MS, tokenMs = TOKEN_MS } = {}) => new Promise((resolve) => {
  if (typeof BroadcastChannel === 'undefined') { resolve(null); return; }
  const ch = new BroadcastChannel(CHANNEL);
  const id = crypto.randomUUID();
  let picked = null;
  let timer;
  const done = (token) => { clearTimeout(timer); ch.close(); resolve(token); };
  ch.onmessage = ({ data }) => {
    if (!data || data.id !== id) return;
    if (data.type === 'offer' && !picked) {
      picked = data.tab;
      clearTimeout(timer);
      timer = setTimeout(done, tokenMs, null);
      ch.postMessage({ type: 'pick', id, tab: picked, game });
    } else if (data.type === 'token' && data.tab === picked) done(data.token || null);
  };
  timer = setTimeout(done, offerMs, null);
  ch.postMessage({ type: 'ask', id });
});

/** Answer other tabs' askTabs() while this one is signed in. Returns the stop function. */
export const answerTabs = (mint = mintGameToken) => {
  if (typeof BroadcastChannel === 'undefined') return undefined;
  const ch = new BroadcastChannel(CHANNEL);
  const tab = crypto.randomUUID();
  let open = true;
  ch.onmessage = async ({ data }) => {
    if (!data) return;
    if (data.type === 'ask') ch.postMessage({ type: 'offer', id: data.id, tab });
    else if (data.type === 'pick' && data.tab === tab) {
      const token = await mint(data.game).catch(() => null);
      if (open) ch.postMessage({ type: 'token', id: data.id, tab, token });
    }
  };
  return () => { open = false; ch.close(); };
};
