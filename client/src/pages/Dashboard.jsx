import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, FileText, Pill, CalendarClock, Check, Undo2, X, FileHeart, ArrowRight, Sun } from 'lucide-react';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar, Loading, Empty } from '../components/ui';
import { fmtDate, fmtTime, greeting } from '../utils';

function AdherenceRing({ percent }) {
  const r = 46, c = 2 * Math.PI * r;
  const p = percent ?? 0;
  return (
    <svg viewBox="0 0 120 120" className="ring" role="img" aria-label={`Adherence ${percent ?? 0} percent`}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--mint-2)" strokeWidth="11" />
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--teal)" strokeWidth="11" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c - (c * p) / 100} transform="rotate(-90 60 60)" />
      <text x="60" y="66" textAnchor="middle" className="ring-num">{percent === null ? '–' : `${p}%`}</text>
    </svg>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [d, setD] = useState(null);

  const load = () => api.get('/dashboard').then((r) => setD(r.data)).catch((e) => toast(errMsg(e), 'error'));
  useEffect(() => { load(); }, []);

  const mark = async (id, status) => {
    try {
      await api.patch(`/reminders/${id}`, { status });
      toast(status === 'taken' ? 'Marked as taken' : status === 'missed' ? 'Marked as skipped' : 'Reminder reset');
      load();
    } catch (e) { toast(errMsg(e), 'error'); }
  };

  if (!d) return <Loading />;
  const now = new Date();
  const doneCount = d.today.filter((r) => r.status === 'taken').length;

  const tiles = [
    { label: 'Family members', value: d.counts.members, icon: Users, to: '/app/family' },
    { label: 'Medical records', value: d.counts.records, icon: FileText, to: '/app/records' },
    { label: 'Active medicines', value: d.counts.medicines, icon: Pill, to: '/app/medicines' },
    { label: 'Upcoming visits', value: d.counts.appointments, icon: CalendarClock, to: '/app/appointments' },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{greeting()}, {user.name.split(' ')[0]}</h1>
          <p>{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
      </div>

      <div className="tiles">
        {tiles.map(({ label, value, icon: Icon, to }) => (
          <Link key={label} to={to} className="tile">
            <span className="tile-icon"><Icon size={20} /></span>
            <div><strong>{value}</strong><span>{label}</span></div>
          </Link>
        ))}
      </div>

      <div className="dash-grid">
        <section className="card timeline-card">
          <div className="card-head">
            <h2>Today's doses</h2>
            {d.today.length > 0 && <span className="pill">{doneCount} of {d.today.length} taken</span>}
          </div>
          {d.today.length === 0 ? (
            <Empty icon={Sun} title="No doses scheduled today" text="Add a medicine and its reminder times will show up here."
              action={<Link className="btn primary" to="/app/medicines">Add medicine</Link>} />
          ) : (
            <ol className="timeline">
              {d.today.map((r) => {
                const due = r.status === 'pending' && new Date(r.reminderTime) <= now;
                const state = r.status === 'pending' ? (due ? 'due' : 'later') : r.status;
                return (
                  <li key={r._id} className={`dose ${state}`}>
                    <time>{fmtTime(r.reminderTime)}</time>
                    <span className="dot" />
                    <div className="dose-body">
                      <div>
                        <strong>{r.medicine?.medicineName}</strong>
                        <span className="muted"> · {r.medicine?.dosage}</span>
                        <div className="dose-who"><Avatar name={r.member?.name} size={20} /> {r.member?.name}{r.medicine?.instructions ? ` · ${r.medicine.instructions}` : ''}</div>
                      </div>
                      <div className="dose-actions">
                        {r.status === 'pending' ? (
                          <>
                            <button className="btn primary sm" onClick={() => mark(r._id, 'taken')}><Check size={15} /> Taken</button>
                            <button className="btn ghost sm" onClick={() => mark(r._id, 'missed')} aria-label="Skip dose"><X size={15} /></button>
                          </>
                        ) : (
                          <>
                            <span className={`badge ${r.status}`}>{r.status === 'taken' ? 'Taken' : 'Missed'}</span>
                            <button className="icon-btn" onClick={() => mark(r._id, 'pending')} aria-label="Undo"><Undo2 size={16} /></button>
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <div className="stack">
          <section className="card adherence">
            <AdherenceRing percent={d.adherence.percent} />
            <div>
              <h3>7-day adherence</h3>
              <p className="muted">{d.adherence.total ? `${d.adherence.taken} of ${d.adherence.total} doses taken on time this week.` : 'Your score appears after the first week of doses.'}</p>
            </div>
          </section>

          <section className="card">
            <div className="card-head"><h3>Upcoming appointments</h3><Link to="/app/appointments" className="link">View all <ArrowRight size={14} /></Link></div>
            {d.appointments.length === 0 ? <p className="muted">Nothing booked. Add the next doctor visit.</p> : d.appointments.map((a) => (
              <div className="appt-row" key={a._id}>
                <div className="date-block"><b>{new Date(a.appointmentDate).getDate()}</b><span>{new Date(a.appointmentDate).toLocaleString('en-IN', { month: 'short' })}</span></div>
                <div><strong>{a.doctorName}</strong><span className="muted block-line">{a.member?.name} · {fmtTime(a.appointmentDate)}</span></div>
              </div>
            ))}
          </section>

          <section className="card">
            <div className="card-head"><h3>Recent records</h3><Link to="/app/records" className="link">View all <ArrowRight size={14} /></Link></div>
            {d.records.length === 0 ? <p className="muted">No reports yet. Upload a prescription or lab report.</p> : d.records.map((r) => (
              <div className="rec-row" key={r._id}>
                <span className="file-ico"><FileHeart size={18} /></span>
                <div><strong>{r.fileName}</strong><span className="muted block-line">{r.member?.name} · {fmtDate(r.uploadDate)}</span></div>
              </div>
            ))}
          </section>
        </div>
      </div>
    </>
  );
}
