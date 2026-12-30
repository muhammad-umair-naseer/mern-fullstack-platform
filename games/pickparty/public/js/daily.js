// The Daily read: five topics, the same for everyone on a UTC day. The server deals and scores it
// (solo.js plays it); this file draws its result and words the share text.
import { esc } from './ui.js';
import * as Bank from './bank.js';

const DAY = 86400000;
const TOPICS = 5;
export const today = () => Math.floor(Date.now() / DAY);
// d: {day, total, rows: [{t: topic id, h: [love, love, love, dud] as 1 or 0}]}
export const playedToday = (p) => (p && p.daily && p.daily.day === today() ? p.daily : null);
export const hits = (d) => d.rows.reduce((a, r) => a + r.h.filter(Boolean).length, 0);

export function nextIn(now = Date.now()) {
  const m = Math.ceil((DAY - (now % DAY)) / 60000);
  return `Next one in ${m >= 60 ? `${Math.floor(m / 60)}h ` : ''}${m % 60}m`;
}

// Five rows of four squares; rows still to play are blank.
export function grid(rows = []) {
  return `<ol class="d-grid">${Array.from({ length: TOPICS }, (_, i) => {
    const r = rows[i];
    const tp = r && Bank.topic(r.t);
    const n = r ? r.h.filter(Boolean).length : 0;
    return `<li class="${r ? 'is-done' : ''}" style="--i:${i}"><i aria-hidden="true">${tp ? tp.e : i + 1}</i><b>${tp ? esc(tp.t) : ''}</b><span class="d-row" role="img" aria-label="${r ? `${n} of 4` : 'Not played yet'}">${[0, 1, 2, 3].map((k) => `<span class="d-sq ${k === 3 ? 'dud' : ''} ${r && r.h[k] ? 'hit' : ''}"></span>`).join('')}</span></li>`;
  }).join('')}</ol>`;
}

export function shareText(d, link) {
  const day = new Date(d.day * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `PickParty Daily read, ${day}: ${hits(d)}/20\n${d.rows.map((r) => r.h.map((h, k) => (h ? (k === 3 ? '💀' : '🟩') : '⬜')).join('')).join('\n')}\n${link}`;
}
