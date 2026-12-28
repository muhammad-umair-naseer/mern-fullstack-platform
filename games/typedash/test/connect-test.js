'use strict';
/**
 * "Sign in with Cortexis" (public/js/cx-connect.js) without a browser: the
 * state check, the # part leaving the address bar, ?signin=auto asking once,
 * and the game server taking a token once. All four games ship the same files.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const GAMES = { 'gotcha-rush': 'gr_account_v1', typedash: 'td_account_v1', pickparty: 'pp.cx', 'sketch-and-guess': 'sg_cx' };
const file = (g, p) => path.join(__dirname, '..', '..', g, p);
const source = fs.readFileSync(file('typedash', 'public/js/cx-connect.js'), 'utf8');
const tick = () => new Promise((r) => setTimeout(r, 20));

/** One page load. `tab` (sessionStorage) and `local` outlive it, as in a browser tab. */
function load(url, { tab = new Map(), local = new Map(), framed = false } = {}) {
  const store = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
  const page = { went: [], posted: [], tab, local, els: {} };
  let at = new URL(url);
  const location = { replace: (u) => page.went.push(u), assign: (u) => page.went.push(u) };
  for (const k of ['pathname', 'search', 'hash', 'origin']) Object.defineProperty(location, k, { get: () => at[k] });
  const el = (id) => (page.els[id] = page.els[id] || {});
  const window = { addEventListener() {} };
  window.self = window;
  window.top = framed ? {} : window;
  window.parent = { postMessage: (m, o) => page.posted.push([m.type, o]) };
  vm.runInNewContext(source, {
    window, location, URL, URLSearchParams, crypto: globalThis.crypto, console: { warn() {} }, setTimeout: () => 0,
    history: { state: null, replaceState: (s, t, u) => { at = new URL(u, at); } },
    document: { currentScript: { dataset: { game: 'typedash', session: 'td_account_v1' } }, documentElement: { style: {} }, getElementById: el },
    sessionStorage: store(tab), localStorage: store(local),
    fetch: async () => ({ ok: true, json: async () => ({ siteUrl: 'https://site.example', ssoReady: true, parentOrigins: ['https://site.example'] }) }),
  });
  page.cx = window.cxConnect;
  page.url = () => at.href;
  return page;
}
const G = 'https://game.example';
const back = (hash) => `${G}/cx-return.html#${hash}`;

