/**
 * What each public page says, as a short hash, so the sitemap can tell a real
 * change from a rebuild. content/page-dates.json (committed) holds the last
 * hash of every page and the day it changed; scripts/sitemap.mjs compares.
 *
 * After changing a page's words: npm run sitemap:dates, then commit the JSON.
 *
 * ponytail: words are picked out of the JSX with regular expressions, so a
 * sentence built in code can be missed. Hash the prerendered HTML instead if
 * that ever matters.
 */
import { createHash } from 'crypto';
import { existsSync, readFileSync, readdirSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const load = (file) => import(pathToFileURL(resolve(ROOT, file)).href);
const hash = (...parts) => createHash('sha1').update(JSON.stringify(parts).replace(/(\\r)?\\n|\s+/g, ' ')).digest('hex').slice(0, 12);

/** The sentences in a component: text between tags, and quoted prose. */
const words = (file) => {
  const src = readFileSync(resolve(ROOT, 'client/src', file), 'utf8')
    .replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$|^import .*$/gm, '')
    .replace(/className=("[^"]*"|\{[^}]*\})/g, '');
  const between = [...src.matchAll(/>([^<>{}=;]*[A-Za-z][^<>{}=;]*)</g)].map((m) => m[1]);
  const quoted = [...src.matchAll(/(["'`])((?:(?!\1)[^\\\n]|\\.){12,})\1/g)].map((m) => m[2]).filter((t) => / /.test(t) && /[A-Z.,?!]/.test(t));
  return [...between, ...quoted].map((t) => t.replace(/\s+/g, ' ').trim());
};

const { POSTS } = await load('client/src/data/blog.generated.js');
const { TOOLS, IMPLEMENTED } = await load('client/src/data/tools.js');
const { toolSeo } = await load('client/src/data/toolSeo.js');
const { toolFaqs } = await load('client/src/data/toolFaqs.js');
const { SERVICES } = await load('client/src/data/services.js');
const { faqsFor, FAQS } = await load('client/src/data/faqs.js');

const post = (p) => p && [p.title, p.seoTitle, p.description, p.body];
// The post a page shows in full: see `home` in scripts/build-blog.mjs.
const guide = (path) => post(POSTS.find((p) => p.home === path));
const page = (file, path, ...more) => hash(words(`features/${file}`), faqsFor(path), ...more);

/** { '/path': hash } for every page the sitemap can list. */
export const pageHashes = {};

for (const p of POSTS) pageHashes[`/blog/${p.slug}`] = hash(post(p));

const courseList = [];
const COURSES = resolve(ROOT, 'server/src/content/courses');
if (existsSync(COURSES)) {
  for (const file of readdirSync(COURSES).filter((f) => f.endsWith('.js'))) {
    const c = (await import(pathToFileURL(`${COURSES}/${file}`).href)).default;
    courseList.push([c.slug, c.title, c.summary, c.level, c.duration]);
    // Only what the course page shows: never lesson bodies or quizzes.
    pageHashes[`/learn/${c.slug}`] = hash(c.title, c.summary, c.description, c.level, c.duration,
      c.chapters.map((ch) => [ch.title, ch.summary, ch.lessons.map((l) => l.title)]), guide(`/learn/${c.slug}`));
  }
}

const articles = readFileSync(resolve(ROOT, 'client/src/data/toolArticles.jsx'), 'utf8');
const articleFile = (slug) => articles.match(new RegExp(`'${slug}': lazy\\(\\(\\) => import\\('\\.\\./([^']+)'`))?.[1];
for (const t of TOOLS.filter((x) => IMPLEMENTED.has(x.slug))) {
  const file = articleFile(t.slug);
  pageHashes[`/tools/${t.slug}`] = hash(t.name, toolSeo(t.slug), toolFaqs(t.slug), file && words(file));
}

for (const s of SERVICES) pageHashes[`/services/${s.slug}`] = hash(s, guide(`/services/${s.slug}`));
for (const g of ['typedash', 'gotcha-rush', 'pickparty', 'sketch-and-guess']) pageHashes[`/games/${g}`] = hash(guide(`/games/${g}`));

const HOME = ['Hero', 'ValueProposition', 'ServicesPreview', 'ProcessSection', 'Academy', 'CtaBanner', 'Testimonials'];
Object.assign(pageHashes, {
  '/': hash(HOME.map((c) => words(`components/${c}.jsx`))),
  '/services': page('marketing/pages/Services.jsx', '/services', SERVICES.map((s) => [s.title, s.description])),
  '/courses': page('learning/pages/Courses.jsx', '/courses', courseList),
  '/internships': page('forms/pages/Internships.jsx', '/internships'),
  '/tools': page('tools/pages/Tools.jsx', '/tools', TOOLS.map((t) => t.name)),
  '/blog': page('blog/pages/Blog.jsx', '/blog', POSTS.filter((p) => !p.home?.startsWith('/learn/')).map((p) => [p.title, p.description])),
  '/games': page('games/pages/Games.jsx', '/games', guide('/games')),
  '/faq': page('marketing/pages/Faq.jsx', '/faq', FAQS),
  '/your-bot': page('marketing/pages/YourBot.jsx', '/your-bot'),
  '/about': page('marketing/pages/About.jsx', '/about'),
  '/contact': page('forms/pages/Contact.jsx', '/contact'),
  '/terms': page('marketing/pages/Terms.jsx', '/terms'),
  '/privacy': page('marketing/pages/Privacy.jsx', '/privacy'),
});
