'use strict';
// The topics as the game plays them. shared/topics.json lists each topic's options best to worst (that order
// seeds the crowd ranking), so its positions would give the answers away: every topic gets its own fixed shuffle
// here. `from[i]` is where option i sits in the file, which art.json and older saved ratings count by.
const crypto = require('crypto');
const file = require('../shared/topics.json');

const key = (id, name) => crypto.createHash('sha1').update(`card:${id}:${name}`).digest('hex');

module.exports = file.map((t) => {
  const from = t.o.map((_, i) => i).sort((a, b) => (key(t.id, t.o[a][0]) < key(t.id, t.o[b][0]) ? -1 : 1));
  return { ...t, o: from.map((i) => t.o[i]), from };
});
