import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, CalendarClock, CheckCheck, Ban, MapPin } from 'lucide-react';
import api, { errMsg } from '../api';
import { useToast } from '../context/ToastContext';
import { Avatar, Empty, Field, Loading, Modal, PageHeader, ConfirmDelete } from '../components/ui';
import { fmtTime, toInputDateTime, addDays } from '../utils';

export default function Appointments() {
  const toast = useToast();
  const [tab, setTab] = useState('upcoming');
  const [members, setMembers] = useState([]);
  const [list, setList] = useState(null);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get('/family').then((r) => setMembers(r.data)); }, []);
  const load = () => api.get('/appointments').then((r) => setList(r.data));
  useEffect(() => { load(); }, []);

  const openNew = () => members.length
    ? setForm({ member: members[0]._id, doctorName: '', hospitalName: '', appointmentDate: toInputDateTime(addDays(1)), purpose: '', status: 'Upcoming' })
    : toast('Add a family member first', 'error');

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...form, member: form.member._id || form.member, appointmentDate: new Date(form.appointmentDate).toISOString() };
      if (form._id) await api.put(`/appointments/${form._id}`, body); else await api.post('/appointments', body);
      toast(form._id ? 'Appointment updated' : 'Appointment added');
      setForm(null); load();
    } catch (x) { toast(errMsg(x), 'error'); } finally { setBusy(false); }
  };

  const setStatus = async (a, status) => {
    try { await api.put(`/appointments/${a._id}`, { status }); toast(status === 'Completed' ? 'Marked as completed' : 'Appointment cancelled'); load(); } catch (x) { toast(errMsg(x), 'error'); }
  };
  const remove = async (a) => {
    if (!ConfirmDelete('this appointment')) return;
    try { await api.delete(`/appointments/${a._id}`); toast('Appointment deleted'); load(); } catch (x) { toast(errMsg(x), 'error'); }
  };

  if (!list) return <Loading />;
  const now = new Date();
  const upcoming = list.filter((a) => a.status === 'Upcoming' && new Date(a.appointmentDate) >= now);
  const past = list.filter((a) => !upcoming.includes(a)).reverse();
  const shown = tab === 'upcoming' ? upcoming : past;

  return (
    <>
      <PageHeader title="Appointments" sub="Doctor visits and check-ups, with a reminder a day before."
        action={<button className="btn primary" onClick={openNew}><Plus size={17} /> Add appointment</button>} />
      <div className="chips">
        <button className={`chip ${tab === 'upcoming' ? 'on' : ''}`} onClick={() => setTab('upcoming')}>Upcoming ({upcoming.length})</button>
        <button className={`chip ${tab === 'past' ? 'on' : ''}`} onClick={() => setTab('past')}>Past and cancelled ({past.length})</button>
      </div>

      {shown.length === 0 ? (
        <div className="card"><Empty icon={CalendarClock} title={tab === 'upcoming' ? 'No upcoming appointments' : 'Nothing here yet'} text="Add a doctor visit and MediVault will remind you the day before."
          action={tab === 'upcoming' && <button className="btn primary" onClick={openNew}>Add appointment</button>} /></div>
      ) : (
        <div className="stack">
          {shown.map((a) => {
            const d = new Date(a.appointmentDate);
            return (
              <article key={a._id} className={`card appt ${a.status !== 'Upcoming' ? 'muted-card' : ''}`}>
                <div className="date-block lg"><b>{d.getDate()}</b><span>{d.toLocaleString('en-IN', { month: 'short' })}</span></div>
                <div className="grow">
                  <h3>{a.doctorName} <span className={`badge ${a.status.toLowerCase()}`}>{a.status}</span></h3>
                  <p className="muted"><MapPin size={14} /> {a.hospitalName} · {d.toLocaleDateString('en-IN', { weekday: 'short' })}, {fmtTime(d)}</p>
                  {a.purpose && <p>{a.purpose}</p>}
                  <span className="who"><Avatar name={a.member?.name} size={22} /> {a.member?.name}</span>
                </div>
                <div className="appt-actions">
                  {a.status === 'Upcoming' && <>
                    <button className="btn ghost sm" onClick={() => setStatus(a, 'Completed')}><CheckCheck size={15} /> Done</button>
                    <button className="btn ghost sm" onClick={() => setStatus(a, 'Cancelled')}><Ban size={15} /> Cancel</button>
                  </>}
                  <button className="icon-btn" onClick={() => setForm({ ...a, member: a.member._id, appointmentDate: toInputDateTime(a.appointmentDate) })} aria-label="Edit"><Pencil size={16} /></button>
                  <button className="icon-btn danger" onClick={() => remove(a)} aria-label="Delete"><Trash2 size={16} /></button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {form && (
        <Modal title={form._id ? 'Edit appointment' : 'Add appointment'} onClose={() => setForm(null)}
          footer={<><button className="btn ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn primary" form="appt-form" disabled={busy}>{busy ? 'Saving…' : 'Save appointment'}</button></>}>
          <form id="appt-form" onSubmit={save} className="form-grid">
            <Field label="Patient"><select className="input" value={form.member} onChange={(e) => setForm({ ...form, member: e.target.value })}>{members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}</select></Field>
            <Field label="Doctor"><input className="input" value={form.doctorName} onChange={(e) => setForm({ ...form, doctorName: e.target.value })} placeholder="Dr. Name" required /></Field>
            <Field label="Hospital or clinic"><input className="input" value={form.hospitalName} onChange={(e) => setForm({ ...form, hospitalName: e.target.value })} required /></Field>
            <Field label="Date and time"><input className="input" type="datetime-local" value={form.appointmentDate} onChange={(e) => setForm({ ...form, appointmentDate: e.target.value })} required /></Field>
            <Field label="Reason (optional)"><input className="input" value={form.purpose || ''} onChange={(e) => setForm({ ...form, purpose: e.target.value })} placeholder="e.g. Follow-up, blood test review" /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
