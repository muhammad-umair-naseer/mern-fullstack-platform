'use strict';
/**
 * Versioned addresses for the browser code. The same file ships in all four games.
 *
 *   /js/main.js  ->  /v/<version>/js/main.js
 *
 * <version> is a hash of all the css and js the game serves, so changed code
 * always gets a new address and no cache (Cloudflare, a browser, a service
 * worker) can pair a page with other code. Imports between modules are
 * relative, so they stay inside their version.
 *
 *   tag(html)               points the page's own css/js links at this version
 *   serve(req, res, path)   answers /v/...; false for every other address
 *
 * In production the files are also kept in keepDir (on the data volume), so the
 * last few releases stay available to players whose page is already open. An
 * address that is not kept is a 404: never other code in its place.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const TYPES = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const PROD = process.env.NODE_ENV === 'production';

/** Every css/js file under `at` (a folder or one file), as address -> bytes. */
function read(at, name, out) {
  if (fs.statSync(at).isDirectory()) for (const f of fs.readdirSync(at).sort()) read(path.join(at, f), name ? `${name}/${f}` : f, out);
  else if (TYPES[path.extname(at)]) out.set(name, fs.readFileSync(at));
  return out;
}

/**
 * sources: { 'js': folder, 'shared/scoring.js': file, ... }
 * keepDir: where releases are kept (null: memory only); keep: how many
 */
function createAssets(sources, { keepDir = null, keep = 6 } = {}) {
  const versions = new Map();   // version -> Map(name -> { body, gz })
  let current;

  function scan() {
    const files = new Map();
    for (const [name, at] of Object.entries(sources)) read(at, name, files);
    const hash = crypto.createHash('sha256');
    for (const [name, body] of files) hash.update(`${name}\0${body.length}\0`).update(body);
    current = hash.digest('hex').slice(0, 12);
    if (!versions.has(current)) versions.set(current, pack(files));
  }
  const pack = (files) => new Map([...files].map(([name, body]) => [name, { body, gz: zlib.gzipSync(body, { level: 9 }) }]));

  /** Save this release beside the earlier ones and drop the oldest. */
  function save() {
    const dir = path.join(keepDir, current);
    if (!fs.existsSync(dir)) {
      const tmp = path.join(keepDir, `tmp-${process.pid}`);
      fs.rmSync(tmp, { recursive: true, force: true });
      for (const [name, { body }] of versions.get(current)) {
        fs.mkdirSync(path.dirname(path.join(tmp, name)), { recursive: true });
        fs.writeFileSync(path.join(tmp, name), body);
      }
      fs.renameSync(tmp, dir);   // whole or not at all
    }
    fs.utimesSync(dir, new Date(), new Date());   // released now, also when it is a rollback
    const kept = fs.readdirSync(keepDir).filter((v) => /^[0-9a-f]{12}$/.test(v))
      .map((v) => [fs.statSync(path.join(keepDir, v)).mtimeMs, v]).sort((a, b) => b[0] - a[0]);
    for (const [, v] of kept.slice(keep)) fs.rmSync(path.join(keepDir, v), { recursive: true, force: true });
    for (const [, v] of kept.slice(0, keep)) if (!versions.has(v)) versions.set(v, pack(read(path.join(keepDir, v), '', new Map())));
  }

  scan();
  if (keepDir) {
    try { save(); } catch (err) { console.error('[assets] could not keep this release for open pages:', err.message); }
  }

  function tag(html) {
    if (!PROD) scan();   // files edited while the server runs
    const files = versions.get(current);
    return String(html).replace(/((?:src|href)=")\/([^"?#]+\.(?:js|css))"/g, (m, attr, name) => (files.has(name) ? `${attr}/v/${current}/${name}"` : m));
  }

  function serve(req, res, urlPath) {
    const m = /^\/v\/([^/]*)\/?(.*)$/.exec(urlPath);
    if (!m) return false;
    const file = versions.get(m[1])?.get(m[2]);
    if (!file) {
      res.writeHead(404, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
      res.end('Not found');
      return true;
    }
    const gzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    const body = gzip ? file.gz : file.body;
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(m[2])], 'Content-Length': body.length, Vary: 'Accept-Encoding',
      'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff',
      ...(gzip ? { 'Content-Encoding': 'gzip' } : {}),
    });
    res.end(req.method === 'HEAD' ? undefined : body);
    return true;
  }

  return { tag, serve, get version() { return current; }, get urls() { return [...versions.get(current).keys()].map((n) => `/v/${current}/${n}`); } };
}

/** Kept on the data volume in production only. */
const keepBeside = (dataFile) => (PROD && dataFile !== ':memory:' ? path.join(path.dirname(path.resolve(dataFile)), 'releases') : null);

module.exports = { createAssets, keepBeside };
