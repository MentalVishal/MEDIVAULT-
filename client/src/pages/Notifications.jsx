import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Pill, CalendarClock, Info, Trash2, CheckCheck } from 'lucide-react';
import api, { errMsg } from '../api';
import { useToast } from '../context/ToastContext';
import { Empty, Loading, PageHeader } from '../components/ui';
import { fmtDateTime } from '../utils';

const ICONS = { medicine: Pill, appointment: CalendarClock, system: Info };

export default function Notifications() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const sync = () => window.dispatchEvent(new Event('mv:notif'));
  const load = () => api.get('/notifications').then((r) => setList(r.data));
  useEffect(() => { load(); }, []);

  const readAll = async () => { await api.patch('/notifications/read-all'); sync(); load(); };
  const read = async (n) => { if (!n.read) { await api.patch(`/notifications/${n._id}/read`); sync(); load(); } };
  const remove = async (n) => {
    try { await api.delete(`/notifications/${n._id}`); sync(); load(); } catch (e) { toast(errMsg(e), 'error'); }
  };

  if (!list) return <Loading />;
  return (
    <>
      <PageHeader title="Notifications" sub="Medicine and appointment alerts from the reminder scheduler."
        action={list.some((n) => !n.read) && <button className="btn ghost" onClick={readAll}><CheckCheck size={17} /> Mark all as read</button>} />
      {list.length === 0 ? (
        <div className="card"><Empty icon={Bell} title="You're all caught up" text="Reminders appear here at the time each dose is due." /></div>
      ) : (
        <div className="card list-card">
          {list.map((n) => {
            const Icon = ICONS[n.type] || Info;
            return (
              <div key={n._id} className={`notif ${n.read ? '' : 'unread'}`} onClick={() => read(n)}>
                <span className={`notif-ico ${n.type}`}><Icon size={18} /></span>
                <div className="grow">
                  <strong>{n.link ? <Link to={n.link}>{n.title}</Link> : n.title}</strong>
                  <p className="muted">{n.message}</p>
                  <small className="muted">{fmtDateTime(n.createdAt)}</small>
                </div>
                <button className="icon-btn danger" onClick={(e) => { e.stopPropagation(); remove(n); }} aria-label="Delete"><Trash2 size={16} /></button>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
