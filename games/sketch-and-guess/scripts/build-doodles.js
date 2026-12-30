#!/usr/bin/env node
'use strict';
/**
 * Builds server/doodles.json: real doodles the bots draw, stroke by stroke.
 *
 * Source: Google's Quick, Draw! dataset (https://github.com/googlecreativelab/quickdraw-dataset),
 * CC BY 4.0. Run by hand; the game only reads the finished file.
 *
 *   node scripts/build-doodles.js CACHE_DIR
 *
 * For each word it reads the first few hundred recognised drawings, keeps the ones
 * closest to what most people drew, and packs each as base64 bytes (x, y, x, y, ...
 * in 0..255), one part per stroke, joined with dots.
 */
const fs = require('fs');
const path = require('path');

const list = (text) => text.split('|').map((w) => w.trim()).filter(Boolean);
const URL_BASE = 'https://storage.googleapis.com/quickdraw_dataset/full/simplified/';
const SAMPLE = 260;
const KEEP = 6;
const BYTES = 420_000;
const RENAME = {
  'teddy-bear': 'teddy bear', 'The Eiffel Tower': 'eiffel tower', 'The Mona Lisa': 'mona lisa',
  rollerskates: 'roller skates', firetruck: 'fire truck',
  'flying saucer': 'ufo', 'tennis racquet': 'tennis racket', 'floor lamp': 'lamp', eyeglasses: 'glasses', rhinoceros: 'rhino'
};
// Every drawing was looked at by eye. DROP: words nobody could tell apart. CUT: single drawings
// (by place in the picked six) that had the answer written on them, were a scribble, or were rude.
// Changing SAMPLE, KEEP or pick() changes the picks, so look at them all again.
const DROP = new Set(list(`
  aircraft carrier|anvil|asparagus|beach|birthday cake|blackberry|blueberry|bottlecap|bush|ceiling fan|cell phone|cello|chandelier|clarinet|coffee cup|cooler|
  dishwasher|diving board|elbow|face|finger|garden|garden hose|hot tub|hurricane|jail|knee|lantern|lighter|marker|mug|nail|ocean|passport|peanut|pickup truck|pool|postcard|
  potato|river|see saw|sink|sleeping bag|speedboat|steak|stereo|stove|streetlight|string bean|sweater|swing set|syringe|toe|trombone|trumpet|van|waterslide`));
const CUT = Object.fromEntries(list(`
  airplane 0|ant 2 3|backpack 0|baseball bat 4|bat 0|bear 1 2 3|belt 1 2|bird 1|boomerang 0 1|bread 0 5|cactus 0 3|calendar 1 4|camel 0 2 3 5|campfire 5|canoe 0 1|
  chair 2 5|compass 3|crayon 0|crocodile 2|cup 4|dolphin 2 5|dragon 2 3 5|drill 0 1|drums 1|The Eiffel Tower 1|elephant 1 3|eraser 0|fan 5|fish 3|flamingo 0 1 2|flashlight 1|
  foot 0 5|fork 0|frog 0 1 3 5|hat 0 2|helicopter 0 5|helmet 5|hospital 0|hot dog 2|hourglass 0 3|jacket 0 5|key 3 4|keyboard 2|ladder 1 4|lighthouse 4|lightning 0 3 5|
  lobster 0 3|mailbox 2|map 0|megaphone 5|mermaid 1 5|The Mona Lisa 5|mosquito 0 5|mountain 1 2|mouse 0 5|moustache 1 4|mouth 4|octopus 0|owl 3 5|parrot 0 2|pig 4|
  pineapple 2|pliers 3 5|police car 4|popsicle 2|purse 2 3|rabbit 1 2|rake 1|rhinoceros 4|roller coaster 4|sandwich 1|saw 1 4|saxophone 1|school bus 3 4 5|scorpion 0 2|
  screwdriver 1 5|sheep 5|shoe 0 4 5|shovel 3|skyscraper 3|smiley face 2|snorkel 3|soccer ball 0|sock 0 4|squirrel 2 3 5|star 0 2|strawberry 1 4 5|submarine 3|swan 4|
  table 1|teapot 2 4|tennis racquet 4 5|tiger 4|toaster 0|toilet 1 2|tooth 0|toothbrush 1|toothpaste 3 5|tornado 3|train 2|truck 0|t-shirt 4|flying saucer 1 5|umbrella 1|
  violin 3|watermelon 0 2|whale 1 5|windmill 0|wristwatch 1 4 5`).map((row) => [row.replace(/( \d)+$/, ''), row.match(/ \d/g).map(Number)]));
