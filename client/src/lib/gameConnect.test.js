import { answerTabs, askTabs, parseConnect, returnUrl } from './gameConnect.js';

const state = 'a'.repeat(32);

test('a connect request needs a game id and a random state', () => {
  expect(parseConnect(`?game=typedash&state=${state}&mode=auto`)).toEqual({ game: 'typedash', state, auto: true });
  expect(parseConnect(`?game=typedash&state=${state}&mode=ask`).auto).toBe(false);
  for (const bad of ['', '?game=typedash', '?game=typedash&state=short', `?state=${state}`, `?game=https://evil.example&state=${state}`, `?game=typedash&state=${'a'.repeat(30)}%23x`])
    expect(parseConnect(bad)).toBe(null);
});

test('the token travels after the #, never in the query', () => {
  const url = new URL(returnUrl('https://typedash.example.com', state, 'h.p.s'));
  expect(url.origin).toBe('https://typedash.example.com');
  expect(url.search).toBe('');
  expect(Object.fromEntries(new URLSearchParams(url.hash.slice(1)))).toEqual({ cx_token: 'h.p.s', state });
  expect(returnUrl('https://typedash.example.com', state, null)).not.toContain('cx_token');
});

test('one signed-in tab answers another; nobody signed in means null', async () => {
  const fast = { offerMs: 60, tokenMs: 500 };
  expect(await askTabs('typedash', fast)).toBe(null);
  const asked = [];
  const mint = async (game) => { asked.push(game); return `token-for-${game}`; };
  const stops = [answerTabs(mint), answerTabs(mint)];
  expect(await askTabs('typedash', fast)).toBe('token-for-typedash');
  expect(asked).toEqual(['typedash']);   // only the picked tab mints
  stops.forEach((stop) => stop());
  const stop = answerTabs(async () => { throw new Error('session revoked'); });
  expect(await askTabs('typedash', fast)).toBe(null);
  stop();
});
