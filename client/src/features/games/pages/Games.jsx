import { gameUrlFor } from '../../../config.js';
import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import Seo from '../../../seo/Seo.jsx';
import { AdSlot } from '../../../lib/adsense.jsx';
import { breadcrumbs, hostedArticle, itemList } from '../../../seo/schema.js';
import { absolute } from '../../../seo/site.js';
import PageHero from '../../../components/PageHero.jsx';
import GamesVisual from '../../../components/heroes/GamesVisual.jsx';
import PostCard from '../../../components/PostCard.jsx';
import ServiceArticle from '../../../components/ServiceArticle.jsx';
import { POSTS, postPath } from '../../../data/blog.generated.js';
import { parseBlogContent } from '../../../lib/blogParser.js';
import { useRevealOnScroll } from '../../../hooks/useRevealOnScroll.jsx';
import { useGridReveal } from '../../../hooks/useGridReveal.jsx';
import { gamesPhotos } from '../../../assets/games/index.js';

// One line and three tags each; the games speak for themselves once opened.
// Every claim here is in the game's own README (games/<id>/README.md).
const GAMES = [
  {
    id: 'gotcha-rush',
    kind: 'Code quiz',
    title: 'Gotcha Rush',
    line: 'Read the snippet, call what it prints, beat the clock.',
    tags: ['JS, Python & SQL', 'Live rooms', 'Daily Five'],
    port: 3001,
  },
  {
    id: 'typedash',
    kind: 'Typing race',
    title: 'TypeDash',
    line: 'Race four other cars through the same passage, live.',
    tags: ['Live races', 'Ghost replays', 'Daily challenge'],
    port: 4001,
  },
  {
    id: 'pickparty',
    kind: 'Party draft',
    title: 'PickParty',
    line: 'Draft the best picks, read the room, dodge the dud.',
    tags: ['Snake drafts', 'Live auction', 'Daily read'],
    port: 5001,
  },
  {
    id: 'sketch-and-guess',
    kind: 'Drawing party',
    title: 'Sketch & Guess',
    line: 'Pick a word, sketch it on the canvas, race to guess.',
    tags: ['Live rooms', 'Bots that draw', 'Daily doodles'],
    port: 7001,
  },
  {
    id: 'arena-duel',
    kind: 'Sword fighting',
    title: 'Arena Duel',
    line: 'Block, dodge and strike back in a 3D arena, alone or against a friend.',
    tags: ['Online duels', '8 fighters', 'Survival mode'],
    // Hosted on its own subdomain, outside the compose stack and the site sign-in.
    url: 'https://arena.cortexissolutionhub.com/?full',
  },
];

// The whole stack starts from the compose file at the repository root. It
// refuses to start without three secrets, hence the .env step.
const QUICK_START = [
  { cmd: 'git clone https://github.com/abdullah5654/cortexis-website.git' },
  { cmd: 'cd cortexis-website' },
  { cmd: 'cp .env.example .env', note: '# add your three secrets' },
  { cmd: 'docker compose up --build' },
];

const SERVICES = ['website', 'gotcha-rush', 'typedash', 'pickparty', 'sketch-and-guess', 'postgres', 'redis'];

// The guide that lives on this page (its markdown names /games as home), and
// the other game guides, each on its own URL so each can rank for its query.
const PATH = '/games';
const ARTICLE = POSTS.find((p) => p.slug === 'free-coding-games-in-your-browser' || p.home === PATH);
const GUIDES = POSTS.filter((p) => (p.category === 'games' || (p.tags && p.tags.includes('games'))) && p.slug !== 'free-coding-games-in-your-browser');
const SCHEMA = [
  breadcrumbs([
    { name: 'Home', path: '/' },
    { name: 'Games', path: PATH },
  ]),
  // The games themselves: the room games by their indexed /games/<id> pages,
  // Arena Duel by its own site.
  {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Cortexis browser games',
    numberOfItems: GAMES.length,
    itemListElement: GAMES.map((g, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: g.title,
      url: g.url ? g.url.replace(/\?.*$/, '') : absolute(`/games/${g.id}`),
    })),
  },
  ...(GUIDES.length ? [itemList(GUIDES, postPath)] : []),
  ...(ARTICLE ? hostedArticle(ARTICLE, PATH, parseBlogContent(ARTICLE.body).faqs) : []),
];

// Every card opens its game in a new tab: the four room games on their own
// origin (as the old "New tab" link did, so the game's own sign-in carries
// over), Arena Duel on its fixed URL. ?signin=auto makes a room game check once
// with /games/connect whether the visitor is signed in here. The in-page /games/<id> routes stay for
// old links but are no longer linked from the cards.
const playUrl = (game) => {
  if (game.url) return game.url;
  const origin = gameUrlFor(game.port);
  return origin ? `${origin}/?signin=auto` : '/contact?interest=games';
};