(async () => {
  /* the button: a random state, saved in this tab, and the website's page */
  const tab = new Map();
  const one = load(`${G}/app/race?room=ABCD`, { tab });
  assert.strictEqual(await one.cx.signIn({ rejoin: 'ABCD' }), true);
  const to = new URL(one.went[0]);
  const state = to.searchParams.get('state');
  assert.strictEqual(to.origin + to.pathname, 'https://site.example/games/connect');
  assert.deepStrictEqual([to.searchParams.get('game'), to.searchParams.get('mode')], ['typedash', 'ask']);
  assert.match(state, /^[0-9a-f]{48}$/);
  const two = load(`${G}/`); await two.cx.signIn();
  assert.notStrictEqual(new URL(two.went[0]).searchParams.get('state'), state, 'a new state each time');

  /* the way back: hash gone at once, token used once, room and page kept */
  const run = async (page) => { const got = []; await page.cx.finish(async (t) => { got.push(t); return true; }); return got; };
  for (const bad of ['cx_token=evil', 'cx_token=evil&state=', `cx_token=evil&state=${'0'.repeat(48)}`, `cx_token=evil&state=${state.slice(1)}`]) {
    const p = load(back(bad), { tab: new Map(tab) });
    assert.strictEqual(p.url(), `${G}/cx-return.html`, 'the # part goes even when it is refused');
    assert.deepStrictEqual(await run(p), [], `refused: ${bad}`);
    assert.deepStrictEqual(p.went, ['/']);
  }
  assert.deepStrictEqual(await run(load(back(`cx_token=evil&state=${state}`))), [], 'another tab never asked');
  const old = new Map(tab);
  old.set('cx_connect', JSON.stringify({ ...JSON.parse(old.get('cx_connect')), at: Date.now() - 31 * 60 * 1000 }));
  assert.deepStrictEqual(await run(load(back(`cx_token=t&state=${state}`), { tab: old })), [], 'a state older than 30 minutes');

  const home = load(back(`cx_token=good&state=${state}`), { tab });
  assert.strictEqual(home.url(), `${G}/cx-return.html`, 'gone before finish() runs');
  assert.deepStrictEqual(await run(home), ['good']);
  assert.deepStrictEqual(home.went, ['/app/race?room=ABCD'], 'back to the page they left');
  assert.deepStrictEqual([home.cx.takeRejoin(), home.cx.takeRejoin()], ['ABCD', null], 'the room, once');
  assert.deepStrictEqual(await run(load(back(`cx_token=again&state=${state}`), { tab })), [], 'a state works once');
  for (const p of ['https://evil.example/x', '//evil.example', 'javascript:alert(1)', '/cx-return.html']) assert.strictEqual(home.cx.safePath(p), '/', p);
  console.log('✓ state: match, missing, wrong, expired, other tab, reused; hash removed; back to the room');

  /* a refused exchange says so instead of going round again */
  const t3 = new Map();
  const p3 = load(`${G}/`, { tab: t3 }); await p3.cx.signIn();
  const failed = load(back(`cx_token=x&state=${new URL(p3.went[0]).searchParams.get('state')}`), { tab: t3 });
  await failed.cx.finish(async () => false);
  assert.deepStrictEqual([failed.went.length, failed.els['cx-failed'].hidden], [0, false]);

  /* ?signin=auto: once per tab, never for a signed-in player or in the frame */
  const t4 = new Map();
  const auto = load(`${G}/?signin=auto&room=WXYZ`, { tab: t4 }); await tick();
  assert.strictEqual(auto.url(), `${G}/?room=WXYZ`, '?signin is taken off');
  assert.strictEqual(new URL(auto.went[0]).searchParams.get('mode'), 'auto');
  const guest = load(back(`cx_guest=1&state=${new URL(auto.went[0]).searchParams.get('state')}`), { tab: t4 });
  assert.deepStrictEqual(await run(guest), []);
  assert.deepStrictEqual(guest.went, ['/?room=WXYZ'], 'a guest lands on the room they opened');
  for (const [why, opts] of [['a second time in this tab', { tab: t4 }], ['signed in', { local: new Map([['td_account_v1', '{"id":"cx_5"}']]) }], ['in the frame', { framed: true }]]) {
    const p = load(`${G}/?signin=auto`, opts); await tick();
    assert.deepStrictEqual(p.went, [], `auto does nothing: ${why}`);
  }
  const framed = load(`${G}/`, { framed: true }); await framed.cx.signIn();
  assert.deepStrictEqual([framed.went, framed.posted], [[], [['cortexis:sign-in', 'https://site.example']]], 'the frame asks its parent instead');
  console.log('✓ auto: once per tab, keeps the room link, never loops');

  /* every game: the same client and server files, wired with its own id */
  for (const [game, session] of Object.entries(GAMES)) {
    if (!fs.existsSync(file(game, 'server/cx.js'))) continue;   // checked out on its own
    for (const f of ['public/js/cx-connect.js', 'server/cx.js']) assert.strictEqual(fs.readFileSync(file(game, f), 'utf8'), fs.readFileSync(file('typedash', f), 'utf8'), `${game}/${f} drifted`);
    const tag = `src="/js/cx-connect.js" data-game="${game}" data-session="${session}"`;
    for (const f of ['public/index.html', 'public/cx-return.html']) assert.ok(fs.readFileSync(file(game, f), 'utf8').includes(tag), `${game}/${f} loads cx-connect.js`);
    assert.ok(fs.readFileSync(file(game, 'server/index.js'), 'utf8').includes(`takeGameToken(`), `${game} uses tokens up`);
    const cx = require(file(game, 'server/cx.js'));
    const token = cx.signGameToken({ game, sub: '7' });
    const other = Object.keys(GAMES).find((g) => g !== game);
    assert.throws(() => cx.takeGameToken(token, other), /another game/);
    assert.strictEqual(cx.takeGameToken(token, game).sub, '7');
    assert.throws(() => cx.takeGameToken(token, game), /already used/);
    assert.throws(() => cx.takeGameToken(cx.signGameToken({ game, sub: '7', jti: null }), game), /no id/);
    assert.throws(() => cx.takeGameToken(cx.signGameToken({ sub: '7' }), game), /another game/);
    assert.throws(() => cx.takeGameToken(cx.signGameToken({ game, sub: '7', now: Date.now() - 100e3 }), game), /too old/, 'minted before this server started');
    assert.throws(() => cx.takeGameToken(cx.signGameToken({ game, sub: '7', now: Date.now() - 200e3 }), game), /expired/);
  }
  console.log('✓ tokens: one use, one game, two minutes, in every game');
})().catch((e) => { console.error('✗', e); process.exit(1); });
