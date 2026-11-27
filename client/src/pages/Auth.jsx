import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, BellRing, FolderHeart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api';
import { Logo } from '../components/Layout';
import { Field } from '../components/ui';

function AuthShell({ title, sub, children, footer }) {
  return (
    <div className="auth">
      <section className="auth-side">
        <Logo light />
        <div>
          <h2>Every report, every dose, one safe place for the whole family.</h2>
          <ul>
            <li><FolderHeart size={20} /> Prescriptions and lab reports, organised by person</li>
            <li><BellRing size={20} /> Medicine reminders that arrive on time</li>
            <li><ShieldCheck size={20} /> Encrypted passwords and private file storage</li>
          </ul>
        </div>
        <small>MediVault · BCA project, IGNOU</small>
      </section>
      <section className="auth-form">
        <div className="auth-card">
          <h1>{title}</h1>
          <p className="muted">{sub}</p>
          {children}
          <p className="auth-foot">{footer}</p>
        </div>
      </section>
    </div>
  );
}

const PasswordInput = ({ value, onChange, placeholder, autoComplete }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input className="input" type={show ? 'text' : 'password'} value={value} onChange={onChange} placeholder={placeholder} autoComplete={autoComplete} required />
      <button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
};

export function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/app" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { await login(f); nav('/app'); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Welcome back" sub="Log in to see today's medicines and your family's records."
      footer={<>New to MediVault? <Link to="/register">Create an account</Link></>}>
      <form onSubmit={submit}>
        {err && <div className="alert">{err}</div>}
        <Field label="Email"><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="you@example.com" autoComplete="email" required /></Field>
        <Field label="Password"><PasswordInput value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="Your password" autoComplete="current-password" /></Field>
        <button className="btn primary block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      <div className="demo-box">
        <strong>Try the demo</strong>
        <button type="button" onClick={() => setF({ email: 'demo@medivault.com', password: 'Demo@123' })}>Use family account</button>
        <button type="button" onClick={() => setF({ email: 'admin@medivault.com', password: 'Admin@123' })}>Use admin account</button>
      </div>
    </AuthShell>
  );
}

export function Register() {
  const { user, register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/app" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { await register(f); nav('/app/family'); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Create your account" sub="You will be the family head. Add members after signing up."
      footer={<>Already have an account? <Link to="/login">Log in</Link></>}>
      <form onSubmit={submit}>
        {err && <div className="alert">{err}</div>}
        <Field label="Full name"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Your name" autoComplete="name" required /></Field>
        <Field label="Email"><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="you@example.com" autoComplete="email" required /></Field>
        <Field label="Password" hint="At least 6 characters"><PasswordInput value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="Create a password" autoComplete="new-password" /></Field>
        <button className="btn primary block" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
    </AuthShell>
  );
}
