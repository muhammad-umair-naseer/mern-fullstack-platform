import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import PageHero from '../../../components/PageHero.jsx';
import AuthFormVisual from '../../../components/heroes/AuthFormVisual.jsx';
import Seo from '../../../seo/Seo.jsx';
import { api } from '../../../lib/api.js';
import Turnstile, { turnstileOn } from '../../../components/Turnstile.jsx';
import PasswordInput from './PasswordInput.jsx';

export default function ForgotPassword() {
  const widget = useRef(null);
  const [challenge, setChallenge] = useState('');
  const checking = turnstileOn && !challenge;
  const { state } = useLocation();
  const [email, setEmail] = useState(state?.email || '');
  const [code, setCode] = useState('');
  const [token, setToken] = useState('');
  const [step, setStep] = useState('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(0);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(n => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function submit(event, resend = false) {
    event.preventDefault();
    if (busy) return;
    const post = (path, fields) => api('/auth/' + path, { method:'POST', auth:false, body:{ email, ...fields } });
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (step === 'email' || resend) {
        try {
          await post('forgot-password', { turnstileToken: challenge });
        } finally {
          widget.current?.reset();
          setChallenge('');
        }
        setStep('code');
        setCode('');
        setWait(60);
        if (resend) setNotice('Check your inbox for the latest code.');
      } else if (step === 'code') {
        setCode('');
        const result = await post('reset-password/verify', { code });
        setToken(result.token);
        setStep('password');
      } else {
        const { password, confirmPassword } = Object.fromEntries(new FormData(event.currentTarget));
        if (password !== confirmPassword) throw new Error('Passwords do not match.');
        await post('reset-password', { password, confirmPassword, token });
        setToken('');
        setStep('done');
      }
    } catch (err) {
      setError(err.message || 'Please try again.');
    } finally { setBusy(false); }
  }

  const [title, accent, description, action] = {
    email: ['Forgot your', 'password?', 'Enter your account email to request a six-digit code.', 'Send code'],
    code: ['Check your', 'email.', <>If this account is eligible, a code will arrive at <strong className="lx-auth-email">{email}</strong>. It expires in 2 minutes.</>, 'Verify code'],
    password: ['Choose a new', 'password.', 'Your code is verified. Set a new password within 5 minutes.', 'Reset password'],
    done: ['Password', 'updated.', 'Your previous sessions have ended. Sign in with your new password.'],
  }[step];

  return <main>
    <Seo title="Reset password" path="/forgot-password" noindex />
    <PageHero label="Account recovery" lines={[title, <em key="accent">{accent}</em>]} lede={description}
      visual={<AuthFormVisual mode="login">
        {step === 'done' ? <Link className="btn lx-btn" to="/login">Sign in</Link> :
          <form key={step} className="lx-auth-form" onSubmit={submit}>
            {error && <p className="lx-auth-alert lx-auth-alert--error" role="alert">{error}</p>}
            {notice && <p role="status">{notice}</p>}
            {step === 'email' && <div>
              <label className="lx-auth-label" htmlFor="email">Email address</label>
              <input className="lx-auth-input" id="email" type="email" autoComplete="email" value={email}
                required disabled={busy} onChange={e => setEmail(e.target.value)} />
            </div>}
            {step === 'code' && <div>
              <label className="lx-auth-label" htmlFor="code">Verification code</label>
              <input className="lx-auth-input lx-auth-code" id="code" inputMode="numeric" autoComplete="one-time-code"
                value={code} required pattern="[0-9]{6}" onChange={e => setCode(e.target.value.replace(/\D/g,'').slice(0,6))} />
            </div>}
            {step === 'password' && ['password','confirmPassword'].map(name => {
              const label = name === 'password' ? 'New password' : 'Confirm password';
              return <div key={name}>
                <label className="lx-auth-label" htmlFor={name}>{label}</label>
                <PasswordInput label={label.toLowerCase()} className="lx-auth-input" id={name} name={name}
                  required minLength={8} maxLength={72} autoComplete="new-password" placeholder="At least 8 characters" />
              </div>;
            })}
            {(step === 'email' || step === 'code') &&
              <Turnstile ref={widget} action="password_reset" onToken={setChallenge} />}
            <button type="submit" className="btn lx-btn lx-auth-submit" disabled={busy || (step === 'email' && checking)}>{busy ? 'Please wait…' : action}</button>
            {step === 'code' && <button type="button" className="lx-auth-textbtn" disabled={busy || checking || wait > 0}
              onClick={e => submit(e,true)}>{wait ? 'Resend in ' + wait + 's' : 'Send a new code'}</button>}
            {step !== 'email' && <button type="button" className="lx-auth-textbtn" disabled={busy}
              onClick={() => { setStep('email'); setError(''); setNotice(''); setToken(''); setCode(''); }}>Start again</button>}
            <Link className="lx-auth-switch lx-link" to="/login">Back to sign in</Link>
          </form>}
      </AuthFormVisual>} />
  </main>;
}
