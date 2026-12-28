/**
 * The four games a player can be signed in to, and where each one lives. This
 * is the only list /games/connect trusts: an address is never taken from a URL.
 *
 * In production the address is the GAME_ORIGINS entry (already set for the CSP)
 * whose first host label is the game's; without one the game has no address and
 * the connect page refuses it. In development it is the game's own port.
 */
const GAMES = {
  'gotcha-rush': { title: 'Gotcha Rush', host: 'gotcha', port: 3001 },
  typedash: { title: 'TypeDash', host: 'typedash', port: 4001 },
  pickparty: { title: 'PickParty', host: 'pickparty', port: 5001 },
  'sketch-and-guess': { title: 'Sketch & Guess', host: 'sketch', port: 7001 },
};

export const isGame = (id) => typeof id === 'string' && Object.hasOwn(GAMES, id);

/** { id, title, url } for a known game with a configured address, else null. */
export const gameSite = (id, { hostname = 'localhost', env = process.env } = {}) => {
  if (!isGame(id)) return null;
  const { title, host, port } = GAMES[id];
  if (env.NODE_ENV !== 'production') return { id, title, url: `http://${hostname}:${port}` };
  for (const entry of (env.GAME_ORIGINS || '').split(',')) {
    try {
      const url = new URL(entry.trim());
      if (url.protocol === 'https:' && url.hostname.split('.')[0] === host) return { id, title, url: url.origin };
    } catch { /* blank or malformed entry */ }
  }
  return null;
};
