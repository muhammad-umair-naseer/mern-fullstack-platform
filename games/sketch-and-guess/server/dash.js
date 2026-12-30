'use strict';
/**
 * Solo play: watch a doodle being drawn and name it before the clock runs out.
 *   daily  the same eight doodles for everyone, once a day
 *   dash   one shrinking clock; every right answer buys a little time back
 *
 * The server deals each doodle, keeps the word to itself, times it on its own
 * clock and does all the scoring. The browser only ever gets strokes and blanks.
 */
const crypto = require('crypto');
const words = require('./words');
const doodles = require('./doodles');
const { utcDay } = require('./ranking');

const DAILY_COUNT = 8;
const DAILY_MS = 30_000;
const DASH_MS = 60_000;
const DASH_BONUS_MS = 4_000;
const DASH_SKIP_MS = 3_000;
const GRACE_MS = 1_200;      // network time between the player's clock and ours
const IDLE_MS = 30 * 60_000;
const HINT_AT = { daily: [10_000, 18_000], dash: [6_000, 11_000] };
const DASH_POINTS = { easy: 10, medium: 15, hard: 20 };

/** Small seeded generator, so a day deals the same doodles to everyone. */
function seeded(text) {
  let n = crypto.createHash('sha256').update(text).digest().readUInt32LE(0);
  return () => {
    n = (n + 0x6D2B79F5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(list, rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** The day's doodles, easy to hard: [{ word, art, ink }]. */
function dailySet(day) {
  const rnd = seeded(`sketch-daily-${day}`);
  const of = (d, n) => shuffle(doodles.WORDS.filter((w) => doodles.difficulty(w) === d), rnd).slice(0, n);
  return [...of('easy', 3), ...of('medium', 4), ...of('hard', 1)].slice(0, DAILY_COUNT)
    .map((word) => ({ word, art: Math.floor(rnd() * 64), ink: doodles.INKS[Math.floor(rnd() * doodles.INKS.length)] }));
}

/** 100 for an instant answer down to 30 at the buzzer, a little less per hint, a little more for harder words. */
function dailyPoints(ms, hints, difficulty) {
  const left = Math.max(0, 1 - ms / DAILY_MS);
  return Math.round((30 + 70 * left) * (1 - 0.1 * hints) * words.MULTIPLIER[difficulty]);
}

function createDash(db, ranking, { now = Date.now } = {}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS dash_scores (
      player_id  INTEGER NOT NULL,
      mode       TEXT NOT NULL,
      day        TEXT NOT NULL,
      score      INTEGER NOT NULL,
      correct    INTEGER NOT NULL,
      grid       TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      PRIMARY KEY (player_id, mode, day)
    );
    CREATE INDEX IF NOT EXISTS dash_scores_board ON dash_scores(mode, day, score DESC);
  `);
  const q = {
    get: db.prepare('SELECT score, correct, grid FROM dash_scores WHERE player_id = ? AND mode = ? AND day = ?'),
    // a daily is written once; a dash row is the player's best of the day
    save: db.prepare(`INSERT INTO dash_scores (player_id, mode, day, score, correct, grid, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)
                      ON CONFLICT(player_id, mode, day) DO UPDATE SET score = excluded.score, correct = excluded.correct, grid = excluded.grid, created_at = excluded.created_at
                      WHERE excluded.mode = 'dash' AND excluded.score > dash_scores.score`),
    top: db.prepare(`SELECT s.player_id AS playerId, p.name, p.avatar, s.score, s.correct FROM dash_scores s JOIN players p ON p.id = s.player_id
                     WHERE s.mode = ? AND s.day = ?${process.env.RANK_GUESTS === '1' ? '' : ' AND p.cortexis_user_id IS NOT NULL'} ORDER BY s.score DESC, s.created_at LIMIT 10`),
    place: db.prepare('SELECT COUNT(*) AS total, SUM(score > ?) AS above FROM dash_scores WHERE mode = ? AND day = ?'),
    best: db.prepare('SELECT MAX(score) AS best FROM dash_scores WHERE player_id = ? AND mode = ?')
  };
  const runs = new Map(); // `${player id}|${mode}` -> run: a daily and a dash can both be open
  const slot = (id, mode) => `${id}|${mode}`;

  const roundMs = (run) => (run.mode === 'daily' ? DAILY_MS : run.bank);
  const spent = (run) => now() - run.openedAt;

  /** Blanks for the open doodle, with the letters earned by waiting. */
  function mask(run) {
    const due = HINT_AT[run.mode].filter((t) => spent(run) >= t).length;
    while (run.shown.size < due) {
      const hidden = words.hiddenLetterIndices(run.cur.word, run.shown);
      if (hidden.length <= 2) break; // never most of a short word
      run.shown.add(hidden[Math.floor(Math.random() * hidden.length)]);
    }
    return words.mask(run.cur.word, run.shown);
  }

  function board(mode, day, playerId) {
    const mine = playerId ? q.get.get(playerId, mode, day) : null;
    const { total, above } = q.place.get(mine ? mine.score : 0, mode, day);
    return { top: q.top.all(mode, day), total, place: mine ? (above || 0) + 1 : null };
  }

  function result(run) {
    return { mode: run.mode, day: run.day, score: run.score, correct: run.correct, grid: run.grid, best: q.best.get(run.player.id, run.mode).best, ...board(run.mode, run.day, run.player.id) };
  }

  /** Close the run and write the score. */
  function finish(run) {
    runs.delete(slot(run.player.id, run.mode));
    q.save.run(run.player.id, run.mode, run.day, run.score, run.correct, run.grid, now());
    ranking.touchDay(run.player.id, run.player.name, run.player.avatar);
    return result(run);
  }

  const deal = (run) => ({
    i: run.i, total: run.set ? run.set.length : null, ms: roundMs(run), left: Math.max(0, roundMs(run) - spent(run)), score: run.score, hintAt: HINT_AT[run.mode],
    difficulty: doodles.difficulty(run.cur.word), mask: mask(run), ops: doodles.ops(run.cur.word, run.cur.art, run.cur.ink)
  });

  /** Open the next doodle, or finish. The clock starts here, so reading the last answer costs nothing. */
  function next(run) {
    if (run.cur) return { doodle: deal(run) }; // asked twice: same doodle, clock still running
    if (run.set ? run.i + 1 >= run.set.length : run.bank <= 0) return { result: finish(run) };
    run.i += 1;
    if (run.set) run.cur = run.set[run.i];
    else {
      if (!run.pool.length) run.pool = shuffle(doodles.WORDS);
      // warm up on easy ones, then anything goes
      const at = run.i < 4 ? run.pool.findIndex((w) => doodles.difficulty(w) === 'easy') : 0;
      const [word] = run.pool.splice(Math.max(0, at), 1);
      run.cur = { word, art: Math.floor(Math.random() * 64), ink: doodles.INKS[run.i % doodles.INKS.length] };
    }
    run.shown = new Set();
    run.openedAt = now();
    return { doodle: deal(run) };
  }

  /** Close the open doodle: right (points) or missed. */
  function close(run, right) {
    const { word } = run.cur;
    const ms = Math.min(spent(run), roundMs(run));
    const difficulty = doodles.difficulty(word);
    let points = 0;
    if (right) {
      points = run.mode === 'daily' ? dailyPoints(ms, run.shown.size, difficulty) : DASH_POINTS[difficulty];
      run.correct += 1;
      run.score += points;
    }
    run.grid += right ? (run.shown.size ? 'h' : 'y') : 'n';
    if (run.mode === 'dash') run.bank = Math.max(0, run.bank - ms + (right ? DASH_BONUS_MS : -DASH_SKIP_MS));
    run.cur = null;
    const last = run.set ? run.i + 1 >= run.set.length : run.bank <= 0;
    return { correct: right, word, points, score: run.score, bank: run.mode === 'dash' ? run.bank : null, last };
  }

  function start(player, mode) {
    mode = mode === 'daily' ? 'daily' : 'dash';
    const day = utcDay(now());
    // a daily keeps its place all day, or leaving it would be a second go
    for (const [k, r] of runs) if (r.mode === 'daily' ? r.day !== day && now() - r.touched > IDLE_MS : now() - r.touched > IDLE_MS) runs.delete(k);
    const open = runs.get(slot(player.id, mode));
    if (mode === 'daily') {
      const done = q.get.get(player.id, 'daily', day);
      if (done) return { result: { mode, day, ...done, best: done.score, already: true, ...board('daily', day, player.id) } };
      if (open && open.day === day) { open.touched = now(); return { run: open.id, resumed: true, grid: open.grid, ...next(open) }; }
    }
    const run = {
      id: crypto.randomBytes(12).toString('hex'), player, mode, day, touched: now(), i: -1, cur: null, score: 0, correct: 0, grid: '',
      shown: new Set(), openedAt: 0, set: mode === 'daily' ? dailySet(day) : null, pool: [], bank: DASH_MS
    };
    runs.set(slot(player.id, mode), run); // starting a dash again drops the last one
    return { run: run.id, grid: '', ...next(run) };
  }

  const find = (player, id) => {
    const run = ['daily', 'dash'].map((m) => runs.get(slot(player.id, m))).find((r) => r && r.id === id);
    if (!run) return null;
    run.touched = now();
    return run;
  };

  function guess(run, text) {
    if (!run.cur) return { error: 'No doodle is open.' };
    if (spent(run) > roundMs(run) + GRACE_MS) return { ...close(run, false), late: true };
    const g = words.normalize(String(text || '').slice(0, 60));
    if (doodles.matches(g, run.cur.word)) return close(run, true);
    return { correct: false, open: true, close: g.length > 2 && words.levenshtein(g, run.cur.word, 1) === 1, mask: mask(run) };
  }

  return {
    start, find, next, guess,
    hint: (run) => (run.cur ? { mask: mask(run) } : { error: 'No doodle is open.' }),
    skip: (run) => (run.cur ? close(run, false) : { error: 'No doodle is open.' }),
    today: (playerId) => {
      const day = utcDay(now());
      const mine = playerId ? q.get.get(playerId, 'daily', day) : null;
      return { day, daily: mine ? { score: mine.score, grid: mine.grid } : null, players: q.place.get(0, 'daily', day).total, dashBest: playerId ? q.best.get(playerId, 'dash').best : null };
    },
    /** A few doodles for the home page to draw by itself. */
    sample: (n = 6) => shuffle(doodles.WORDS.filter((w) => doodles.difficulty(w) === 'easy')).slice(0, n)
      .map((word, i) => ({ word, ops: doodles.ops(word, undefined, doodles.INKS[i % doodles.INKS.length]) }))
  };
}

module.exports = { createDash, dailySet, dailyPoints, DAILY_COUNT, DAILY_MS, DASH_MS };
