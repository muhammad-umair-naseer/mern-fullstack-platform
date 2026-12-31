/**
 * One takeaway sentence for a topic, for the "Chapter complete" page.
 *
 * Nothing is written for it: the sentence is picked from the topic's opening
 * paragraph and from the explanations in its own check, which everyone who
 * reaches that page has already passed. The pick favours sentences about the
 * topic's title and main words that read on their own, and passes over stories
 * ("At 09:15 she opened...") and pointers to text the recap does not show.
 * ponytail: a scoring rule, not a written summary; add a `keyPoint` field to
 * the course files if a topic ever needs its own wording.
 */
const COMMON = new Set(('about after against also and any are because been before being but can cannot did does doing done each from get gets has have having '
  + 'how into its itself just like make makes more most not one only other our out over own same should some such than that the their them then there these they this '
  + 'those through too under until use used using very was were what when where which while who why will with without would you your').split(' '));
const STORY = /\b(she|he|her|his|somebody|someone|yesterday|morning|monday|friday|weeks? later|months? later|was|were|had|went|did)\b|\d{2}|"[^"]*\?"/i;
const POINTER = /\b(these|those|this|that way|the same (thing|idea)|so far|everything else|such|the (question|option|answer|first|second|third|other|previous|query|example|snippet|code)s?)\b/i;
const NEEDS_CONTEXT = /^(it|its|this|that|these|those|they|them|he|she|his|her|here|there|both|neither|either|and|but|so|then|yes|no|option|if you|without it|two|three|four|five|all|each|most of|in this|by the|you (now|have|will|can now))\b/i;
const DEFINITION = /^(\w+\W+){1,6}(is|are|means|mean)\b/i;

const words = (text) => new Set((text.toLowerCase().match(/[a-z][a-z+#]{2,}/g) || [])
  .filter((w) => !COMMON.has(w)).map((w) => w.replace(/(ing|ed|es|s)$/, '')));
const plain = (md) => md.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\*\*|__|`/g, '').replace(/(^|\s)[*_]([^*_]+)[*_]/g, '$1$2').replace(/\s+/g, ' ').trim();
const sentences = (text) => text.split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/);

export const keyPoint = (title, body, explanations) => {
  const prose = body.split(/\n\s*\n/).filter((p) => !/^\s*(#|~~~|\||[-*+] |\d+[.)] |>|<|!)|```/.test(p)).map(plain);
  const topic = words(title);
  const count = new Map();
  for (const p of prose) for (const w of words(p)) count.set(w, (count.get(w) || 0) + 1);
  const main = [...count].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([w]) => w);

  const score = (s) => {
    const has = words(s);
    const length = s.split(' ').length;
    return 2 * [...topic].filter((w) => has.has(w)).length
      + 0.7 * main.filter((w) => has.has(w)).length
      + (DEFINITION.test(s) ? 1.5 : 0)
      - (NEEDS_CONTEXT.test(s) ? 4 : 0)
      - (POINTER.test(s) ? 2.5 : 0)
      - (/[?:]$|\b(chapter|course|lesson|above|below|following)\b/i.test(s) ? 4 : 0)
      - (length < 8 ? 3 : Math.max(0, length - 34) / 3);
  };
  return [
    ...explanations.filter(Boolean).map((e) => sentences(plain(e))[0]).map((s) => [score(s) + 2.5, s]),
    ...sentences(prose[0] || '').filter(Boolean).map((s) => [score(s) - (STORY.test(s) ? 5 : 0), s]),
  ].sort((a, b) => b[0] - a[0])[0]?.[1] || '';
};
