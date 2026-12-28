import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Seo from '../../../seo/Seo.jsx';
import { useAuth } from '../../../context/AuthContext.jsx';
import { api } from '../../../lib/api.js';
import { askTabs, mintGameToken, parseConnect, returnUrl } from '../../../lib/gameConnect.js';
import { Login } from '../../auth/pages/AuthForm.jsx';

/**
 * /games/connect?game=<id>&state=<random>&mode=<ask|auto>: a game sends its
 * player here and gets them back with a one-use token, or as a guest.
 *
 * The game's address comes from the server's own list (GET /auth/games/:id),
 * never from this URL, and `state` goes back untouched: the game takes a token
 * only with the state it made. mode=auto never shows a prompt.
 */
export default function ConnectGame() {
  const { pathname, search } = useLocation();
  const { user, loading } = useAuth();
  const request = parseConnect(search);
  const { game, state, auto } = request || {};
  const [site, setSite] = useState(null);
  // 'wait' | 'login' | 'failed' | 'unknown'
  const [step, setStep] = useState(request ? 'wait' : 'unknown');
  const running = useRef(false);

  // replace: Back from the game must not land here and sign in all over again
  const leave = useCallback((to, token) => window.location.replace(returnUrl(to.url, state, token)), [state]);

  const connect = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setStep('wait');
    let to = null;
    try {
      to = await api(`/auth/games/${game}`, { auth: false });
      setSite(to);
      const token = user ? await mintGameToken(game) : await askTabs(game);
      if (token || auto) leave(to, token);
      else setStep('login');
    } catch (err) {
      if (to && auto) leave(to, null);
      else setStep(err.status === 404 ? 'unknown' : 'failed');
    } finally {
      running.current = false;
    }
  }, [game, user, auto, leave]);

  useEffect(() => {
    if (game && !loading) connect();
  }, [game, loading, connect]);

  const asGuest = site && (
    <p className="lx-auth-switch">
      <button type="button" className="lx-auth-textbtn" onClick={() => leave(site, null)}>
        Go back to {site.title} as a guest
      </button>
    </p>
  );

  const head = (
    <>
      <Seo title="Sign in to a game" path="/games/connect" noindex />
      <meta name="referrer" content="no-referrer" />
    </>
  );

  if (step === 'login') {
    return (
      <>
        <Login from={pathname + search} lede={`Sign in and we’ll take you straight back to ${site.title}.`} extra={asGuest} />
        {head}
      </>
    );
  }

  return (
    <main className="gp">
      {head}
      <section className="gp-section lx-wrap" style={{ minHeight: '70vh', display: 'grid', placeContent: 'center', justifyItems: 'center', gap: '1.25rem', textAlign: 'center' }}>
        {step === 'wait' && (
          <div role="status">
            <h1 className="lx-h2">{site ? `Opening ${site.title}…` : 'One moment…'}</h1>
          </div>
        )}
        {step === 'failed' && (
          <>
            <h1 className="lx-h2">That didn’t go through</h1>
            <p role="alert">We couldn’t connect you to the game. Please try again.</p>
            <button type="button" className="btn lx-btn" onClick={connect}>Try again</button>
            {asGuest}
          </>
        )}
        {step === 'unknown' && (
          <>
            <h1 className="lx-h2">This link doesn’t open a game</h1>
            <p>Start from the game itself, or pick one here.</p>
            <Link to="/games" className="btn lx-btn">See the games</Link>
          </>
        )}
      </section>
    </main>
  );
}
