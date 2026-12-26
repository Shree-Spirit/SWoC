import { useState } from 'react';
import { ArrowLeft, ArrowRight, Braces, Check, Mail, ShieldCheck } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { authRequest } from '../services/authClient.js';

export default function Login() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [stage, setStage] = useState('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const destination = searchParams.get('next') || '/dashboard';
  const safeDestination = destination.startsWith('/') && !destination.startsWith('//') ? destination : '/dashboard';

  async function requestCode(event) {
    event?.preventDefault?.();
    setError(''); setNotice(''); setBusy(true);
    try {
      await authRequest('request-code', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
      setEmail(email.trim().toLowerCase());
      setStage('code');
      setNotice(`Check ${email.trim()} for your six-digit code.`);
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  }

  async function verifyCode(event) {
    event.preventDefault();
    setError(''); setNotice(''); setBusy(true);
    try {
      const data = await authRequest('verify-code', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, code }) });
      setUser(data.user);
      navigate(safeDestination, { replace: true });
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  }

  return <main className="auth-page">
    <Link className="auth-back-link" to="/"><ArrowLeft size={16} /> Back to ContribuGuide</Link>
    <section className="auth-card" aria-labelledby="auth-title">
      <Link className="auth-brand" to="/" aria-label="ContribuGuide home"><span className="brand-glyph"><Braces size={19} /></span><span>contribu<span className="brand-accent">guide</span></span></Link>
      <div className="auth-icon"><Mail size={21} /></div>
      <span className="auth-eyebrow">YOUR CONTRIBUTOR WORKSPACE</span>
      <h1 id="auth-title">{stage === 'email' ? 'A code to get you in.' : 'Check your inbox.'}</h1>
      <p className="auth-description">{stage === 'email' ? 'Enter your email and we’ll send you a short-lived sign-in code.' : `Enter the six-digit code we sent to ${email}.`}</p>

      {stage === 'email' ? <form className="auth-form" onSubmit={requestCode}>
        <label htmlFor="auth-email">Email address</label>
        <input id="auth-email" type="email" autoComplete="email" required maxLength="254" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Sending code…' : <>Send sign-in code <ArrowRight size={17} /></>}</button>
      </form> : <form className="auth-form" onSubmit={verifyCode}>
        <label htmlFor="auth-code">Six-digit code</label>
        <input id="auth-code" className="auth-code-input" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength="6" required autoFocus value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" />
        <button className="auth-submit" type="submit" disabled={busy || code.length !== 6}>{busy ? 'Verifying…' : <>Verify and open workspace <ArrowRight size={17} /></>}</button>
        <button className="auth-text-button" type="button" disabled={busy} onClick={() => requestCode()}>Send a new code</button>
        <button className="auth-text-button" type="button" disabled={busy} onClick={() => { setStage('email'); setCode(''); setError(''); setNotice(''); }}>Use a different email</button>
      </form>}

      {error && <p className="auth-message auth-error" role="alert">{error}</p>}
      {notice && <p className="auth-message auth-notice" role="status"><Check size={15} /> {notice}</p>}
      <div className="auth-security-note"><ShieldCheck size={16} /><span>Codes expire after 10 minutes. Your sign-in token is kept in a secure, HttpOnly cookie.</span></div>
    </section>
    <p className="auth-footer">Your landing page is public. Email verification is only needed to open the workspace.</p>
  </main>;
}
