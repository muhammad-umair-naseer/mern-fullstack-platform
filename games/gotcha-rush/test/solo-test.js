'use strict';
// The Daily Five and the replay of missed puzzles (server/rush.js), without a server.
process.env.DATA_FILE = '/tmp/gotcha-test/solo.json';
const assert = require('assert');
const path = require('path');
const { Bank } = require('../server/puzzles');
const { RushRuns } = require('../server/rush');
const { Accounts, dayKey } = require('../server/accounts');

const bank = new Bank(path.join(__dirname, '../puzzles/bank.json'));
const ids = (day) => bank.daily(day).map((p) => p.id);

// the daily: the same for everyone, five different puzzles getting harder, never three in one language
let yesterday = [];
for (let i = 0; i < 400; i++) {
  const day = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
  const five = bank.daily(day);
  assert.deepStrictEqual(ids(day), five.map((p) => p.id));
  assert.strictEqual(new Set(five).size, 5);
  assert.ok(five[0].difficulty === 1 && five[1].difficulty === 2 && five[2].difficulty === 3 && five[3].difficulty >= 3 && five[4].difficulty >= 4, `${day}: difficulty`);
  for (const l of ['js', 'py', 'sql']) assert.ok(five.filter((p) => p.lang === l).length <= 2, `${day}: ${l}`);
  assert.ok(!five.some((p) => yesterday.includes(p)), `${day} repeats yesterday`);
  yesterday = five;
}

const accounts = new Accounts({ data: { accounts: {} }, touch() {} });
const acc = accounts.login(null, null).account;
const runs = new RushRuns(bank);
const play = (run, right) => {
  const deal = runs.next(run);
  run.cur.at -= 1000;   // a second to think
  return runs.answer(run, right ? bank.byId.get(deal.id).output : ['wrong']);
};

const daily = runs.start('a', { mode: 'daily' });
play(daily, true); play(daily, false);
const rush = runs.start('a', { lang: 'sql' });
assert.strictEqual(bank.byId.get(runs.next(rush).id).lang, 'sql');
assert.strictEqual(runs.start('a', { mode: 'daily' }), daily, 'a started daily goes on where it stopped, even after a Rush');
assert.strictEqual(play(daily, true).last, false);
play(daily, true);
const end = play(daily, true);
assert.ok(end.last && end.lives === null, 'the fifth round is the last, and no lives are lost');
assert.strictEqual(runs.next(daily), null);
const v = runs.settle(daily);
assert.deepStrictEqual(v.grid.map((g) => g.mark), ['yes', 'no', 'yes', 'yes', 'yes']);
assert.deepStrictEqual([v.rounds, v.correct, v.bestCombo], [5, 4, 3]);
assert.strictEqual(runs.get('a', daily.id), null, 'settled once');

// missed puzzles: wrong puts one on the list, right takes it off
{
  accounts.recordGame(acc, { ...v, mode: 'daily', rank: 1, ranked: true, humans: 1, racers: 1 });
  assert.strictEqual(accounts.profile(acc).daily.score, v.score);
  assert.strictEqual(acc.matches, 0, 'a daily is not a match');
  assert.strictEqual(acc.bestRush, 0, 'nor a Rush');
  assert.deepStrictEqual(acc.missed, [ids(dayKey())[1]]);
  const review = runs.start('a', { mode: 'review', missed: acc.missed });
  assert.ok(play(review, true).last);
  accounts.noteMissed(acc, runs.settle(review).graded);
  assert.deepStrictEqual(acc.missed, []);
}
// leaving with a round open: the same puzzle and lifeline come back, on the same clock
{
  const run = runs.start('b', { mode: 'daily' });
  play(run, true);
  const deal = runs.next(run);
  const two = runs.half(run);
  run.cur.at -= 5000;
  const again = runs.next(runs.start('b', { mode: 'daily' }));
  assert.deepStrictEqual([again.id, again.roundNo, again.choices], [deal.id, 2, two]);
  assert.ok(again.left <= deal.left - 5000, 'the clock kept running');
  assert.deepStrictEqual(runs.half(run), two, 'a second lifeline shows nothing new');
  assert.deepStrictEqual(runs.dailyOpen('b'), ['yes']);
  run.cur.at -= 120000;
  assert.strictEqual(runs.next(run).roundNo, 3, 'out of time: a miss, and on to the next');
  assert.deepStrictEqual(runs.dailyOpen('b'), ['yes', 'no']);
  assert.strictEqual(runs.dailyOpen('nobody'), null);
}

// a Daily Five finished just after midnight belongs to the day it was dealt
{
  const late = accounts.login(null, null).account;
  accounts.recordGame(late, { ...v, mode: 'daily', day: '2026-12-30', rank: 1, ranked: true }, new Date('2026-12-31T00:01:00Z'));
  assert.strictEqual(late.daily.day, '2026-12-30');
}

// bots: with people answering at 6 or 10 seconds, nearly every bot still gets its answer in
{
  const { Bot } = require('../server/Bot');
  for (const human of [6000, 10000]) {
    let inTime = 0; let all = 0;
    for (let i = 0; i < 3000; i++) {
      const b = new Bot('x', 'x', 'US');
      b.planRound(bank.puzzles[i % bank.size], 0, 40000);
      if (b.plan.skip) continue;
      b.hurry(human, 4000);
      all++;
      if (b.plan.at < human + 4000) inTime++;
    }
    assert.strictEqual(inTime, all, `people answer at ${human} ms`);
  }
}
console.log('✓ Daily Five and missed puzzles');
