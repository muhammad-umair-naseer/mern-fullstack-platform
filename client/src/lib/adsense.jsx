import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { INPUT, hasInteracted } from './firstInput.js';

/**
 * Google AdSense. No page has ads unless it is let in twice:
 *   1. its path is on ALLOWED below, and
 *   2. it renders <AdSlot /> (only in its finished state, so a loading, error
 *      or "not found" view of an allowed page never gets the ad script).
 *
 * adsbygoogle.js is added lazily: on the first scroll / pointer / key / touch,
 * or when idle well after load. Never in the prerender (navigator.webdriver).
 * Once it has run it cannot be unloaded, so moving on to a page without ads
 * reloads that page (AdGate), which leaves the script and its ads behind.
 *
 * The ownership tag, <meta name="google-adsense-account">, is in index.html,
 * so every page has it, ads or not.
 */
export const ADSENSE_CLIENT = 'ca-pub-2536625091958666';
// The ad unit's number, from AdSense once the site is approved. While empty, no
// ad and no space for one is drawn.
const AD_SLOT = import.meta.env.VITE_AD_SLOT || '';
const IDLE_AFTER_LOAD_MS = 8000;

// Lessons, quizzes, the final exam and /games/<game> are not matched, so they have no ads.
const ALLOWED = /^\/(blog(\/[^/]+)?|courses|learn\/[^/]+(\/chapter\/\d+\/complete)?|tools(\/[^/]+)?|games)\/?$/;
export const adsAllowed = (pathname) => ALLOWED.test(pathname);

let added = false;
const addScript = () => {
  if (added || navigator.webdriver) return;
  added = true;
  const s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
  document.head.appendChild(s);
};

/** Reloads the page without the ad script, if it was ever added. */
const dropAds = () => {
  if (!added) return;
  document.querySelectorAll('ins.adsbygoogle').forEach((ad) => ad.remove()); // anchor and full-screen ads go at once
  try { sessionStorage.setItem('cx-intro', '1'); } catch { /* no storage */ } // a reload of Home is not a visit starting there
  window.location.reload();
};

/** For a view that must have no ads on a path that may: "not found", an error. */
export function NoAds() {
  useEffect(() => { dropAds(); }, []);
  return null;
}

/** Around the routes: a page off the list is never mounted in a document that has the ad script. */
export function AdGate({ children }) {
  const leaving = !adsAllowed(useLocation().pathname) && added;
  useEffect(() => { if (leaving) dropAds(); }, [leaving]);
  return leaving ? <div className="lx-route-loading" role="status" aria-label="Loading page"><span /></div> : children;
}

/** One ad, in space kept for it. Place it well away from upload, download, quiz and Play buttons. */
export function AdSlot() {
  const { pathname } = useLocation();
  const allowed = adsAllowed(pathname);

  useEffect(() => {
    if (!allowed || added || navigator.webdriver) return undefined;
    if (hasInteracted()) { addScript(); return undefined; }
    let timer;
    const go = () => { cleanup(); addScript(); };
    const idle = () => { timer = setTimeout(() => (window.requestIdleCallback || setTimeout)(go), IDLE_AFTER_LOAD_MS); };
    const cleanup = () => {
      clearTimeout(timer);
      window.removeEventListener('load', idle);
      INPUT.forEach((type) => window.removeEventListener(type, go, true));
    };
    INPUT.forEach((type) => window.addEventListener(type, go, { capture: true, passive: true, once: true }));
    if (document.readyState === 'complete') idle();
    else window.addEventListener('load', idle, { once: true });
    return cleanup;
  }, [allowed]);

  useEffect(() => {
    if (!AD_SLOT || !allowed || navigator.webdriver) return;
    // Until the script runs this is a plain queue: keep one request, for the ad on screen now.
    if (window.adsbygoogle?.loaded) window.adsbygoogle.push({});
    else window.adsbygoogle = [{}];
  }, [allowed, pathname]);

  if (!AD_SLOT || !allowed) return null;
  return (
    <aside className="cx-ad" aria-label="Advertisement">
      <span>Advertisement</span>
      <ins key={pathname} className="adsbygoogle" data-ad-client={ADSENSE_CLIENT} data-ad-slot={AD_SLOT} />
    </aside>
  );
}
