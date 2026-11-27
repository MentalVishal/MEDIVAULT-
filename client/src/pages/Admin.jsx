import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  FileText,
  Pill,
  CalendarClock,
  BellRing,
  Trash2,
  UserX,
  UserCheck,
  MessageSquare,
  Mail,
  Check,
  Search,
} from "lucide-react";
import api, { errMsg } from "../api";
import { useToast } from "../context/ToastContext";
import {
  Avatar,
  ConfirmDelete,
  Empty,
  Loading,
  PageHeader,
} from "../components/ui";
import { fmtDate, fmtDateTime, fmtSize } from "../utils";

function useLoad(url) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const reload = useCallback(
    () =>
      api
        .get(url)
        .then((r) => {
          setData(r.data);
          setError("");
        })
        .catch((e) => setError(errMsg(e))),
    [url],
  );
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, error, reload };
}

const Gate = ({ data, error, children }) => {
  if (error && !data) return <div className="alert">{error}</div>;
  if (!data) return <Loading />;
  return children;
};

const SearchBox = ({ value, onChange, placeholder }) => (
  <div className="search">
    <Search size={16} />
    <input
      className="input"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  </div>
);

/* ---------- Overview ---------- */
export function AdminOverview() {
  const stats = useLoad("/admin/stats");
  const users = useLoad("/admin/users");
  const msgs = useLoad("/admin/feedback");

  return (
    <>
      <PageHeader
        title="Overview"
        sub="A quick look at how MediVault is being used."
      />
      <Gate {...stats}>
        {stats.data &&
          (() => {
            const s = stats.data;
            const tiles = [
              {
                label: "Registered users",
                value: s.users,
                icon: Users,
                to: "/app/admin/users",
              },
              { label: "Family members", value: s.members, icon: Users },
              {
                label: "Records uploaded",
                value: s.records,
                icon: FileText,
                to: "/app/admin/uploads",
              },
              { label: "Medicines tracked", value: s.medicines, icon: Pill },
              {
                label: "Appointments",
                value: s.appointments,
                icon: CalendarClock,
              },
              {
                label: "Reminders sent",
                value: s.remindersSent,
                icon: BellRing,
              },
            ];
            const max = Math.max(1, ...s.signups.map((x) => x.count));
            const unread = (msgs.data || []).filter((m) => !m.read).length;
            const recent = (users.data || []).slice(0, 5);
            return (
              <>
                <div className="tiles six">
                  {tiles.map(({ label, value, icon: Icon, to }) => {
                    const body = (
                      <>
                        <span className="tile-icon">
                          <Icon size={20} />
                        </span>
                        <div>
                          <strong>{value}</strong>
                          <span>{label}</span>
                        </div>
                      </>
                    );
                    return to ? (
                      <Link key={label} to={to} className="tile">
                        {body}
                      </Link>
                    ) : (
                      <div key={label} className="tile">
                        {body}
                      </div>
                    );
                  })}
                </div>

                <div className="dash-grid">
                  <section className="card">
                    <div className="card-head">
                      <h2>New sign-ups, last 7 days</h2>
                    </div>
                    <div className="bars">
                      {s.signups.map((x) => (
                        <div key={x.date} className="bar-col">
                          <span className="bar-val">{x.count}</span>
                          <i style={{ height: `${(x.count / max) * 100}%` }} />
                          <small>
                            {new Date(x.date + "T00:00:00").toLocaleDateString(
                              "en-IN",
                              { weekday: "short" },
                            )}
                          </small>
                        </div>
                      ))}
                    </div>
                  </section>

                  <div className="stack">
                    <Link to="/app/admin/messages" className="card inbox-card">
                      <span className="tile-icon">
                        <MessageSquare size={20} />
                      </span>
                      <div>
                        <strong>
                          {unread} unread{" "}
                          {unread === 1 ? "message" : "messages"}
                        </strong>
                        <span className="muted block-line">
                          From the website contact form
                        </span>
                      </div>
                    </Link>
                    <section className="card">
                      <div className="card-head">
                        <h3>Latest users</h3>
                        <Link to="/app/admin/users" className="link">
                          View all
                        </Link>
                      </div>
                      {recent.length === 0 ? (
                        <p className="muted">No users yet.</p>
                      ) : (
                        recent.map((u) => (
                          <div className="appt-row" key={u._id}>
                            <Avatar name={u.name} size={34} />
                            <div>
                              <strong>{u.name}</strong>
                              <span className="muted block-line">
                                Joined {fmtDate(u.createdAt)}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </section>
                  </div>
                </div>
              </>
            );
          })()}
      </Gate>
    </>
  );
}

/* ---------- Users ---------- */
export function AdminUsers() {
  const toast = useToast();
  const { data, error, reload } = useLoad("/admin/users");
  const [q, setQ] = useState("");

  const toggle = async (u) => {
    try {
      await api.patch(`/admin/users/${u._id}/toggle`);
      toast(u.isActive ? "Account deactivated" : "Account activated");
      reload();
    } catch (e) {
      toast(errMsg(e), "error");
    }
  };
  const remove = async (u) => {
    if (!ConfirmDelete(`${u.name} and all of their family data`)) return;
    try {
      await api.delete(`/admin/users/${u._id}`);
      toast("User removed");
      reload();
    } catch (e) {
      toast(errMsg(e), "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Users"
        sub="Manage registered accounts. Deactivated users cannot log in."
        action={
          <SearchBox
            value={q}
            onChange={setQ}
            placeholder="Search name or email"
          />
        }
      />
      <Gate data={data} error={error}>
        {data &&
          (() => {
            const list = data.filter((u) =>
              `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase()),
            );
            return (
              <section className="card">
                {list.length === 0 ? (
                  <Empty
                    icon={Users}
                    title="No users found"
                    text={
                      q
                        ? "Try a different search."
                        : "Users appear here after they register."
                    }
                  />
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>User</th>
                          <th>Family members</th>
                          <th>Joined</th>
                          <th>Status</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {list.map((u) => (
                          <tr key={u._id}>
                            <td>
                              <div className="cell-user">
                                <Avatar name={u.name} size={34} />
                                <div>
                                  <strong>{u.name}</strong>
                                  <span className="muted block-line">
                                    {u.email}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td>{u.members}</td>
                            <td>{fmtDate(u.createdAt)}</td>
                            <td>
                              <span
                                className={`badge ${u.isActive ? "taken" : "missed"}`}
                              >
                                {u.isActive ? "Active" : "Deactivated"}
                              </span>
                            </td>
                            <td className="row-actions">
                              <button
                                className="btn ghost sm"
                                onClick={() => toggle(u)}
                              >
                                {u.isActive ? (
                                  <>
                                    <UserX size={15} /> Deactivate
                                  </>
                                ) : (
                                  <>
                                    <UserCheck size={15} /> Activate
                                  </>
                                )}
                              </button>
                              <button
                                className="icon-btn danger"
                                onClick={() => remove(u)}
                                aria-label="Delete user"
                              >
                                <Trash2 size={16} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })()}
      </Gate>
    </>
  );
}

/* ---------- Uploads ---------- */
export function AdminUploads() {
  const { data, error } = useLoad("/admin/records");
  const [q, setQ] = useState("");

  return (
    <>
      <PageHeader
        title="Uploads"
        sub="File names and sizes only. Medical files stay private to their owners."
        action={
          <SearchBox
            value={q}
            onChange={setQ}
            placeholder="Search file or owner"
          />
        }
      />
      <Gate data={data} error={error}>
        {data &&
          (() => {
            const list = data.filter((r) =>
              `${r.fileName} ${r.user?.name} ${r.member?.name}`
                .toLowerCase()
                .includes(q.toLowerCase()),
            );
            return (
              <section className="card">
                {list.length === 0 ? (
                  <Empty
                    icon={FileText}
                    title="No uploads found"
                    text="Uploaded records appear here."
                  />
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>File</th>
                          <th>Type</th>
                          <th>Owner</th>
                          <th>Patient</th>
                          <th>Size</th>
                          <th>Uploaded</th>
                        </tr>
                      </thead>
                      <tbody>
                        {list.map((r) => (
                          <tr key={r._id}>
                            <td>
                              <strong>{r.fileName}</strong>
                            </td>
                            <td>
                              <span className="badge cat">{r.category}</span>
                            </td>
                            <td>{r.user?.name}</td>
                            <td>{r.member?.name}</td>
                            <td>{fmtSize(r.fileSize)}</td>
                            <td>{fmtDate(r.uploadDate)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })()}
      </Gate>
    </>
  );
}

/* ---------- Messages ---------- */
export function AdminMessages() {
  const toast = useToast();
  const { data, error, reload } = useLoad("/admin/feedback");
  const [tab, setTab] = useState("all");

  const markRead = async (m) => {
    try {
      await api.patch(`/admin/feedback/${m._id}/read`);
      reload();
    } catch (e) {
      toast(errMsg(e), "error");
    }
  };
  const remove = async (m) => {
    if (!ConfirmDelete(`the message from ${m.name}`)) return;
    try {
      await api.delete(`/admin/feedback/${m._id}`);
      toast("Message deleted");
      reload();
    } catch (e) {
      toast(errMsg(e), "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Messages"
        sub="Feedback and questions sent from the website contact form."
      />
      <Gate data={data} error={error}>
        {data &&
          (() => {
            const unread = data.filter((m) => !m.read);
            const list = tab === "unread" ? unread : data;
            return (
              <>
                <div className="chips">
                  <button
                    className={`chip ${tab === "all" ? "on" : ""}`}
                    onClick={() => setTab("all")}
                  >
                    All ({data.length})
                  </button>
                  <button
                    className={`chip ${tab === "unread" ? "on" : ""}`}
                    onClick={() => setTab("unread")}
                  >
                    Unread ({unread.length})
                  </button>
                </div>
                {list.length === 0 ? (
                  <div className="card">
                    <Empty
                      icon={MessageSquare}
                      title={
                        tab === "unread"
                          ? "No unread messages"
                          : "No messages yet"
                      }
                      text="New messages from the contact form show up here."
                    />
                  </div>
                ) : (
                  <div className="stack">
                    {list.map((m) => (
                      <article
                        key={m._id}
                        className={`card msg ${m.read ? "" : "unread"}`}
                      >
                        <div className="msg-head">
                          <Avatar name={m.name} size={40} />
                          <div className="grow">
                            <strong>{m.name}</strong>
                            <span className="muted block-line">
                              {m.email} · {fmtDateTime(m.createdAt)}
                            </span>
                          </div>
                          {!m.read && (
                            <span className="badge upcoming">New</span>
                          )}
                        </div>
                        <p className="msg-body">{m.message}</p>
                        <div className="member-actions">
                          <a
                            className="btn primary sm"
                            href={`mailto:${m.email}?subject=${encodeURIComponent("Re: your message to MediVault")}`}
                          >
                            <Mail size={15} /> Reply by email
                          </a>
                          {!m.read && (
                            <button
                              className="btn ghost sm"
                              onClick={() => markRead(m)}
                            >
                              <Check size={15} /> Mark as read
                            </button>
                          )}
                          <span className="spacer" />
                          <button
                            className="icon-btn danger"
                            onClick={() => remove(m)}
                            aria-label="Delete message"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            );
          })()}
      </Gate>
    </>
  );
}
