'use strict';
/**
 * Versioned css/js addresses (server/assets.js), against each of the four real
 * servers in production mode: every code address in every page is versioned and
 * answers with the file on disk, also through imports; an unknown version is a
 * 404; earlier releases stay available after a deploy, up to the limit.
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const root = (g, p = '') => path.join(__dirname, '..', '..', g, p);
const GAMES = {
  'gotcha-rush': { data: 'DATA_FILE', pages: ['/', '/sign-in', '/cx-return.html'] },
  typedash: { data: 'DATA_FILE', pages: ['/', '/app', '/app/signin', '/how', '/practice', '/embed', '/cx-return.html', '/no-such-page'] },
  pickparty: { data: 'DATA_FILE', pages: ['/', '/cx-return.html'] },
  'sketch-and-guess': { data: 'DB_PATH', pages: ['/', '/room/ABC123', '/gallery', '/leaderboard', '/cx-return.html'] },
};
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'assets-'));
const SRC = { 'vendor/gif/': 'node_modules/gif.js/dist/', 'socket.io/': 'node_modules/socket.io/client-dist/', 'shared/': 'shared/' };
const onDisk = (game, name) => {
  const from = Object.keys(SRC).find((p) => name.startsWith(p));
  return fs.readFileSync(root(game, from ? SRC[from] + name.slice(from.length) : `public/${name}`), 'utf8');
};

async function check(game, { data, pages }, port) {
  const dir = path.join(tmp, game);
  fs.mkdirSync(path.join(dir, 'releases', 'aaaaaaaaaaaa', 'js'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'releases', 'aaaaaaaaaaaa', 'js', 'main.js'), 'export const release = "before";');
  for (let i = 0; i < 7; i++) {   // more old releases than are kept
    const old = path.join(dir, 'releases', `bbbbbbbbbbb${i}`);
    fs.mkdirSync(old); fs.utimesSync(old, 1000 + i, 1000 + i);
  }
  const env = { ...process.env, NODE_ENV: 'production', PORT: String(port), HOST: '127.0.0.1', GAME_SSO_SECRET: 'a-test-secret-that-is-at-least-32-characters', CORTEXIS_SITE_URL: 'https://site.example', [data]: path.join(dir, 'data.db') };
  const child = spawn(process.execPath, ['server/index.js'], { cwd: root(game), env, stdio: ['ignore', 'ignore', 'pipe'] });
  let log = ''; child.stderr.on('data', (d) => { log += d; });
  try {
    const base = `http://127.0.0.1:${port}`;
    for (let i = 0; ; i++) { try { await fetch(base); break; } catch (e) { if (i > 100) throw new Error(`${game} did not start: ${log}`); await new Promise((r) => setTimeout(r, 100)); } }
    const seen = new Map();
    const get = async (url) => {
      if (seen.has(url)) return;
      const r = await fetch(base + url);
      const body = await r.text();
      seen.set(url, body);
      const [, version, name] = /^\/v\/([0-9a-f]{12})\/(.+)$/.exec(url) || assert.fail(`${game}: ${url} has no version`);
      assert.strictEqual(r.status, 200, url);
      assert.match(r.headers.get('cache-control'), /immutable/);
      assert.strictEqual(body, onDisk(game, name), `${game}: ${url} is the file on disk`);
      assert.ok(!/(?:from|import)\s*\(?\s*['"]\//.test(body), `${name}: imports are relative, so they stay in their version`);
      if (name.endsWith('.js')) for (const m of body.matchAll(/^\s*import\s[^'"]*['"](\.[^'"]+)['"]|import\(['"](\.[^'"]+)['"]\)/gm)) await get(new URL(m[1] || m[2], base + url).pathname);
      return version;
    };
    for (const page of pages) {
      const html = await (await fetch(base + page)).text();
      const links = [...html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="(\/[^"]+\.(?:js|css)[^"]*)"/g)].map((m) => m[1]);
      assert.ok(links.length >= 2, `${game}${page} has its code`);
      for (const l of links) await get(l);
      assert.strictEqual(new Set(links.map((l) => l.split('/')[2])).size, 1, `${game}${page}: one version`);
    }
    const version = [...seen.keys()][0].split('/')[2];
    for (const bad of ['/v/cccccccccccc/js/cx-connect.js', `/v/${version}/js/nope.js`, `/v/${version}/..%2f..%2fserver/cx.js`, '/v/', '/v/../js/x']) {
      const r = await fetch(base + bad);
      if (bad.startsWith('/v/..')) continue;   // fetch normalises it away
      assert.deepStrictEqual([r.status, r.headers.get('cache-control')], [404, 'no-store'], `${game}: ${bad}`);
    }
    if (game !== 'sketch-and-guess') assert.strictEqual(await (await fetch(`${base}/v/aaaaaaaaaaaa/js/main.js`)).text(), 'export const release = "before";', 'the release before this one still answers');
    const kept = fs.readdirSync(path.join(dir, 'releases'));
    assert.ok(kept.length === 6 && kept.includes(version) && kept.includes('aaaaaaaaaaaa') && !kept.includes('bbbbbbbbbbb0'), `kept: ${kept}`);
    if (game === 'typedash') {
      const sw = await (await fetch(`${base}/sw.js`)).text();
      assert.ok(sw.includes(`'typedash-${version}'`) && sw.includes(`/v/${version}/js/main.js`) && !/__VERSION__|__CODE__/.test(sw), 'the worker belongs to this release');
    }
    assert.strictEqual(fs.readFileSync(root(game, 'server/assets.js'), 'utf8'), fs.readFileSync(root('typedash', 'server/assets.js'), 'utf8'), `${game}/server/assets.js drifted`);
    console.log(`✓ ${game}: ${seen.size} css/js files, all under /v/${version}/`);
  } finally { child.kill(); }
}

Promise.all(Object.entries(GAMES).filter(([g]) => fs.existsSync(root(g, 'server/index.js'))).map(([g, o], i) => check(g, o, 45310 + i)))
  .catch((e) => { console.error('✗', e); process.exitCode = 1; })
  .finally(() => fs.rmSync(tmp, { recursive: true, force: true }));
