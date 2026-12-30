'use strict';
/**
 * The doodle bank: real drawings by real people (Google's Quick, Draw! dataset,
 * CC BY 4.0, built by scripts/build-doodles.js). Bots draw them in Quick Play and
 * the solo modes (./dash.js) deal them out.
 */
const { CANVAS_W, CANVAS_H } = require('../public/js/shared');
const words = require('./words');
const BANK = require('./doodles.json');

const WORDS = Object.keys(BANK);
const MARGIN = 60; // px kept free around a doodle on the 800x600 board
const CORNER = 0.6; // cosine: a turn sharper than about 53 degrees is a corner
const STEP = 9;    // px between points, so a long straight line is drawn, not stamped
const INKS = ['#000000', '#283593', '#1e88e5', '#2e7d32', '#8e24aa', '#e53935', '#4e342e'];

// Other right answers for the same drawing.
const ALIASES = {
  airplane: ['plane', 'aeroplane'], bicycle: ['bike', 'cycle'], boomerang: [], canoe: ['boat', 'kayak'], couch: ['sofa'], cup: ['mug', 'tea cup', 'coffee cup'],
  donut: ['doughnut'], dumbbell: ['weights'], envelope: ['letter', 'mail'], 'fire truck': ['fire engine'], flashlight: ['torch'], 'frying pan': ['pan'], glasses: ['eyeglasses', 'spectacles', 'specs'],
  hamburger: ['burger'], 'hot dog': ['hotdog'], 'ice cream': ['icecream'], 'light bulb': ['bulb', 'lightbulb'], lightning: ['thunder'], motorbike: ['motorcycle', 'bike'], moustache: ['mustache'],
  mouse: ['rat'], pants: ['trousers', 'jeans'], 'paper clip': ['paperclip', 'clip'], pillow: ['cushion'], popsicle: ['ice lolly', 'ice cream'], purse: ['handbag', 'bag'], 'remote control': ['remote'],
  rhino: ['rhinoceros'], 'roller skates': ['skates'], sailboat: ['boat', 'ship'], 'sea turtle': ['turtle', 'tortoise'], shoe: ['sneaker', 'trainer'], 'smiley face': ['smiley', 'smile', 'face'],
  'soccer ball': ['football', 'ball'], 'stop sign': ['stop'], suitcase: ['luggage', 'bag'], 'teddy bear': ['teddy', 'bear'], telephone: ['phone'], television: ['tv'], 't-shirt': ['shirt', 'tshirt', 't shirt'],
  tornado: ['hurricane', 'twister'], 'traffic light': ['traffic lights', 'signal'], truck: ['lorry'], ufo: ['spaceship', 'flying saucer'], wristwatch: ['watch'], rabbit: ['bunny'], bandage: ['band aid', 'plaster'],
  'cruise ship': ['ship', 'boat'], 'police car': ['car'], 'house plant': ['plant'], 'school bus': ['bus'], 'picture frame': ['frame'], 'washing machine': ['washer'], stairs: ['steps'], tent: ['camp'],
  fireplace: ['fire'], campfire: ['fire', 'bonfire'], oven: ['stove'], lamp: ['light'], megaphone: ['speaker', 'loudspeaker'], fan: [], paintbrush: ['brush'], bowtie: ['bow tie', 'bow'], jacket: ['coat', 'shirt'],
  keyboard: [], drums: ['drum'], matches: ['match'], peas: [], grapes: ['grape'], scissors: ['scissor'], pliers: ['plier'], headphones: ['headphone', 'headset']
};

const difficulty = (word) => BANK[word].difficulty;
const unit4 = (n) => Math.round(Math.min(1, Math.max(0, n)) * 1e4) / 1e4;
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Is `text` a right answer for `word`? Spaces and hyphens don't matter. */
function matches(text, word) {
  const flat = (s) => words.normalize(s).replace(/[\s-]+/g, '');
  const g = flat(text);
  return [word, ...(ALIASES[word] || [])].some((w) => g === flat(w) || g === `${flat(w)}s`);
}

/** One unpacked drawing of `word` as strokes of [x, y, x, y, ...] in 0..1 board coordinates, centred. */
function strokes(word, which = Math.floor(Math.random() * BANK[word].art.length)) {
  const raw = BANK[word].art[which % BANK[word].art.length].split('.').map((s) => [...Buffer.from(s, 'base64')]);
  const xs = raw.flatMap((s) => s.filter((_, i) => i % 2 === 0));
  const ys = raw.flatMap((s) => s.filter((_, i) => i % 2 === 1));
  const w = Math.max(...xs) || 1;
  const h = Math.max(...ys) || 1;
  const k = Math.min((CANVAS_W - 2 * MARGIN) / w, (CANVAS_H - 2 * MARGIN) / h);
  const ox = (CANVAS_W - w * k) / 2;
  const oy = (CANVAS_H - h * k) / 2;
  const norm = (x, y) => [unit4(x / CANVAS_W), unit4(y / CANVAS_H)];
  return raw.map((s) => {
    const p = [];
    for (let i = 0; i < s.length; i += 2) p.push([s[i] * k + ox, s[i + 1] * k + oy]);
    const out = norm(...p[0]);
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [ta, tb] = [heading(p, i - 1, i, len), heading(p, i, i, len)];
      const n = Math.max(1, Math.round(len / STEP));
      for (let j = 1; j <= n; j++) {
        const t = j / n;
        const [t2, t3] = [t * t, t * t * t];
        const at = (d) => (2 * t3 - 3 * t2 + 1) * a[d] + (t3 - 2 * t2 + t) * ta[d] + (3 * t2 - 2 * t3) * b[d] + (t3 - t2) * tb[d];
        out.push(...norm(at(0), at(1)));
      }
    }
    return out;
  });
}

/**
 * Which way the pen moves at point `i` while drawing segment `seg` (from seg-1 to seg).
 * The dataset keeps only a few points per curve: round a gentle bend, keep a real corner sharp.
 */
function heading(p, i, seg, len) {
  const unit = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  const own = unit(p[seg - 1], p[seg]);
  const [before, after] = [i > 0 && unit(p[i - 1], p[i]), i < p.length - 1 && unit(p[i], p[i + 1])];
  const bend = before && after ? before[0] * after[0] + before[1] * after[1] : 1;
  const dir = before && after && bend > CORNER ? unit([0, 0], [before[0] + after[0], before[1] + after[1]]) : own;
  return [dir[0] * len, dir[1] * len];
}

/** The same drawing as finished stroke ops, for replaying in the browser. */
function ops(word, which, color = '#000000') {
  return strokes(word, which).map((points, i) => ({ type: 'stroke', id: `d${i}`, color, size: 10, points }));
}

/** Three words a bot could draw, one per difficulty, none used yet this game. */
function choices(used) {
  return words.DIFFICULTIES.map((d) => {
    const pool = WORDS.filter((w) => difficulty(w) === d);
    const fresh = pool.filter((w) => !used.has(w));
    return { word: pick(fresh.length ? fresh : pool), difficulty: d };
  });
}

module.exports = { BANK, WORDS, INKS, difficulty, matches, strokes, ops, choices };
