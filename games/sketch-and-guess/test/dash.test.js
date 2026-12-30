'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { openDb, createStore } = require('../server/db');
const { createRanking } = require('../server/ranking');
const { createDash, dailySet, DAILY_COUNT, DAILY_MS, DASH_MS } = require('../server/dash');
const doodles = require('../server/doodles');
const words = require('../server/words');

function setup() {
  const db = openDb(':memory:');
  const ranking = createRanking(db); // first: the store reads its tables
  const store = createStore(db);
  const clock = { t: Date.UTC(2026, 11, 31, 12) };
  const dash = createDash(db, ranking, { now: () => clock.t });
  const player = (name) => { const p = store.getOrCreatePlayer(name.padEnd(32, '0')); store.updatePlayer(p.id, name, 1); return { id: p.id, name, avatar: 1 }; };
  return { dash, ranking, clock, player, store, db };
}

test('every doodle unpacks onto the board, and its word can be masked and guessed', () => {
  assert.ok(doodles.WORDS.length > 200);
  for (const w of doodles.WORDS) {
    assert.match(w, words.WORD_RE);
    assert.ok(doodles.matches(w.toUpperCase(), w));
    doodles.BANK[w].art.forEach((_, i) => {
      for (const s of doodles.strokes(w, i)) assert.ok(s.length >= 2 && s.length % 2 === 0 && s.every((n) => n >= 0 && n <= 1), w);
    });
  }
  assert.ok(doodles.matches('sofa', 'couch') && doodles.matches('T shirt', 't-shirt') && !doodles.matches('cat', 'dog'));
});

test('the daily is the same for everyone, changes each day, and has no repeats', () => {
  assert.deepEqual(dailySet('2026-12-31'), dailySet('2026-12-31'));
  assert.notDeepEqual(dailySet('2026-12-31'), dailySet('2027-01-01'));
  assert.equal(new Set(dailySet('2026-12-31').map((d) => d.word)).size, DAILY_COUNT);
});

test('daily: the word is never sent early, quick answers score more, and it can be played once', () => {
  const { dash, clock, player, ranking } = setup();
  const a = player('ann');
  const set = dailySet('2026-12-31');
  let deal = dash.start(a, 'daily');
  const run = dash.find(a, deal.run);
  assert.equal(dash.find(player('bob'), deal.run), null, 'a run belongs to one player');
  assert.ok(!JSON.stringify(deal).includes(`"${set[0].word}"`));
  const pts = [];
  for (let i = 0; i < DAILY_COUNT; i++) {
    clock.t += i === 1 ? 20_000 : 2_000;
    if (i === 1) assert.ok(/\p{L}/u.test(dash.hint(run).mask.replace(/[_ -]/g, '')) || set[1].word.length < 4, 'waiting earns a letter');
    assert.equal(dash.guess(run, 'zzzzzz').open, true);
    const r = i === 2 ? dash.skip(run) : dash.guess(run, set[i].word);
    assert.equal(r.correct, i !== 2);
    assert.equal(r.word, set[i].word);
    pts.push(r.points);
    clock.t += 60_000; // reading the answer is free
    deal = dash.next(run);
  }
  assert.ok(pts[0] > 90 && pts[1] < pts[0] && pts[2] === 0);
  assert.equal(deal.result.score, pts.reduce((x, y) => x + y));
  assert.equal(deal.result.correct, DAILY_COUNT - 1);
  assert.equal(deal.result.place, 1);
  assert.match(deal.result.grid, /^y[yh]n[yh]{5}$/);
  const again = dash.start(a, 'daily');
  assert.equal(again.result.already, true);
  assert.equal(again.result.score, deal.result.score);
  assert.equal(ranking.getPlayerStats(a.id).totalPoints, 0, 'solo play gives no ranking points');
});

test('daily: reloading resumes the same doodle with its clock still running, and late answers do not count', () => {
  const { dash, clock, player } = setup();
  const a = player('ann');
  const first = dash.start(a, 'daily');
  clock.t += 5_000;
  const back = dash.start(a, 'daily');
  assert.equal(back.run, first.run);
  assert.equal(back.doodle.left, DAILY_MS - 5_000);
  clock.t += DAILY_MS;
  const r = dash.guess(dash.find(a, back.run), dailySet('2026-12-31')[0].word);
  assert.equal(r.correct, false);
  assert.equal(r.late, true);
});

test('daily: a Doodle Dash in between, or a long break, is no second go', () => {
  const { dash, clock, player } = setup();
  const a = player('ann');
  const first = dash.start(a, 'daily');
  dash.skip(dash.find(a, first.run));
  dash.start(a, 'dash');
  assert.equal(dash.start(a, 'daily').run, first.run);
  clock.t += 3 * 3600_000;
  dash.start(player('bob'), 'dash');
  assert.equal(dash.start(a, 'daily').run, first.run);
});

test('the boards list signed-in players; a guest still sees their own place', () => {
  const { dash, player, db } = setup();
  const finish = (p) => { let d = dash.start(p, 'daily'); const run = dash.find(p, d.run); while (!d.result) { dash.skip(run); d = dash.next(run); } return d.result; };
  const guest = finish(player('ann'));
  assert.deepEqual([guest.top.length, guest.total, guest.place], [0, 1, 1]);
  const bob = player('bob');
  db.prepare('UPDATE players SET cortexis_user_id = ? WHERE id = ?').run('cx_7', bob.id);
  assert.deepEqual(finish(bob).top.map((r) => r.name), ['bob']);
});

test('dash: right answers buy time, skips cost it, and only the best score is kept', () => {
  const { dash, clock, player } = setup();
  const a = player('ann');
  const play = (right) => {
    const { run: id } = dash.start(a, 'dash');
    const run = dash.find(a, id);
    clock.t += 1_000;
    const ok = dash.guess(run, run.cur.word);
    assert.equal(ok.bank, DASH_MS - 1_000 + 4_000);
    dash.next(run);
    assert.equal(dash.skip(run).bank, DASH_MS);
    for (let i = 1; i < right; i++) { dash.next(run); dash.guess(run, run.cur.word); }
    dash.next(run);
    clock.t += 10 * DASH_MS;
    assert.equal(dash.skip(run).last, true);
    return dash.next(run).result;
  };
  const best = play(5);
  assert.equal(best.correct, 5);
  const worse = play(1);
  assert.ok(worse.score < best.score);
  assert.equal(worse.best, best.score);
  assert.equal(worse.place, 1);
});
