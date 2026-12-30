'use strict';
// The content bank shipped to browsers: topics and options. The crowd ranking
// stays on the server, in versioned snapshots. Served gzipped with an ETag; browsers cache it in
// localStorage so a match only ever sends topic ids and option indices.
const crypto = require('crypto');
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');
const { RULES } = require('../shared/scoring');

const dailyKey = (id) => crypto.createHash('sha1').update('daily:' + id).digest('hex');

// Optional item pictures from scripts/fetch-art.js: {topicId: {optIndex: {src, page, by, lic}}}
function loadArt() {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'shared', 'art.json'), 'utf8')); } catch { return {}; }
}

class Bank {
  constructor(topics, ratings) {
    this.topics = topics;
    this.byId = new Map(topics.map((t) => [t.id, t]));
    this.ratings = ratings;
    this.art = loadArt();
    this.snapshots = new Map(); // version → Map(topicId → rank)
    this.build();
  }

  build() {
    const ranks = this.topics.map((t) => this.ratings.rank(t.id));
    const v = crypto.createHash('sha1').update(JSON.stringify(ranks) + JSON.stringify(this.art)).digest('hex').slice(0, 10);
    const payload = {
      v,
      topics: this.topics.map((t, i) => ({
        // no crowd ranking (r): solo grades on the server and shows a topic's ranking only after the pick
        id: t.id, t: t.t, e: t.e, c: t.c, o: t.o,
        // one picture slot per option: {s: thumbnail url, p: page title, by, lic} or null
        a: t.o.map((_, k) => { const e = this.photo(t, k); return e ? { s: e.src, p: e.page, by: e.by, lic: e.lic } : null; }),
      })),
    };
    this.version = v;
    this.json = Buffer.from(JSON.stringify(payload));
    this.gz = zlib.gzipSync(this.json, { level: 9 });
    this.etag = `"b-${v}"`;
    this.snapshots.set(v, new Map(this.topics.map((t, i) => [t.id, ranks[i]])));
    while (this.snapshots.size > 8) this.snapshots.delete(this.snapshots.keys().next().value);
  }

  photo(t, k) { return (this.art[t.id] && this.art[t.id][t.from[k]]) || null; }   // art.json counts by the file's order

  // Rebuild only when ratings moved; returns true when a new version went out.
  maybePublish() {
    if (!this.ratings.dirty) return false;
    this.ratings.dirty = false;
    const before = this.version;
    this.build();
    return this.version !== before;
  }

  rankOf(version) {
    const snap = this.snapshots.get(version);
    return snap ? (id) => snap.get(id) || null : null;
  }

  // The Daily read's topics for a UTC day number. A fixed shuffle of the packs that suit every culture,
  // walked a few topics a day, so everyone gets the same ones and a topic rests for days before it returns.
  // Topics with photos take the 1st, 3rd and 5th place, the emoji ones the two between.
  daily(day) {
    const pools = [[], []];
    for (const t of this.topics) if ('nm'.includes(t.c)) pools[t.o.filter((_, k) => this.photo(t, k)).length >= 9 ? 0 : 1].push(t.id);
    for (const p of pools) p.sort((a, b) => (dailyKey(a) < dailyKey(b) ? -1 : 1));
    const each = [Math.ceil(RULES.DAILY_TOPICS / 2), Math.floor(RULES.DAILY_TOPICS / 2)];
    return Array.from({ length: RULES.DAILY_TOPICS }, (_, i) => pools[i % 2][(day * each[i % 2] + (i >> 1)) % pools[i % 2].length]);
  }

  has(id) { return this.byId.has(id); }
  // Culture pools: desi plays desi + neutral packs, global plays global + neutral, mix plays everything.
  inCulture(id, culture) { const t = this.byId.get(id); return !!t && (culture === 'mix' || !culture || (culture === 'desi' ? 'dn' : 'gn').includes(t.c)); }
  pool(culture) { return this.topics.filter((t) => this.inCulture(t.id, culture)).map((t) => t.id); }
  size(id) { const t = this.byId.get(id); return t ? t.o.length : 0; }
}

module.exports = Bank;