const WORDS = {
  easy: `
  airplane|apple|banana|bed|bee|bird|book|bread|bus|butterfly|cactus|cake|camera|candle|car|carrot|cat|chair|clock|cloud|cookie|cow|crown|cup|diamond|
  dog|donut|door|duck|ear|eye|fish|flower|fork|frog|grapes|guitar|hamburger|hammer|hand|hat|house|ice cream|key|ladder|leaf|light bulb|lollipop|moon|
  mountain|mouse|mushroom|nose|pants|pear|pencil|pig|pizza|rabbit|rainbow|sailboat|scissors|shoe|smiley face|snail|snake|snowman|sock|spider|spoon|
  star|strawberry|sun|table|television|tent|tooth|train|tree|t-shirt|umbrella|wheel|eyeglasses|envelope`,
  medium: `
  alarm clock|ambulance|angel|ant|anvil|arm|axe|backpack|bandage|barn|baseball bat|basket|basketball|bat|bathtub|beach|bear|beard|belt|bench|bicycle|
  birthday cake|bowtie|bracelet|brain|bridge|broccoli|broom|bucket|calculator|calendar|camel|campfire|canoe|castle|cell phone|coffee cup|compass|
  computer|couch|crab|crayon|crocodile|dolphin|dragon|drums|dumbbell|elephant|eraser|face|fan|feather|fence|finger|flamingo|flashlight|flip flops|foot|
  frying pan|giraffe|headphones|hedgehog|helicopter|helmet|horse|hot air balloon|hot dog|hourglass|jacket|kangaroo|keyboard|knife|laptop|leg|lightning|
  lion|lipstick|lighthouse|lobster|map|marker|matches|megaphone|mermaid|microphone|microwave|monkey|mosquito|motorbike|moustache|mouth|mug|nail|
  necklace|octopus|onion|owl|paintbrush|palm tree|panda|paper clip|parachute|parrot|peas|penguin|piano|picture frame|pillow|pineapple|popsicle|
  postcard|potato|purse|radio|rain|rake|remote control|river|roller coaster|sandwich|saw|school bus|scorpion|screwdriver|sea turtle|shark|sheep|shorts|
  shovel|skateboard|skull|sleeping bag|snowflake|soccer ball|speedboat|squirrel|stairs|steak|stop sign|suitcase|swan|sweater|sword|teapot|teddy-bear|
  telephone|tiger|toaster|toilet|toothbrush|toothpaste|tornado|tractor|traffic light|truck|vase|violin|washing machine|watermelon|whale|windmill|
  wristwatch|zebra|fireplace|firetruck|police car|streetlight|sink|oven|swing set`,
  hard: `
  aircraft carrier|asparagus|binoculars|blackberry|blueberry|boomerang|bottlecap|bulldozer|bush|cannon|ceiling fan|cello|chandelier|church|clarinet|
  cooler|cruise ship|dishwasher|diving board|dresser|drill|elbow|fire hydrant|floor lamp|flying saucer|garden|garden hose|golf club|harp|hockey stick|
  hospital|hot tub|house plant|hurricane|jail|knee|lantern|lighter|mailbox|ocean|paint can|passport|peanut|pickup truck|pliers|pool|power outlet|
  raccoon|rhinoceros|rollerskates|saxophone|see saw|skyscraper|snorkel|stereo|stethoscope|stove|string bean|submarine|syringe|tennis racquet|
  The Eiffel Tower|The Mona Lisa|toe|trombone|trumpet|van|waterslide`
};

