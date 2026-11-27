import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderHeart, BellRing, Users, CalendarClock, PhoneCall, ShieldCheck, Check, Lock, KeyRound, EyeOff, Mail } from 'lucide-react';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Logo } from '../components/Layout';
import { Avatar, Field } from '../components/ui';

const FEATURES = [
  { icon: Users, title: 'One account, the whole family', text: 'Add parents, children and grandparents. Everything stays sorted by person.' },
  { icon: FolderHeart, title: 'Reports that are always at hand', text: 'Upload prescriptions, lab results and bills once. Open them in the waiting room.' },
  { icon: BellRing, title: 'Reminders that follow the schedule', text: 'Enter dosage and timings. Alerts go out in the app and by email at every dose.' },
  { icon: CalendarClock, title: 'Appointments you will not miss', text: 'Track doctor visits and get a heads-up the day before.' },
  { icon: PhoneCall, title: 'Emergency contacts, one tap away', text: 'Keep the family doctor and relatives ready to call.' },
  { icon: ShieldCheck, title: 'Private by design', text: 'Encrypted passwords, token-based login, and files served only to their owner.' },
];

const STEPS = [
  ['Add your family', 'Create the account and add each member with age and blood group.'],
  ['Upload and schedule', 'Store reports, then enter each medicine with its dose and timings.'],
  ['Get reminded', 'Check off doses on the dashboard and see your weekly adherence.'],
];

function HeroCard() {
  const doses = [
    ['8:00 AM', 'Metformin', '500 mg · Ramesh', 'taken'],
    ['9:00 AM', 'Amlodipine', '5 mg · Ramesh', 'taken'],
    ['1:30 PM', 'Vitamin D3', '60,000 IU · Sunita', 'due'],
    ['9:00 PM', 'Cetirizine syrup', '5 ml · Aarav', 'later'],
  ];
  return (
    <div className="hero-card" aria-hidden="true">
      <div className="hero-card-head"><strong>Today's doses</strong><span className="pill">2 of 4 taken</span></div>
      <ol className="timeline">
        {doses.map(([t, n, s, st]) => (
          <li key={n} className={`dose ${st}`}>
            <time>{t}</time><span className="dot" />
            <div className="dose-body"><div><strong>{n}</strong><div className="dose-who muted">{s}</div></div>
              {st === 'taken' && <span className="badge taken">Taken</span>}
              {st === 'due' && <span className="btn primary sm"><Check size={14} /> Taken</span>}
            </div>
          </li>
        ))}
      </ol>
      <div className="hero-note"><Avatar name="Ramesh Sharma" size={30} /><div><strong>Appointment in 2 days</strong><span className="muted block-line">Dr. Anil Verma · PMCH, Patna</span></div></div>
    </div>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', message: '' });
  const [busy, setBusy] = useState(false);

  const send = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const { data } = await api.post('/contact', f); toast(data.message); setF({ name: '', email: '', message: '' }); }
    catch (x) { toast(errMsg(x), 'error'); } finally { setBusy(false); }
  };

  return (
    <div className="landing">
      <header className="l-nav">
        <Logo />
        <nav>
          <a href="#features">Features</a><a href="#how">How it works</a><a href="#security">Security</a><a href="#contact">Contact</a>
        </nav>
        <div className="l-cta">
          {user ? <Link className="btn primary" to="/app">Open dashboard</Link> : <><Link className="btn ghost" to="/login">Log in</Link><Link className="btn primary" to="/register">Get started</Link></>}
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <h1>Your family's health records and medicines, in one safe place.</h1>
          <p>Stop digging through folders of old prescriptions. MediVault keeps every report organised and reminds you when each dose is due.</p>
          <div className="hero-actions">
            <Link className="btn primary lg" to="/register">Create free account</Link>
            <Link className="btn ghost lg" to="/login">Try the demo</Link>
          </div>
          <ul className="hero-points"><li><Check size={16} /> Multiple family members</li><li><Check size={16} /> Email and in-app reminders</li><li><Check size={16} /> Works on phone and desktop</li></ul>
        </div>
        <HeroCard />
      </section>

      <section id="features" className="l-section">
        <h2>Everything a family needs to stay on top of health</h2>
        <div className="feature-list">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="feature"><span className="tile-icon"><Icon size={22} /></span><div><h3>{title}</h3><p>{text}</p></div></div>
          ))}
        </div>
      </section>

      <section id="how" className="l-section alt">
        <h2>Set up in three steps</h2>
        <ol className="steps">
          {STEPS.map(([t, d], i) => (<li key={t}><b>{i + 1}</b><h3>{t}</h3><p>{d}</p></li>))}
        </ol>
      </section>

      <section id="security" className="l-section sec">
        <div>
          <h2>Medical data deserves more care than a shared folder</h2>
          <p className="lead">MediVault is built so that your family's information is only ever visible to you.</p>
        </div>
        <ul className="sec-list">
          <li><Lock size={20} /><div><strong>Encrypted passwords</strong><span>Passwords are hashed with bcrypt and never stored in plain text.</span></div></li>
          <li><KeyRound size={20} /><div><strong>Token-based sessions</strong><span>Every request is checked with a signed JWT that expires after 7 days.</span></div></li>
          <li><EyeOff size={20} /><div><strong>Private file storage</strong><span>Uploaded reports are served only to the account that owns them. Admins see file names, never contents.</span></div></li>
        </ul>
      </section>

      <section id="contact" className="l-section contact">
        <div>
          <h2>Questions or feedback?</h2>
          <p className="lead">MediVault is a final-year BCA project built with the MERN stack. Send a message and it will reach the developer.</p>
          <p className="muted"><Mail size={16} /> support@medivault.app</p>
        </div>
        <form onSubmit={send} className="card">
          <Field label="Name"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></Field>
          <Field label="Email"><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></Field>
          <Field label="Message"><textarea className="input" rows="4" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} required /></Field>
          <button className="btn primary block" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
        </form>
      </section>

      <footer className="l-foot"><Logo light /><span>© {new Date().getFullYear()} MediVault · Smart Family Health Record & Medicine Reminder System</span></footer>
    </div>
  );
}
