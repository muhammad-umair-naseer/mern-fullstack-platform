import { readFileSync } from 'node:fs';
import { act, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdGate, AdSlot, ADSENSE_CLIENT, adsAllowed } from './adsense.jsx';

const script = () => document.querySelector('script[src*="adsbygoogle.js"]');
const show = (path) => render(<MemoryRouter initialEntries={[path]}><AdGate><p>page</p><AdSlot /></AdGate></MemoryRouter>);

test('only listed paths may have ads', () => {
  for (const p of ['/blog', '/blog/typedash-guide', '/courses', '/learn/typescript', '/learn/typescript/chapter/12/complete', '/tools', '/tools/pdf-merge', '/games', '/games/'])
    expect(adsAllowed(p), p).toBe(true);
  for (const p of ['/', '/about', '/services', '/services/web', '/contact', '/internships', '/privacy', '/terms', '/faq', '/login', '/signup',
    '/forgot-password', '/verify', '/dashboard', '/admin', '/certificate/CTX-1', '/learn', '/learn/x/quiz/2', '/learn/x/final', '/learn/x/lesson', '/learn/x/lesson/3', '/learn/x/chapter/2', '/learn/x/chapter/two/complete',
    '/games/connect', '/games/typedash', '/games/any-new-game', '/your-bot', '/whatsapp-bot/terms', '/yourbot', '/a-page-added-tomorrow',
    '/blogs', '/tools/pdf-merge/extra'])
    expect(adsAllowed(p), p).toBe(false);
});

test('the ownership tag is in index.html, for every page', () => {
  expect(readFileSync('index.html', 'utf8').split(`<meta name="google-adsense-account" content="${ADSENSE_CLIENT}" />`)).toHaveLength(2);
});

test('the script waits for input, stays off blocked paths, and a blocked page never mounts beside it', () => {
  const blocked = show('/learn/x/final');
  act(() => { window.dispatchEvent(new Event('scroll')); });
  expect(script()).toBeNull();
  expect(blocked.container.textContent).toBe('page');
  blocked.unmount();
  show('/blog').unmount();
  expect(script()).not.toBeNull();
  expect(show('/learn/x/final').container.textContent).not.toContain('page');
});
