import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Users, Droplet } from 'lucide-react';
import api, { errMsg } from '../api';
import { useToast } from '../context/ToastContext';
import { Avatar, Empty, Field, Loading, Modal, PageHeader, ConfirmDelete } from '../components/ui';

const BLANK = { name: '', age: '', gender: 'Male', bloodGroup: 'Unknown', relation: '', notes: '' };
const GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];
const RELATIONS = ['Self', 'Wife', 'Husband', 'Son', 'Daughter', 'Father', 'Mother', 'Brother', 'Sister', 'Grandfather', 'Grandmother'];

export default function Family() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/family').then((r) => setList(r.data));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (form._id) await api.put(`/family/${form._id}`, form); else await api.post('/family', form);
      toast(form._id ? 'Member updated' : 'Member added');
      setForm(null); load();
    } catch (x) { toast(errMsg(x), 'error'); } finally { setBusy(false); }
  };

  const remove = async (m) => {
    if (!ConfirmDelete(`${m.name} and all their records, medicines and appointments`)) return;
    try { await api.delete(`/family/${m._id}`); toast('Member removed'); load(); } catch (x) { toast(errMsg(x), 'error'); }
  };

  if (!list) return <Loading />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <PageHeader title="Family" sub="Everyone whose health you look after, under one account."
        action={<button className="btn primary" onClick={() => setForm(BLANK)}><Plus size={17} /> Add member</button>} />
      {list.length === 0 ? (
        <div className="card"><Empty icon={Users} title="Add your first family member" text="Records, medicines and appointments are all linked to a member."
          action={<button className="btn primary" onClick={() => setForm(BLANK)}>Add member</button>} /></div>
      ) : (
        <div className="member-grid">
          {list.map((m) => (
            <article className="card member" key={m._id}>
              <div className="member-top">
                <Avatar name={m.name} size={52} />
                <div>
                  <h3>{m.name}</h3>
                  <span className="muted">{m.relation} · {m.age} yrs · {m.gender}</span>
                </div>
              </div>
              <div className="member-meta">
                <span className="blood"><Droplet size={14} /> {m.bloodGroup}</span>
                {m.notes && <p>{m.notes}</p>}
              </div>
              <div className="member-actions">
                <Link className="link" to={`/app/records?member=${m._id}`}>Records</Link>
                <Link className="link" to={`/app/medicines?member=${m._id}`}>Medicines</Link>
                <span className="spacer" />
                <button className="icon-btn" onClick={() => setForm(m)} aria-label={`Edit ${m.name}`}><Pencil size={16} /></button>
                <button className="icon-btn danger" onClick={() => remove(m)} aria-label={`Delete ${m.name}`}><Trash2 size={16} /></button>
              </div>
            </article>
          ))}
        </div>
      )}
      {form && (
        <Modal title={form._id ? 'Edit member' : 'Add family member'} onClose={() => setForm(null)}
          footer={<><button className="btn ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn primary" form="member-form" disabled={busy}>{busy ? 'Saving…' : 'Save member'}</button></>}>
          <form id="member-form" onSubmit={save} className="form-grid">
            <Field label="Full name"><input className="input" value={form.name} onChange={set('name')} required /></Field>
            <Field label="Relation"><input className="input" list="relations" value={form.relation} onChange={set('relation')} placeholder="e.g. Mother" required /><datalist id="relations">{RELATIONS.map((r) => <option key={r} value={r} />)}</datalist></Field>
            <Field label="Age"><input className="input" type="number" min="0" max="120" value={form.age} onChange={set('age')} required /></Field>
            <Field label="Gender"><select className="input" value={form.gender} onChange={set('gender')}><option>Male</option><option>Female</option><option>Other</option></select></Field>
            <Field label="Blood group"><select className="input" value={form.bloodGroup} onChange={set('bloodGroup')}>{GROUPS.map((g) => <option key={g}>{g}</option>)}</select></Field>
            <Field label="Notes (optional)" hint="Allergies, chronic conditions, anything worth knowing in an emergency"><textarea className="input" rows="3" value={form.notes || ''} onChange={set('notes')} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
