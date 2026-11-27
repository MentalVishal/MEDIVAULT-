import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Upload, Eye, Download, Trash2, FileText, FileImage } from 'lucide-react';
import api, { errMsg } from '../api';
import { useToast } from '../context/ToastContext';
import { Empty, Field, Loading, Modal, PageHeader, ConfirmDelete } from '../components/ui';
import { fmtDate, fmtSize } from '../utils';

const CATEGORIES = ['Prescription', 'Lab report', 'Scan / X-ray', 'Medical bill', 'Vaccination', 'Other'];

export default function Records() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const memberFilter = params.get('member') || '';
  const [members, setMembers] = useState([]);
  const [list, setList] = useState(null);
  const [form, setForm] = useState(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get('/family').then((r) => setMembers(r.data)); }, []);
  const load = () => api.get('/records', { params: memberFilter ? { member: memberFilter } : {} }).then((r) => setList(r.data));
  useEffect(() => { load(); }, [memberFilter]);

  const openFile = async (rec, download = false) => {
    try {
      const { data } = await api.get(`/records/${rec._id}/file`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([data], { type: rec.fileType }));
      if (download) {
        const a = document.createElement('a');
        a.href = url; a.download = rec.fileName; a.click();
      } else window.open(url, '_blank');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { toast(errMsg(e), 'error'); }
  };

  const upload = async (e) => {
    e.preventDefault();
    if (!file) return toast('Choose a file to upload', 'error');
    const fd = new FormData();
    fd.append('file', file);
    ['member', 'category', 'description'].forEach((k) => fd.append(k, form[k] || ''));
    setBusy(true);
    try {
      await api.post('/records', fd);
      toast('Record uploaded'); setForm(null); setFile(null); load();
    } catch (x) { toast(errMsg(x), 'error'); } finally { setBusy(false); }
  };

  const remove = async (r) => {
    if (!ConfirmDelete(r.fileName)) return;
    try { await api.delete(`/records/${r._id}`); toast('Record deleted'); load(); } catch (x) { toast(errMsg(x), 'error'); }
  };

  if (!list) return <Loading />;
  const openForm = () => members.length
    ? setForm({ member: memberFilter || members[0]._id, category: 'Prescription', description: '' })
    : toast('Add a family member first', 'error');

  return (
    <>
      <PageHeader title="Medical records" sub="Prescriptions, reports and bills, stored privately and sorted by person."
        action={<button className="btn primary" onClick={openForm}><Upload size={17} /> Upload record</button>} />

      <div className="chips">
        <button className={`chip ${!memberFilter ? 'on' : ''}`} onClick={() => setParams({})}>Everyone</button>
        {members.map((m) => (
          <button key={m._id} className={`chip ${memberFilter === m._id ? 'on' : ''}`} onClick={() => setParams({ member: m._id })}>{m.name}</button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="card"><Empty icon={FileText} title="No records here yet" text="Upload a PDF or photo of a prescription, lab report or bill (up to 5 MB)."
          action={<button className="btn primary" onClick={openForm}>Upload record</button>} /></div>
      ) : (
        <div className="rec-grid">
          {list.map((r) => (
            <article key={r._id} className="card rec">
              <div className="rec-top">
                <span className="file-ico big">{r.fileType.startsWith('image') ? <FileImage size={22} /> : <FileText size={22} />}</span>
                <span className="badge cat">{r.category}</span>
              </div>
              <h3 title={r.fileName}>{r.fileName}</h3>
              <p className="muted">{r.description || 'No description'}</p>
              <div className="rec-meta"><span>{r.member?.name}</span><span>{fmtDate(r.uploadDate)} · {fmtSize(r.fileSize)}</span></div>
              <div className="member-actions">
                <button className="btn ghost sm" onClick={() => openFile(r)}><Eye size={15} /> View</button>
                <button className="btn ghost sm" onClick={() => openFile(r, true)}><Download size={15} /> Download</button>
                <span className="spacer" />
                <button className="icon-btn danger" onClick={() => remove(r)} aria-label="Delete record"><Trash2 size={16} /></button>
              </div>
            </article>
          ))}
        </div>
      )}

      {form && (
        <Modal title="Upload medical record" onClose={() => setForm(null)}
          footer={<><button className="btn ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn primary" form="rec-form" disabled={busy}>{busy ? 'Uploading…' : 'Upload'}</button></>}>
          <form id="rec-form" onSubmit={upload} className="form-grid">
            <Field label="Family member"><select className="input" value={form.member} onChange={(e) => setForm({ ...form, member: e.target.value })}>{members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}</select></Field>
            <Field label="Type"><select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Description (optional)"><input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. Blood sugar panel, Nov 2026" /></Field>
            <label className={`drop ${file ? 'has' : ''}`}>
              <Upload size={22} />
              <strong>{file ? file.name : 'Choose a PDF or image'}</strong>
              <span>{file ? fmtSize(file.size) : 'PDF, JPG, PNG or WEBP · max 5 MB'}</span>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setFile(e.target.files[0] || null)} hidden />
            </label>
          </form>
        </Modal>
      )}
    </>
  );
}
