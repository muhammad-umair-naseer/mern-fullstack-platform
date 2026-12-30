'use strict';
/**
 * Solo play in the browser: Today's eight and Doodle Dash. The server deals the
 * doodles, times them and scores them (server/dash.js); this file draws them,
 * sends guesses and shows the result. It also runs the self-drawing doodle on
 * the home page.
 */
(function () {
  const { $, h, avatar, toast, play, confetti, plural, profile, showScreen, goHome, maskBoxes, diffChip } = window.SG;
  const SG = window.SG;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
  const TITLES = { daily: 'Today’s eight', dash: 'Doodle Dash' };
  const CELLS = { y: '🟩', h: '🟨', n: '⬜' };
  const REVEAL_MS = 1500;

  let run = null;      // { id, mode, grid, seen:[{word, ops, ok}] }
  let doodle = null;   // the open one: server deal + { endsAt, hintsAsked }
  let busy = false;    // a request that closes the doodle is on its way

  async function call(step, body) {
    const res = await fetch(`/api/dash/${step}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-session-token': SG.token() || '' }, body: JSON.stringify({ run: run && run.id, ...body })
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(out.error || 'The server did not answer.'), { status: res.status });
    return out;
  }

  // ---------- start ----------
  async function start(mode) {
    const who = profile();
    if (!who || busy) return;
    busy = true;
    try {
      run = null;
      const out = await call('start', { mode, ...who });
      run = { id: out.run, mode, grid: out.grid || '', seen: [] };
      $('dashTitle').textContent = TITLES[mode];
      $('dash').dataset.mode = mode;
      $('dashPlay').hidden = false;
      $('dashResult').hidden = true;
      $('dashScore').textContent = '0';
      history.replaceState(null, '', `/${mode}`);
      showScreen('dash');
      window.scrollTo(0, 0);
      take(out);
    } catch (err) { toast(err.message, 'error'); } finally { busy = false; }
  }
  $('dailyBtn').addEventListener('click', () => start('daily'));
  $('dashBtn').addEventListener('click', () => start('dash'));
  $('dashAgain').addEventListener('click', () => start('dash'));
  $('dashHome').addEventListener('click', goHome);
  $('dashLeave').addEventListener('click', goHome); // a daily keeps its place on the server; its clock runs on

  // ---------- one doodle ----------
  function take(out) {
    if (out.result) return finish(out.result);
    open(out.doodle);
  }

  function open(d) {
    doodle = { ...d, endsAt: performance.now() + d.left, asked: 0, startedAt: performance.now() - (d.ms - d.left) };
    drawDots();
    $('dashStamp').hidden = true;
    $('dashScore').textContent = d.score;
    setMask(d.mask);
    const input = $('dashInput');
    input.value = '';
    input.disabled = false;
    input.focus({ preventScroll: true });
    // Drawn in under half the time there is, so a full look is always possible.
    window.Canvas.replay($('dashBoard'), d.ops, run.mode === 'daily' ? 9000 : 4200);
  }

  function setMask(mask) { $('dashMask').replaceChildren(...maskBoxes(mask), diffChip(doodle.difficulty)); }

  function drawDots() {
    const cells = [...run.grid];
    if (run.mode === 'dash') return $('dashDots').replaceChildren(h('span', { class: 'dash-count' }, plural(cells.filter((c) => c !== 'n').length, 'doodle')));
    return $('dashDots').replaceChildren(...Array.from({ length: 8 }, (_, i) => h('i', { class: cells[i] ? `is-${cells[i]}` : i === cells.length ? 'is-now' : '' })));
  }

  $('dashForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('dashInput');
    const text = input.value.trim();
    if (!text || busy || !doodle) return;
    const asked = doodle;
    input.value = '';
    try {
      const r = await call('guess', { text });
      if (doodle !== asked) return;
      if (!r.open) return void closed(r);
      setMask(r.mask);
      input.placeholder = r.close ? `“${text}” is so close!` : `Not “${text}”`;
      play(r.close ? 'close' : 'tick');
      $('dashForm').classList.remove('shake'); void $('dashForm').offsetWidth; $('dashForm').classList.add('shake');
    } catch (err) { lost(err); }
  });

  async function skip(late) {
    if (busy || !doodle) return;
    busy = true;
    try { await closed({ late, ...(await call('skip')) }); } catch (err) { lost(err); } finally { busy = false; }
  }
  $('dashSkip').addEventListener('click', () => skip(false));

  /** The doodle is closed: stamp the answer on it, then ask for the next one. */
  async function closed(r) {
    const d = doodle;
    const mine = run;
    if (!d) return;
    doodle = null;
    busy = true;
    window.Canvas.renderOps($('dashBoard'), d.ops);
    const hinted = /\p{L}/u.test(d.shown || '');
    mine.grid += r.correct ? (hinted ? 'h' : 'y') : 'n';
    mine.seen.push({ word: r.word, ops: d.ops, ok: r.correct });
    drawDots();
    $('dashInput').disabled = !('ontouchstart' in window); // on phones the keyboard stays up
    $('dashInput').placeholder = 'What is it?';
    $('dashScore').textContent = r.score;
    const stamp = $('dashStamp');
    stamp.className = `dash-stamp ${r.correct ? 'ok' : 'no'}`;
    stamp.replaceChildren(h('b', null, r.word), h('span', null, r.correct ? `+${r.points}${mine.mode === 'dash' ? ' and 4 seconds' : ''}` : r.late ? 'Out of time' : 'Skipped'));
    stamp.hidden = false;
    if (r.correct) { play('correct'); if (mine.mode === 'daily') confetti({ count: 60, y: 0.45, spread: 0.7, duration: 1800 }); } else play('close');
    await wait(mine.mode === 'dash' && r.correct ? 700 : REVEAL_MS);
    try {
      if (run !== mine || $('dash').hidden) return;
      const out = await call('next');
      if (run === mine && !$('dash').hidden) take(out);
    } catch (err) { lost(err); } finally { busy = false; }
  }

  function lost(err) {
    toast(err.message, 'error');
    if (err.status === 410 || err.status === 401) goHome();
  }

  // ---------- the clock ----------
  function tick() {
    if (!run || $('dash').hidden || !doodle) return;
    const left = Math.max(0, doodle.endsAt - performance.now());
    const full = run.mode === 'daily' ? doodle.ms : 60_000;
    $('dashBar').style.transform = `scaleX(${Math.min(1, left / full)})`;
    const secs = Math.ceil(left / 1000);
    if ($('dashSecs').textContent !== String(secs)) {
      $('dashSecs').textContent = secs;
      $('dashClock').classList.toggle('urgent', secs <= 8);
      if (secs > 0 && secs <= 5) play('tick');
    }
    if (left <= 0) { skip(true); return; }
    // A letter is due: the server decides which.
    const waited = performance.now() - doodle.startedAt;
    if (waited > (doodle.hintAt[doodle.asked] ?? Infinity) + 150) {
      const d = doodle;
      d.asked += 1;
      call('hint').then((r) => { if (doodle === d) { d.shown = r.mask; setMask(r.mask); if (/\p{L}/u.test(r.mask)) play('hint'); } }).catch(() => {});
    }
  }
  setInterval(tick, 100);

  // ---------- result ----------
  let shareText = '';
  function finish(r) {
    doodle = null;
    $('dashPlay').hidden = true;
    $('dashResult').hidden = false;
    $('dashScore').textContent = r.score;
    run = run || { mode: r.mode, seen: [] };
    run.grid = r.grid;
    drawDots();
    $('dashKind').textContent = r.mode === 'daily' ? new Date(`${r.day}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) : 'Doodle Dash';
    countTo($('dashTotal'), r.score);
    const cells = [...r.grid];
    $('dashGrid').replaceChildren(...cells.map((c, i) => h('i', { class: `is-${c}`, style: `--i:${Math.min(i, 24)}` })));
    $('dashGrid').setAttribute('aria-label', `${r.correct} right out of ${cells.length}`);
    const beat = r.total > 4 && r.place ? Math.round((100 * (r.total - r.place)) / (r.total - 1)) : null;
    $('dashLine').textContent = [
      r.mode === 'daily' ? `${r.correct} of ${cells.length} named` : `${plural(r.correct, 'doodle')} named`,
      beat != null ? (r.place === 1 ? 'the best so far today' : `better than ${beat}% of players today`) : null,
      r.mode === 'dash' && r.score >= r.best && r.score ? 'your best yet' : r.mode === 'dash' ? `best ${r.best}` : null,
      r.mode === 'daily' ? 'new doodles tomorrow' : null
    ].filter(Boolean).join(' · ');
    $('dashAgain').textContent = r.mode === 'daily' ? 'Play Doodle Dash' : 'Go again';
    $('dashTop').replaceChildren(...r.top.map((p, i) => h('li', { class: `score-row${p.playerId === SG.me() ? ' me' : ''}` },
      h('span', { class: 'rank' }, `#${i + 1}`), avatar(p.avatar, 'sm'), h('span', { class: 'score-name' }, h('span', { class: 'score-name-text' }, p.name)), h('span', { class: 'score-pts' }, String(p.score)))));
    $('dashSeen').replaceChildren(...run.seen.map((s) => {
      const c = h('canvas', { width: 800, height: 600 });
      window.Canvas.renderOps(c, s.ops);
      return h('figure', { class: s.ok ? 'ok' : 'no' }, c, h('figcaption', null, s.word));
    }));
    const link = `${location.origin}/${r.mode}`;
    shareText = r.mode === 'daily'
      ? `Sketch & Guess, ${new Date(`${r.day}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}\n${cells.map((c) => CELLS[c]).join('')}\n${r.score} points\n${link}`
      : `I named ${plural(r.correct, 'doodle')} in Doodle Dash (${r.score} points).\n${link}`;
    if (!r.already && r.score) { play('podium'); confetti(); }
  }

  function countTo(el, n) {
    if (calm) { el.textContent = n; return; }
    const t0 = performance.now();
    const step = (t) => { const k = Math.min(1, Math.max(0, t - t0) / 900); el.textContent = Math.round(n * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  $('dashShare').addEventListener('click', async () => {
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text: shareText });
      else { await navigator.clipboard.writeText(shareText); toast('Copied. Paste it anywhere.'); }
    } catch (err) { if (err.name !== 'AbortError') toast(shareText); }
  });

  // ---------- home page ----------
  async function loadToday() {
    try {
      const t = await (await fetch('/api/dash', { headers: { 'x-session-token': SG.token() || '' } })).json();
      $('dailyDots').replaceChildren(...Array.from({ length: 8 }, (_, i) => h('i', { class: t.daily ? `is-${t.daily.grid[i]}` : '' })));
      $('dailyNote').textContent = t.daily ? `${t.daily.score} points. New ones tomorrow` : t.players > 4 ? `${t.players} played today` : 'Same doodles for everyone';
      $('dashNote').textContent = t.dashBest ? `Your best: ${t.dashBest}` : '60 seconds, name them all';
    } catch { /* the buttons work without it */ }
  }

  let heroOn = false;
  async function hero() {
    if (heroOn) return;
    heroOn = true;
    const live = () => !$('home').hidden && !document.hidden;
    try {
      const list = await (await fetch('/api/dash/sample')).json();
      for (let i = 0; ; i = (i + 1) % list.length) {
        const { word, ops } = list[i];
        const letters = [...word].map((c) => h('span', { class: c === ' ' ? 'gap' : c === '-' ? 'hyphen' : 'box' }, c === '-' ? '-' : ''));
        $('heroMask').replaceChildren(...letters);
        $('heroGuess').className = 'hero-guess';
        await window.Canvas.replay($('heroBoard'), ops, 3600);
        if (calm) { letters.forEach((el, k) => { if (el.className === 'box') el.textContent = word[k]; }); break; }
        for (let k = 0; k < letters.length; k++) if (letters[k].className === 'box') { await wait(70); letters[k].textContent = word[k]; letters[k].classList.add('shown'); }
        $('heroGuess').textContent = `${word}!`;
        $('heroGuess').classList.add('on');
        await wait(1900);
        while (!live()) await wait(600); // nothing moves behind another screen or tab
      }
    } catch { heroOn = false; /* offline: a blank sheet */ }
  }

  document.addEventListener('sg:screen', ({ detail }) => {
    if (detail !== 'dash') { doodle = null; run = null; }
    if (detail === 'home') { loadToday(); hero(); }
  });
  if (!$('home').hidden) { loadToday(); hero(); }
  // a shared /daily or /dash link: straight in for anyone with a name, otherwise the home page
  const asked = (location.pathname.match(/^\/(daily|dash)$/) || [])[1];
  if (asked && $('nameInput').value.trim()) {
    const go = () => (SG.token() ? !SG.inRoom() && start(asked) : setTimeout(go, 150));
    go();
  }
})();
