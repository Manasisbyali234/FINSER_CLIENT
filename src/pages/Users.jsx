import React, { useEffect, useState } from 'react';
import api, { errMsg } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

const ROLES = ['HEAD_OFFICE', 'BRANCH_MANAGER', 'SALES_EXECUTIVE', 'CREDIT_OFFICER', 'CREDIT_MANAGER', 'ACCOUNTS_EXECUTIVE', 'COLLECTION_MANAGER', 'FIELD_COLLECTOR', 'RECOVERY_MANAGER', 'AUDITOR'];

export default function Users() {
  const { user: me } = useAuth();
  const [rows, setRows] = useState([]);
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'SALES_EXECUTIVE', branch: 'HEAD_OFFICE' });
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');
  const [showForm, setShowForm] = useState(false);

  const load = () => api.get('/auth/users').then((r) => setRows(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setE = (k) => (e) => setEditing({ ...editing, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault(); setErr('');
    try { await api.post('/auth/users', f); setF({ ...f, name: '', email: '', password: '' }); setShowForm(false); load(); }
    catch (x) { setErr(errMsg(x)); }
  };

  const update = async (e) => {
    e.preventDefault(); setErr('');
    const payload = { name: editing.name, role: editing.role, branch: editing.branch };
    if (editing.newPassword) payload.password = editing.newPassword;
    try { await api.patch(`/auth/users/${editing._id}`, payload); setEditing(null); load(); }
    catch (x) { setErr(errMsg(x)); }
  };

  const toggle = async (u) => {
    try { await api.patch(`/auth/users/${u._id}`, { active: !u.active }); load(); }
    catch (x) { setErr(errMsg(x)); }
  };

  const del = async (u) => {
    if (!confirm(`Delete user "${u.name}"? This cannot be undone.`)) return;
    try { await api.delete(`/auth/users/${u._id}`); load(); }
    catch (x) { setErr(errMsg(x)); }
  };

  return (
    <>
      <div className="page-header">
        <h2>Users & Roles</h2>
        <button onClick={() => { setShowForm((v) => !v); setEditing(null); }}>{showForm ? 'Cancel' : '+ New User'}</button>
      </div>

      {err && <div className="err">{err}</div>}

      {showForm && (
        <div className="card">
          <h3>Create User</h3>
          <form onSubmit={save}>
            <div className="form">
              <div><label>Full Name</label><input value={f.name} onChange={set('name')} required /></div>
              <div><label>Email</label><input type="email" value={f.email} onChange={set('email')} required /></div>
              <div><label>Temporary Password (min 8)</label><input type="password" value={f.password} onChange={set('password')} minLength={8} required /></div>
              <div><label>Role</label>
                <select value={f.role} onChange={set('role')}>
                  {ROLES.map((r) => <option key={r}>{r.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div><label>Branch</label><input value={f.branch} onChange={set('branch')} /></div>
            </div>
            <div style={{ marginTop: 16 }}><button type="submit">Create User</button></div>
          </form>
        </div>
      )}

      {editing && (
        <div className="card">
          <h3>Edit User — {editing.email}</h3>
          <form onSubmit={update}>
            <div className="form">
              <div><label>Full Name</label><input value={editing.name} onChange={setE('name')} required /></div>
              <div><label>Role</label>
                <select value={editing.role} onChange={setE('role')}>
                  {ROLES.map((r) => <option key={r}>{r.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div><label>Branch</label><input value={editing.branch || ''} onChange={setE('branch')} /></div>
              <div><label>New Password (leave blank to keep)</label><input type="password" value={editing.newPassword || ''} onChange={setE('newPassword')} minLength={8} /></div>
            </div>
            <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
              <button type="submit">Save Changes</button>
              <button type="button" className="secondary" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="card" style={{ padding: 0 }}>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Branch</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u._id}>
                  <td><strong>{u.name}</strong></td>
                  <td className="muted">{u.email}</td>
                  <td><span className="badge">{u.role?.replace(/_/g, ' ')}</span></td>
                  <td>{u.branch}</td>
                  <td>
                    <span className={`badge ${u.active ? 'ok' : 'bad'}`}>{u.active ? 'Active' : 'Inactive'}</span>
                  </td>
                  <td>
                    <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
                      <button
                        className={u.active ? 'secondary' : 'ok'}
                        style={{ padding: '5px 10px', fontSize: 12 }}
                        onClick={() => toggle(u)}
                      >
                        {u.active ? 'Deactivate' : 'Activate'}
                      </button>
                      <button className="secondary" style={{ padding: '5px 10px', fontSize: 12 }}
                        onClick={() => { setEditing({ ...u, newPassword: '' }); setShowForm(false); }}>
                        Edit
                      </button>
                      {me?._id !== u._id && (
                        <button className="danger" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => del(u)}>
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr><td colSpan={6}>
                  <div className="empty"><div className="empty-icon">👥</div><p>No users found</p></div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
