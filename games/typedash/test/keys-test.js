/** Your slow keys (public/js/keys.js): what counts as slow, and the drill made from it. */
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

(async () => {
  const { KeyStats, drillText } = await import(pathToFileURL(path.join(__dirname, '../public/js/keys.js')).href);
  const mem = {};
  const store = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  const s = new KeyStats(store);
  assert.deepEqual(s.slow(), [], 'nothing is slow before anything is typed');
  for (let i = 0; i < 20; i++) {
    for (const l of 'etaoinshrdlu') s.add(l, true, 180);
    s.add('f', true, 420);                   // slow
    s.add('p', i % 3 !== 0, 190);            // quick but often missed
    s.add('e', true, 9000);                  // a pause is not a slow key
    s.add('E', true, 900);                   // nor is a capital
    s.add('é', true, 180);                   // an accent counts for its plain letter
  }
  assert.deepEqual(s.slow(), ['f', 'p']);
  assert.ok(Math.abs(s.keys.e[3] - 180) < 1);
  s.save();
  assert.deepEqual(new KeyStats(store).slow(), ['f', 'p'], 'kept between visits');
  mem.td_keys = '{"e":["<b>",1,2,3],"f":7}';
  assert.deepEqual(new KeyStats(store).keys, {}, 'a damaged save is ignored');
  for (let i = 0; i < 80; i++) s.add('f', true, 150);
  assert.ok(!s.slow().includes('f'), 'practice clears a key');

  const texts = ['The puffin found fifty paper pieces of fluff, and the sun shone.', 'Apples happen; puppies flop.'];
  const words = drillText(texts, ['f', 'p'], 10, () => 0).split(' ');
  assert.ok(words.length >= 8 && new Set(words).size === words.length && words.every((w) => /[fp]/.test(w)), words.join(' '));
  const { PASSAGES } = require('../server/passages.js');
  for (const lang of ['en', 'es', 'de', 'fr', 'pt', 'id', 'tr']) {
    const t = drillText(PASSAGES.filter((p) => p.lang === lang && p.category === 'prose').map((p) => p.text), ['f', 'p', 'b', 'g']);
    assert.equal(t.split(' ').length, 24, `${lang}: a full drill`);
  }
  console.log('slow keys: all passed');
})().catch((e) => { console.error(e); process.exit(1); });
