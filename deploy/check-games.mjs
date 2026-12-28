// Opens the four live games in a real browser after a deploy. Run it on the
// server through deploy/server/check-games.sh. It fails when
//  - a script or stylesheet of a game has no version in its address, or is not
//    byte for byte what the game's own server serves (an old cached copy)
//  - a page logs a console error, throws, or cannot load one of its files
//  - "Sign in with Cortexis" does not open the website's login form
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import http from 'node:http';

const puppeteer = createRequire(new URL('../client/package.json', import.meta.url))('puppeteer-core');
const DOMAIN = 'cortexissolutionhub.com';
const GAMES = [
  { name: 'Gotcha Rush', host: 'gotcha', port: 3001, pages: ['/', '/rankings'], signIn: '/sign-in', button: '#si-submit' },
  { name: 'TypeDash', host: 'typedash', port: 4001, pages: ['/', '/app', '/practice', '/embed'], signIn: '/app/signin', button: '#si-submit' },
  { name: 'PickParty', host: 'pickparty', port: 5001, pages: ['/'], signIn: '/#/profile', button: '#cx-signin' },
  { name: 'Sketch & Guess', host: 'sketch', port: 7001, pages: ['/', '/gallery'], signIn: '/', button: '#cxSignIn' },
];
const sha = (body) => createHash('sha256').update(body).digest('hex');
/** The same address straight from the game's server, past Cloudflare. */
const fromServer = (port, host, path) => new Promise((resolve, reject) => {
  http.get({ host: '127.0.0.1', port, path, headers: { host } }, (res) => {
    const parts = [];
    res.on('data', (d) => parts.push(d)).on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(parts) })).on('error', reject);
  }).on('error', reject);
});

async function checkGame(browser, { name, host, port, pages, signIn, button }) {
  const problems = new Set();
  const compared = new Map();
  const site = `https://${host}.${DOMAIN}`;
  const context = await browser.createBrowserContext();   // a first visit: nothing cached
  const compare = async (res) => {
    const url = new URL(res.url());
    if (url.origin !== site || !['script', 'stylesheet'].includes(res.request().resourceType())) return;
    if (!url.pathname.startsWith('/v/')) problems.add(`no version in the address: ${url.pathname}`);
    if (res.status() !== 200) { problems.add(`${url.pathname} answered ${res.status()}`); return; }
    const [body, own] = await Promise.all([res.buffer(), fromServer(port, `${host}.${DOMAIN}`, url.pathname + url.search)]);
    if (own.status !== 200 || sha(body) !== sha(own.body)) problems.add(`not the server's file: ${url.pathname}`);
    compared.set(url.pathname, true);
  };
  const open = async (path) => {
    const page = await context.newPage();
    const work = [];
    page.on('response', (res) => work.push(compare(res).catch((e) => problems.add(`could not compare ${res.url()}: ${e.message}`))));
    page.on('console', (m) => { if (m.type() === 'error') problems.add(`${path} console: ${m.text()} ${m.location().url || ''}`); });
    page.on('pageerror', (e) => problems.add(`${path} error: ${e.message}`));
    page.on('requestfailed', (r) => { if (r.url().startsWith(site) && r.failure()?.errorText !== 'net::ERR_ABORTED') problems.add(`${path} could not load ${r.url()}`); });
    await page.goto(site + path, { waitUntil: 'load', timeout: 45000 });
    await new Promise((r) => setTimeout(r, 3000));   // late imports, sockets, the service worker
    await Promise.all(work);
    return page;
  };
  try {
    for (const path of pages) await (await open(path)).close();
    const page = await open(signIn);
    await page.waitForSelector(button, { visible: true, timeout: 15000 });
    await page.$eval(button, (b) => setTimeout(() => b.click(), 0));
    const opened = await page.waitForFunction((d) => location.host === d && location.pathname === '/games/connect' && !!document.querySelector('input[type=email]') && !!document.querySelector('input[type=password]'), { timeout: 30000 }, DOMAIN).then(() => true, () => false);
    if (!opened) problems.add(`"Sign in with Cortexis" did not open the login page (stopped at ${new URL(page.url()).origin + new URL(page.url()).pathname})`);
    if (compared.size < 5) problems.add(`only ${compared.size} files seen: the page did not start`);
  } catch (e) {
    problems.add(e.message);
  }
  await context.close();
  console.log(problems.size ? `FAIL ${name}\n  - ${[...problems].join('\n  - ')}` : `ok   ${name}: ${compared.size} files match the server, no errors, sign-in opens the login page`);
  return problems.size;
}

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: true, args: ['--no-sandbox'] });
const failed = (await Promise.all(GAMES.map((g) => checkGame(browser, g)))).filter(Boolean).length;
await browser.close();
if (failed) { console.error(`GAME CHECK FAILED: ${failed} of ${GAMES.length} games.`); process.exit(1); }
console.log('All four games are fine.');
