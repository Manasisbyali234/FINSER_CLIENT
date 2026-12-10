import React, { useEffect, useState } from 'react';
import api, { errMsg, inr } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

const empty = { name: '', contactPerson: '', phone: '', city: '', commissionPercent: 0, bank: { holder: '', accountNo: '', ifsc: '', bankName: '' } };

export default function Dealers() {
  const { can } = useAuth();
  const [rows, setRows] = useState([]);
  const [f, setF] = useState(empty);
  const [editing, setEditing] = useState(null); // dealer being edited
  const [perf, setPerf] = useState(null);
  const [err, setErr] = useState('');
  const [showForm, setShowForm] = useState(false);

  const load = () => api.get('/dealers').then((r) => setRows(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault(); setErr('');
    try { await api.post('/dealers', f); setF(empty); setShowForm(false); load(); } catch (x) { setErr(errMsg(x)); }
  };

  const update = async (e) => {
    e.preventDefault(); setErr('');
    try { await api.patch(`/dealers/${editing._id}`, editing); setEditing(null); load(); } catch (x) { setErr(errMsg(x)); }
  };

  const del = async (d) => {
    if (!confirm(`Delete dealer "${d.name}"?`)) return;
    try { await api.delete(`/dealers/${d._id}`); load(); } catch (x) { setErr(errMsg(x)); }
  };

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setBank = (k) => (e) => setF({ ...f, bank: { ...f.bank, [k]: e.target.value } });
  const setE = (k) => (e) => setEditing({ ...editing, [k]: e.target.value });
  const setEBank = (k) => (e) => setEditing({ ...editing, bank: { ...editing.bank, [k]: e.target.value } });
  const canManage = can('HEAD_OFFICE', 'BRANCH_MANAGER');
  const canDelete = can('HEAD_OFFICE');

  return (
    <>
      <div className="page-header">
        <h2>Dealers & Showrooms</h2>
        {canManage && <button onClick={() => setShowForm((v) => !v)}>{showForm ? 'Cancel' : '+ Onboard Dealer'}</button>}
      </div>

      {err && <div className="err">{err}</div>}

      {showForm && canManage && (
        <div className="card">
          <h3>Onboard New Dealer</h3>
          <form onSubmit={save}>
            <div className="form">
              <div><label>Dealer Name</label><input value={f.name} onChange={set('name')} required /></div>
              <div><label>Contact Person</label><input value={f.contactPerson} onChange={set('contactPerson')} /></div>
              <div><label>Phone</label><input value={f.phone} onChange={set('phone')} /></div>
              <div><label>City</label><input value={f.city} onChange={set('city')} /></div>
              <div><label>Commission %</label><input type="number" step="0.01" value={f.commissionPercent} onChange={set('commissionPercent')} /></div>
              <div><label>Account Holder</label><input value={f.bank.holder} onChange={setBank('holder')} /></div>
              <div><label>Account No.</label><input value={f.bank.accountNo} onChange={setBank('accountNo')} /></div>
              <div><label>IFSC</label><input value={f.bank.ifsc} onChange={setBank('ifsc')} /></div>
              <div><label>Bank Name</label><input value={f.bank.bankName} onChange={setBank('bankName')} /></div>
            </div>
            <div style={{ marginTop: 16 }}><button type="submit">Add Dealer</button></div>
          </form>
        </div>
      )}

      {editing && canManage && (
        <div className="card">
          <h3>Edit Dealer — {editing.code}</h3>
          <form onSubmit={update}>
            <div className="form">
              <div><label>Dealer Name</label><input value={editing.name} onChange={setE('name')} required /></div>
              <div><label>Contact Person</label><input value={editing.contactPerson || ''} onChange={setE('contactPerson')} /></div>
              <div><label>Phone</label><input value={editing.phone || ''} onChange={setE('phone')} /></div>
              <div><label>City</label><input value={editing.city || ''} onChange={setE('city')} /></div>
              <div><label>Commission %</label><input type="number" step="0.01" value={editing.commissionPercent || 0} onChange={setE('commissionPercent')} /></div>
              <div><label>Account Holder</label><input value={editing.bank?.holder || ''} onChange={setEBank('holder')} /></div>
              <div><label>Account No.</label><input value={editing.bank?.accountNo || ''} onChange={setEBank('accountNo')} /></div>
              <div><label>IFSC</label><input value={editing.bank?.ifsc || ''} onChange={setEBank('ifsc')} /></div>
              <div><label>Bank Name</label><input value={editing.bank?.bankName || ''} onChange={setEBank('bankName')} /></div>
            </div>
            <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
              <button type="submit">Save Changes</button>
              <button type="button" className="secondary" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {perf && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0 }}>{perf.dealer} — Performance</h3>
            <button className="secondary" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setPerf(null)}>✕ Close</button>
          </div>
          <div className="grid g4">
            <div className="card stat" style={{ margin: 0 }}><div className="l">Applications</div><div className="v">{perf.applications}</div></div>
            <div className="card stat" style={{ margin: 0 }}><div className="l">Disbursed Loans</div><div className="v">{perf.disbursedLoans}</div></div>
            <div className="card stat" style={{ margin: 0 }}><div className="l">Disbursed Amount</div><div className="v">{inr(perf.disbursedAmount)}</div></div>
            <div className="card stat" style={{ margin: 0 }}><div className="l">Commission Payable</div><div className="v">{inr(perf.commissionPayable)}</div></div>
          </div>
        </div>
      )}

      <div className="card" style={{ padding: 0 }}>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>City</th>
                <th>Phone</th>
                <th className="num">Commission %</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d._id}>
                  <td className="muted">{d.code}</td>
                  <td><strong>{d.name}</strong></td>
                  <td>{d.city}</td>
                  <td>{d.phone}</td>
                  <td className="num">{d.commissionPercent}%</td>
                  <td>
                    <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
                      <button className="secondary" style={{ padding: '5px 10px', fontSize: 12 }}
                        onClick={() => api.get(`/dealers/${d._id}/performance`).then((r) => setPerf(r.data))}>
                        Performance
                      </button>
                      {canManage && (
                        <button className="secondary" style={{ padding: '5px 10px', fontSize: 12 }}
                          onClick={() => { setEditing({ ...d }); setShowForm(false); }}>
                          Edit
                        </button>
                      )}
                      {canDelete && (
                        <button className="danger" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => del(d)}>
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr><td colSpan={6}>
                  <div className="empty"><div className="empty-icon">🏪</div><p>No dealers onboarded yet</p></div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
