/**
 * Your slow keys: how long each letter takes you and how often you miss it.
 *
 * Kept in this browser only. Every letter's first try counts once: a wrong key
 * is a miss, a right one adds the time since the key before it. Pauses, capital
 * letters (the Shift key is the slow part) and letters a phone keyboard fills in
 * several at a time add no time. Old races fade, so the picture follows you.
 */
import { plain } from './typing.js';

const KEY = 'td_keys';
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const LETTERS = [...ROWS.join('')];
const PAUSE_MS = 1500;     // longer than this is a pause, not a slow key
const MEMORY = 60;         // tries a letter remembers
const MIN_TRIES = 8;       // a letter is judged after this many
const MIN_LETTERS = 12;    // and the keyboard once this many letters are
const MISS_COST_MS = 500;  // what one miss costs next to the time of a clean key
const SLOW_BY = 1.12;      // a slow key costs this much more than your usual one

const median = (list) => {
  const s = [...list].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] : 0;
};

export class KeyStats {
  constructor(store = globalThis.localStorage) {
    this.store = store;
    this.keys = {};
    try {
      const saved = JSON.parse(store.getItem(KEY)) || {};
      for (const l of LETTERS) {
        const k = saved[l];
        if (Array.isArray(k) && k.length === 4 && k.every((v) => Number.isFinite(v) && v >= 0)) this.keys[l] = k;
      }
    } catch (_) { /* nothing saved, or storage is off */ }
  }

  /** The first try at `letter`: right or not, `ms` after the key before it (null when unknown). */
  add(letter, ok, ms = null) {
    const l = plain(letter);                    // a capital stays a capital here, so it is left out
    if (l.length !== 1 || !LETTERS.includes(l)) return;
    // [tries, share missed, timed tries, average ms]
    const k = this.keys[l] || (this.keys[l] = [0, 0, 0, 0]);
    k[0] = Math.min(MEMORY, k[0] + 1);
    k[1] += ((ok ? 0 : 1) - k[1]) / k[0];
    if (ok && ms != null && ms > 0 && ms <= PAUSE_MS) {
      k[2] = Math.min(MEMORY, k[2] + 1);
      k[3] += (ms - k[3]) / k[2];
    }
  }

  save() {
    try { this.store.setItem(KEY, JSON.stringify(this.keys)); } catch (_) { /* storage is off */ }
  }

  /** What a letter costs you in ms, misses included; null until it is judged. */
  cost(l) {
    const k = this.keys[l];
    return k && k[0] >= MIN_TRIES && k[2] >= MIN_TRIES / 2 ? k[3] + k[1] * MISS_COST_MS : null;
  }

  /** Letters judged so far, dearest first: [[letter, cost], ...] */
  ranked() {
    return LETTERS.map((l) => [l, this.cost(l)]).filter((x) => x[1] != null).sort((a, b) => b[1] - a[1]);
  }

  get ready() { return this.ranked().length >= MIN_LETTERS; }

  /** Your slowest letters, at most `max`; none while there is too little to go on. */
  slow(max = 4) {
    if (!this.ready) return [];
    const all = this.ranked();
    const usual = median(all.map((x) => x[1]));
    return all.filter((x) => x[1] >= usual * SLOW_BY).slice(0, max).map((x) => x[0]);
  }

  /** The keyboard, warmer where a key costs you more. */
  html() {
    const all = this.ranked();
    const usual = median(all.map((x) => x[1]));
    const slow = new Set(this.slow());
    let i = 0;
    return ROWS.map((row) => `<div class="kb-row">${[...row].map((l) => {
      const c = this.cost(l);
      const heat = c == null ? 0 : Math.max(0, Math.min(1, (c - usual) / (usual * 0.8)));
      const tip = c == null ? 'Not typed enough yet' : `${Math.round(this.keys[l][3])} ms, missed ${Math.round(this.keys[l][1] * 100)}%`;
      return `<i class="${c == null ? 'new' : ''} ${slow.has(l) ? 'slow' : ''}" style="--h:${heat.toFixed(2)};--k:${i++}" title="${l.toUpperCase()}: ${tip}">${l}</i>`;
    }).join('')}</div>`).join('');
  }
}

/** `count` real words from `texts`, full of `letters`, as a passage to type. */
export function drillText(texts, letters, count = 24, rand = Math.random) {
  const want = new Set(letters);
  const words = new Set();
  for (const t of texts) for (const w of t.toLowerCase().match(/\p{L}+/gu) || []) if (w.length >= 3 && w.length <= 9) words.add(w);
  const share = (w) => [...plain(w)].filter((c) => want.has(c)).length / w.length;
  const picked = [];
  // every slow letter gets its turn: its best words first, taken at random from the top
  const pools = [...want].map((l) => [...words].filter((w) => plain(w).includes(l)).sort((a, b) => share(b) - share(a)).slice(0, 30));
  while (picked.length < count && pools.some((p) => p.length)) {
    for (const p of pools) {
      if (!p.length || picked.length >= count) continue;
      const [w] = p.splice(Math.floor(rand() * p.length), 1);
      if (!picked.includes(w)) picked.push(w);
    }
  }
  return picked.join(' ');
}
