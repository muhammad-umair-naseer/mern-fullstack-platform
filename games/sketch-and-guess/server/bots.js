'use strict';
/**
 * Quick Play bots: seat fillers that guess, and draw when there are few people to
 * take turns. They are plain player objects (negative ids, no socket, never stored),
 * and every guess goes through room.handleChat so validation and scoring are exactly
 * what a human gets. Their drawings are real doodles from ./doodles.js.
 */
const words = require('./words');
const doodles = require('./doodles');
const { AVATARS } = require('../public/js/shared');

const NAMES = ['Doodlebot', 'Pixel Pete', 'Sketchy Sam', 'Crayon Kay', 'Brushy', 'Inky', 'Scribbles', 'Picasso-ish'];
const SKILL_BY_DIFFICULTY = { easy: 0.1, medium: 0, hard: -0.15 };
const HINT_BONUS = 0.1;
const TURNS_PER_ROUND = 3;   // people first; bots draw only to make up this many turns
const DRAW_SHARE = 0.4;      // a bot is done drawing after this share of the draw time
const ENOUGH_INK = 900;      // px of line on the 800x600 sheet before a drawing can be read for sure
const FRAME_MS = 80;
const LIFT_MS = 260;

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** A new bot with a name not already used in the room. */
function createBot(id, takenNames) {
  const free = NAMES.filter((n) => !takenNames.has(n));
  return {
    id, isBot: true, token: null, name: pick(free.length ? free : NAMES), avatar: Math.floor(Math.random() * AVATARS.length),
    score: 0, guessed: false, badges: 0, connected: true, socket: null, skill: rand(0.55, 0.85), ink: pick(doodles.INKS)
  };
}

/** Up to `n` wrong guesses from the room's categories: never within "so close" range of the answer and never sharing a word with it. */
function decoys(room, n) {
  const answer = words.normalize(room.turn.word);
  const parts = new Set(answer.split(/[\s-]+/));
  const pool = room.settings.categories.flatMap((c) => words.DIFFICULTIES.flatMap((d) => words.BANK[c]?.[d] || []));
  const out = new Set();
  for (let tries = 0; pool.length && out.size < n && tries < 50; tries++) {
    const w = words.normalize(pick(pool));
    if (w.split(/[\s-]+/).some((x) => parts.has(x))) continue; // 'hot dog' would leak 'dog'
    if (words.levenshtein(w, answer, 2) > 2) out.add(w);
  }
  return [...out];
}

/** How much of a drawing there is to go on: 0 for a blank sheet, 1 for plenty. */
function inkSeen(ops) {
  let px = 0;
  for (const { points } of ops) for (let i = 2; points && i < points.length; i += 2) px += Math.hypot((points[i] - points[i - 2]) * 800, (points[i + 1] - points[i - 1]) * 600);
  return Math.min(1, px / ENOUGH_INK);
}

/** Schedule every bot's guesses (and maybe a thumbs up) for the drawing phase that just started. */
function planTurn(room) {
  const ms = room.settings.drawTime * 1000;
  const turnId = room.turn.id;
  for (const bot of room.players.values()) {
    if (!bot.isBot || bot.id === room.drawerId) continue;
    // Timers die with clearTimers at turn end; this also covers a bot removed mid-turn.
    const live = () => room.phase === 'drawing' && room.turn.id === turnId && room.players.get(bot.id) === bot;
    const guess = (text) => { if (live() && !bot.guessed) room.handleChat(bot, text); };
    const seen = () => inkSeen(room.turn.ops);

    // Like a person: nothing to say to a blank sheet, a fair chance once there is a drawing, another look later.
    const tryWord = () => {
      if (!live() || bot.guessed) return;
      const ink = seen();
      if (ink < 0.3) return void room.later(rand(0.02, 0.05) * ms, tryWord);
      const chance = bot.skill + (SKILL_BY_DIFFICULTY[room.turn.difficulty] || 0) + HINT_BONUS * room.turn.hints;
      if (Math.random() < chance * ink) guess(room.turn.word);
      else room.later(rand(0.12, 0.25) * ms, tryWord);
    };
    bot.tryWord = tryWord;
    const at = rand(0.15, 0.75) * ms;
    room.later(at, tryWord);
    for (const w of decoys(room, Math.floor(Math.random() * 4))) room.later(rand(0.1, 0.95) * at, () => { if (live() && seen() > 0.15) guess(w); });
    if (Math.random() < 0.4) room.later(rand(0.2, 0.8) * ms, () => { if (live() && seen() > 0.3) room.handleReaction(bot, 'up'); });
  }
}

/** The people are done: each bot still guessing gets one last look inside the closing window. */
function hurry(room, windowMs) {
  for (const p of room.guessers()) if (p.isBot && !p.guessed && p.tryWord) room.later(rand(0.15, 0.85) * windowMs, p.tryWord);
}

/** This round's drawing order. A lone player opens by guessing, so nobody starts on a blank page. */
function turnOrder(room) {
  const people = room.humans().map((p) => p.id);
  const artists = [...room.players.values()].filter((p) => p.isBot).slice(0, Math.max(0, TURNS_PER_ROUND - people.length)).map((p) => p.id);
  return people.length === 1 ? [...artists.slice(0, 1), ...people, ...artists.slice(1)] : [...people, ...artists];
}

/** Draw the chosen word at a human pace: steady along each line, a short lift between lines. */
function draw(room, bot) {
  const turn = room.turn;
  const lines = doodles.strokes(turn.word);
  const dots = lines.reduce((n, s) => n + s.length / 2, 0);
  const inkMs = Math.max(1000, room.settings.drawTime * 1000 * DRAW_SHARE - lines.length * LIFT_MS);
  const perFrame = Math.max(1, Math.ceil(dots / (inkMs / FRAME_MS)));
  let line = 0;
  let at = 0;
  const step = () => {
    if (room.phase !== 'drawing' || room.turn !== turn || room.drawerId !== bot.id) return;
    const pts = lines[line];
    const points = pts.slice(at * 2, (at + perFrame) * 2);
    if (points.length) room.applyOp({ type: 'stroke', id: `b${turn.id}x${line}`, color: bot.ink, size: 10, points }, bot);
    at += perFrame;
    const lift = at * 2 >= pts.length;
    if (lift) { line += 1; at = 0; }
    if (line < lines.length) room.later(lift ? LIFT_MS : FRAME_MS, step);
  };
  room.later(700, step);
}

module.exports = { createBot, planTurn, hurry, inkSeen, turnOrder, draw, decoys, NAMES };