async function fetchSet(cat, cache) {
  const file = path.join(cache, `${cat.replace(/ /g, '_')}.ndjson`);
  if (!fs.existsSync(file)) {
    const res = await fetch(`${URL_BASE}${encodeURIComponent(cat)}.ndjson`, { headers: { Range: `bytes=0-${BYTES}` } });
    if (!res.ok) { console.warn('no drawings for', cat, res.status); return []; }
    const text = await res.text();
    fs.writeFileSync(file, text.slice(0, text.lastIndexOf('\n')));
  }
  return fs.readFileSync(file, 'utf8').split('\n').map((l) => JSON.parse(l)).filter((d) => d.recognized).map((d) => d.drawing).slice(0, SAMPLE);
}

const N = 24;
/** A small blurred, centred picture of the drawing as a unit vector, so two can be compared. */
function raster(drawing) {
  const ox = (255 - Math.max(...drawing.flatMap((s) => s[0]))) / 2;
  const oy = (255 - Math.max(...drawing.flatMap((s) => s[1]))) / 2;
  const v = new Float64Array(N * N);
  const cell = (n) => Math.min(N - 1, Math.floor((n * N) / 256));
  for (const [xs, ys] of drawing) {
    for (let i = 0; i < xs.length; i++) {
      const j = Math.min(i + 1, xs.length - 1);
      for (let t = 0; t <= 1; t += 0.1) {
        const cx = cell(xs[i] + (xs[j] - xs[i]) * t + ox);
        const cy = cell(ys[i] + (ys[j] - ys[i]) * t + oy);
        for (let y = Math.max(0, cy - 1); y <= Math.min(N - 1, cy + 1); y++) for (let x = Math.max(0, cx - 1); x <= Math.min(N - 1, cx + 1); x++) v[y * N + x] = 1;
      }
    }
  }
  const len = Math.hypot(...v) || 1;
  return v.map((n) => n / len);
}
const points = (d) => d.reduce((n, s) => n + s[0].length, 0);

function pick(drawings) {
  let ok = drawings.filter((d) => d.length >= 2 && d.length <= 22 && points(d) >= 22 && points(d) <= 170);
  if (ok.length < KEEP) ok = drawings.filter((d) => points(d) >= 10);
  const vs = ok.map(raster);
  const mean = new Float64Array(N * N);
  for (const v of vs) v.forEach((n, i) => { mean[i] += n / vs.length; });
  const pts = ok.map(points);
  const mid = [...pts].sort((a, b) => a - b)[pts.length >> 1];
  // Close to the average drawing, and a little detail beats a bare outline.
  const score = vs.map((v, k) => v.reduce((s, n, i) => s + n * mean[i], 0) + 0.12 * Math.max(-1, Math.min(1.2, (pts[k] - mid) / 25)));
  return ok.map((d, k) => [score[k], d]).sort((a, b) => b[0] - a[0]).slice(0, KEEP).map((x) => x[1]);
}
const pack = (d) => d.map(([xs, ys]) => Buffer.from(xs.flatMap((x, i) => [x, ys[i]])).toString('base64')).join('.');

(async () => {
  const cache = process.argv[2];
  if (!cache) throw new Error('usage: node scripts/build-doodles.js CACHE_DIR');
  fs.mkdirSync(cache, { recursive: true });
  const todo = Object.entries(WORDS).flatMap(([difficulty, text]) => list(text).map((cat) => ({ cat, difficulty }))).filter((t) => !DROP.has(t.cat));
  const bank = {};
  const work = async () => {
    for (let t = todo.shift(); t; t = todo.shift()) {
      const set = await fetchSet(t.cat, cache);
      if (set.length) bank[RENAME[t.cat] || t.cat] = { difficulty: t.difficulty, art: pick(set).filter((_, i) => !CUT[t.cat]?.includes(i)).map(pack) };
    }
  };
  await Promise.all(Array.from({ length: 8 }, work));
  const rows = Object.keys(bank).sort().map((k) => `${JSON.stringify(k)}:${JSON.stringify(bank[k])}`);
  fs.writeFileSync(path.join(__dirname, '..', 'server', 'doodles.json'), `{\n${rows.join(',\n')}\n}\n`);
  console.log(rows.length, 'words');
})();
