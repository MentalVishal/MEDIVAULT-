import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Phone, HeartPulse } from 'lucide-react';
import api, { errMsg } from '../api';
import { useToast } from '../context/ToastContext';
import { Avatar, Empty, Field, Loading, Modal, PageHeader, ConfirmDelete } from '../components/ui';

export default function Emergency() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/emergency').then((r) => setList(r.data));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (form._id) await api.put(`/emergency/${form._id}`, form); else await api.post('/emergency', form);
      toast(form._id ? 'Contact updated' : 'Contact added'); setForm(null); load();
    } catch (x) { toast(errMsg(x), 'error'); } finally { setBusy(false); }
  };
  const remove = async (c) => {
    if (!ConfirmDelete(c.name)) return;
    try { await api.delete(`/emergency/${c._id}`); toast('Contact removed'); load(); } catch (x) { toast(errMsg(x), 'error'); }
  };

  if (!list) return <Loading />;
  const blank = { name: '', phoneNumber: '', relation: '' };

  return (
    <>
      <PageHeader title="Emergency contacts" sub="People to call first, one tap away on your phone."
        action={<button className="btn primary" onClick={() => setForm(blank)}><Plus size={17} /> Add contact</button>} />
      {list.length === 0 ? (
        <div className="card"><Empty icon={HeartPulse} title="No emergency contacts" text="Add a doctor, relative or neighbour who should be called in an emergency."
          action={<button className="btn primary" onClick={() => setForm(blank)}>Add contact</button>} /></div>
      ) : (
        <div className="member-grid">
          {list.map((c) => (
            <article key={c._id} className="card contact">
              <div className="member-top"><Avatar name={c.name} size={48} /><div><h3>{c.name}</h3><span className="muted">{c.relation || 'Contact'}</span></div></div>
              <a className="btn primary block" href={`tel:${c.phoneNumber.replace(/[^+\d]/g, '')}`}><Phone size={16} /> {c.phoneNumber}</a>
              <div className="member-actions">
                <span className="spacer" />
                <button className="icon-btn" onClick={() => setForm(c)} aria-label="Edit"><Pencil size={16} /></button>
                <button className="icon-btn danger" onClick={() => remove(c)} aria-label="Delete"><Trash2 size={16} /></button>
              </div>
            </article>
          ))}
        </div>
      )}
      {form && (
        <Modal title={form._id ? 'Edit contact' : 'Add emergency contact'} onClose={() => setForm(null)}
          footer={<><button className="btn ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn primary" form="ec-form" disabled={busy}>{busy ? 'Saving…' : 'Save contact'}</button></>}>
          <form id="ec-form" onSubmit={save} className="form-grid">
            <Field label="Name"><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
            <Field label="Phone number"><input className="input" type="tel" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} placeholder="+91 98765 43210" required /></Field>
            <Field label="Relation (optional)"><input className="input" value={form.relation || ''} onChange={(e) => setForm({ ...form, relation: e.target.value })} placeholder="e.g. Family doctor" /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
