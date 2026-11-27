import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, Pill, Clock, X } from 'lucide-react';
import api, { errMsg } from '../api';
import { useToast } from '../context/ToastContext';
import { Avatar, Empty, Field, Loading, Modal, PageHeader, ConfirmDelete } from '../components/ui';
import { addDays, fmtDate, toInputDate } from '../utils';

const PRESETS = {
  'Once daily': ['08:00'],
  'Twice daily': ['08:00', '20:00'],
  'Three times daily': ['08:00', '14:00', '21:00'],
  Custom: ['08:00'],
};

const fmt12 = (t) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

function courseProgress(m) {
  const start = new Date(m.startDate), end = new Date(m.endDate), now = new Date();
  end.setHours(23, 59, 59, 999);
  if (now > end) return { pct: 100, label: 'Course finished', done: true };
  const total = Math.max(1, (end - start) / 86400000);
  const left = Math.ceil((end - now) / 86400000);
  return { pct: Math.min(100, Math.max(0, ((total - left) / total) * 100)), label: left === 1 ? 'Last day' : `${left} days left`, done: false };
}

export default function Medicines() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const memberFilter = params.get('member') || '';
  const [members, setMembers] = useState([]);
  const [list, setList] = useState(null);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get('/family').then((r) => setMembers(r.data)); }, []);
  const load = () => api.get('/medicines', { params: memberFilter ? { member: memberFilter } : {} }).then((r) => setList(r.data));
  useEffect(() => { load(); }, [memberFilter]);

  const openNew = () => members.length
    ? setForm({ member: memberFilter || members[0]._id, medicineName: '', dosage: '', frequency: 'Twice daily', times: PRESETS['Twice daily'], startDate: toInputDate(), endDate: toInputDate(addDays(7)), instructions: '' })
    : toast('Add a family member first', 'error');

  const openEdit = (m) => setForm({ ...m, member: m.member._id, startDate: toInputDate(m.startDate), endDate: toInputDate(m.endDate), instructions: m.instructions || '' });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (form._id) await api.put(`/medicines/${form._id}`, form); else await api.post('/medicines', form);
      toast(form._id ? 'Medicine updated, reminders rescheduled' : 'Medicine added, reminders scheduled');
      setForm(null); load();
    } catch (x) { toast(errMsg(x), 'error'); } finally { setBusy(false); }
  };

  const remove = async (m) => {
    if (!ConfirmDelete(`${m.medicineName} and its reminders`)) return;
    try { await api.delete(`/medicines/${m._id}`); toast('Medicine deleted'); load(); } catch (x) { toast(errMsg(x), 'error'); }
  };

  const setTime = (i, v) => setForm({ ...form, frequency: 'Custom', times: form.times.map((t, k) => (k === i ? v : t)) });

  if (!list) return <Loading />;
  return (
    <>
      <PageHeader title="Medicines" sub="Set the schedule once. MediVault reminds you at every dose."
        action={<button className="btn primary" onClick={openNew}><Plus size={17} /> Add medicine</button>} />
      <div className="chips">
        <button className={`chip ${!memberFilter ? 'on' : ''}`} onClick={() => setParams({})}>Everyone</button>
        {members.map((m) => <button key={m._id} className={`chip ${memberFilter === m._id ? 'on' : ''}`} onClick={() => setParams({ member: m._id })}>{m.name}</button>)}
      </div>

      {list.length === 0 ? (
        <div className="card"><Empty icon={Pill} title="No medicines added" text="Enter the dose, timings and course length. Reminders are created automatically."
          action={<button className="btn primary" onClick={openNew}>Add medicine</button>} /></div>
      ) : (
        <div className="med-grid">
          {list.map((m) => {
            const p = courseProgress(m);
            return (
              <article key={m._id} className={`card med ${p.done ? 'finished' : ''}`}>
                <div className="med-top">
                  <span className="pill-ico"><Pill size={20} /></span>
                  <div className="grow"><h3>{m.medicineName}</h3><span className="muted">{m.dosage} · {m.frequency}</span></div>
                  <button className="icon-btn" onClick={() => openEdit(m)} aria-label="Edit"><Pencil size={16} /></button>
                  <button className="icon-btn danger" onClick={() => remove(m)} aria-label="Delete"><Trash2 size={16} /></button>
                </div>
                <div className="times">{m.times.map((t) => <span key={t} className="time-chip"><Clock size={13} /> {fmt12(t)}</span>)}</div>
                {m.instructions && <p className="muted">{m.instructions}</p>}
                <div className="progress"><i style={{ width: `${p.pct}%` }} /></div>
                <div className="med-foot">
                  <span className="who"><Avatar name={m.member?.name} size={22} /> {m.member?.name}</span>
                  <span className="muted">{fmtDate(m.startDate)} → {fmtDate(m.endDate)} · {p.label}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {form && (
        <Modal wide title={form._id ? 'Edit medicine' : 'Add medicine'} onClose={() => setForm(null)}
          footer={<><button className="btn ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn primary" form="med-form" disabled={busy}>{busy ? 'Saving…' : 'Save and schedule'}</button></>}>
          <form id="med-form" onSubmit={save} className="form-grid two">
            <Field label="For"><select className="input" value={form.member} onChange={(e) => setForm({ ...form, member: e.target.value })}>{members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}</select></Field>
            <Field label="Medicine name"><input className="input" value={form.medicineName} onChange={(e) => setForm({ ...form, medicineName: e.target.value })} placeholder="e.g. Metformin" required /></Field>
            <Field label="Dosage"><input className="input" value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} placeholder="e.g. 500 mg or 1 tablet" required /></Field>
            <Field label="How often"><select className="input" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value, times: [...PRESETS[e.target.value]] })}>{Object.keys(PRESETS).map((f) => <option key={f}>{f}</option>)}</select></Field>
            <Field label="Start date"><input className="input" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required /></Field>
            <Field label="End date" hint="Courses can run up to 90 days"><input className="input" type="date" min={form.startDate} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required /></Field>
            <div className="full">
              <span className="lbl">Reminder times</span>
              <div className="time-edit">
                {form.times.map((t, i) => (
                  <span key={i} className="time-input">
                    <input type="time" value={t} onChange={(e) => setTime(i, e.target.value)} required />
                    {form.times.length > 1 && <button type="button" onClick={() => setForm({ ...form, frequency: 'Custom', times: form.times.filter((_, k) => k !== i) })} aria-label="Remove time"><X size={14} /></button>}
                  </span>
                ))}
                {form.times.length < 6 && <button type="button" className="btn ghost sm" onClick={() => setForm({ ...form, frequency: 'Custom', times: [...form.times, '12:00'] })}><Plus size={14} /> Add time</button>}
              </div>
            </div>
            <div className="full"><Field label="Instructions (optional)"><input className="input" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} placeholder="e.g. After meals" /></Field></div>
          </form>
        </Modal>
      )}
    </>
  );
}