export default function Games() {
  const gamesRef = useRevealOnScroll();
  const localRef = useRevealOnScroll();
  const guidesRef = useRevealOnScroll();
  const guidesGridRef = useGridReveal([]);

  return (
    <main className="gp">
      <Seo
        title="Free Browser Games: Code Quiz, Typing Race, Party Draft, Drawing and Sword Fighting"
        description="Five free browser games: guess code outputs in Gotcha Rush, race live in TypeDash, draft in PickParty, sketch and guess in Sketch & Guess, or duel with swords in Arena Duel. No sign-up required."
        path={PATH}
        image={ARTICLE?.image}
        schema={SCHEMA}
      />

      <PageHero
        label="Playground"
        lines={['Play fast,', <em key="em">think faster.</em>]}
        lede="Five multiplayer games: a code quiz, a typing race, a drafting party game, a live drawing arena, and a 3D sword fighting duel."
        actions={[
          { href: '#game-cards', label: 'Choose a game', primary: true },
          { href: '#run-locally', label: 'Run it locally' },
        ]}
        visual={<GamesVisual />}
      />

      <section
        id="game-cards"
        ref={gamesRef}
        className="gp-section lx-wrap"
        aria-labelledby="gp-games-title"
      >
        <header className="gp-head">
          <span className="lx-label" data-reveal>
            <span className="lx-label-num">01</span>Five games
          </span>
          <h2 id="gp-games-title" className="lx-h2 gp-title" data-reveal>
            Pick your <em>arena.</em>
          </h2>
        </header>

        <div className="gp-grid">
          {GAMES.map((game, i) => {
            const photo = gamesPhotos[game.id];
            return (
              // The cell takes the scroll entrance and the card the hover lift,
              // so GSAP and the CSS transition never drive the same transform.
              <div key={game.id} className="gp-cell" data-reveal>
                <article className="gp-card lx-glass">
                  <a
                    href={playUrl(game)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gp-media lx-frame"
                    data-reveal-media
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    <span className="gp-drift" data-parallax="4">
                      <span className="gp-zoom">
                        <img src={photo.src} alt="" loading="lazy" decoding="async" />
                      </span>
                    </span>
                    <span className="gp-num">{String(i + 1).padStart(2, '0')}</span>
                  </a>

                  <div className="gp-body">
                    <span className="gp-kind">{game.kind}</span>
                    <h3 className="gp-name">{game.title}</h3>
                    <p className="gp-line">{game.line}</p>
                    <ul className="gp-tags" aria-label={`${game.title} features`}>
                      {game.tags.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                    <div className="gp-actions">
                      <a href={playUrl(game)} target="_blank" rel="noopener noreferrer" className="btn lx-btn">
                        Play {game.title}
                        <span className="sr-only"> (opens in a new tab)</span>
                        <span className="lx-btn-disc" aria-hidden="true">
                          <ArrowUpRight size={15} />
                        </span>
                      </a>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </section>

      {GUIDES.length > 0 && (
        <section
          id="guides"
          ref={guidesRef}
          className="gp-section lx-wrap"
          aria-labelledby="gp-guides-title"
        >
          <header className="gp-head">
            <span className="lx-label" data-reveal>
              <span className="lx-label-num">02</span>Guides
            </span>
            <h2 id="gp-guides-title" className="lx-h2 gp-title" data-reveal>
              Sharpen <em>up.</em>
            </h2>
          </header>

          {/* The first card spans two columns, so five guides fill two rows of three. */}
          <div ref={guidesGridRef} className="grid gap-6 lg:gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {GUIDES.map((p, i) => (
              <div key={p.slug} className={i === 0 ? 'sm:col-span-2 grid' : 'grid'}>
                <PostCard post={p} featured={i === 0} />
              </div>
            ))}
          </div>
        </section>
      )}

      <section
        id="run-locally"
        ref={localRef}
        className="gp-section gp-local-wrap lx-wrap"
        aria-labelledby="gp-local-title"
      >
        <div className="gp-local lx-glass">
          <div className="gp-local-copy">
            <span className="lx-label" data-reveal>
              <span className="lx-label-num">03</span>Run locally
            </span>
            <h2 id="gp-local-title" className="lx-h2 gp-title" data-reveal>
              One <em>compose</em> file.
            </h2>
            <p className="gp-local-lede" data-reveal>
              Docker runs the four room games beside the site.
            </p>
            <ul className="gp-ports" data-reveal>
              {GAMES.filter((g) => g.port).map((g) => (
                <li key={g.id}>
                  <span>{g.title}</span>
                  <code>:{g.port}</code>
                </li>
              ))}
            </ul>
          </div>

          <div className="gp-term" data-reveal>
            <div className="gp-term-bar" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <pre className="gp-term-body">
              <code>
                {QUICK_START.map((l) => (
                  <span className="gp-term-line" key={l.cmd} data-reveal>
                    <span className="gp-term-prompt" aria-hidden="true">$ </span>
                    {l.cmd}
                    {l.note && <span className="gp-term-note">  {l.note}</span>}
                  </span>
                ))}
                <span className="gp-term-line" aria-hidden="true" data-reveal>
                  <span className="gp-term-prompt">$ </span>
                  <span className="gp-term-caret" />
                </span>
              </code>
            </pre>
            <ul className="gp-stack" aria-label="Services the compose file starts">
              {SERVICES.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <AdSlot />

      {ARTICLE && <ServiceArticle post={ARTICLE} label="From the playground" />}
    </main>
  );
}
