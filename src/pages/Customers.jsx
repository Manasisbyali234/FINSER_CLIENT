import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg, inr } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

const empty = {
  name: '', phone: '', email: '', pan: '', aadhaarLast4: '', employmentType: 'SALARIED', employer: '', monthlyIncome: '',
  existingObligations: 0, leadSource: 'WALK_IN', consentGiven: false,
  address: { line1: '', city: '', state: 'Karnataka', pincode: '' },
};

export default function Customers() {
  const { can } = useAuth();
  const nav = useNavigate();
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [f, setF] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');
  const [showForm, setShowForm] = useState(false);

  const load = () => api.get('/customers', { params: { q } }).then((r) => setRows(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const setAddr = (k) => (e) => setF({ ...f, address: { ...f.address, [k]: e.target.value } });
  const setE = (k) => (e) => setEditing({ ...editing, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const setEAddr = (k) => (e) => setEditing({ ...editing, address: { ...editing.address, [k]: e.target.value } });

  const save = async (e) => {
    e.preventDefault(); setErr('');
    try {
      const { data } = await api.post('/customers', { ...f, monthlyIncome: Number(f.monthlyIncome), existingObligations: Number(f.existingObligations) });
      nav(`/customers/${data._id}`);
    } catch (x) { setErr(errMsg(x)); }
  };

  const update = async (e) => {
    e.preventDefault(); setErr('');
    try {
      await api.patch(`/customers/${editing._id}`, { ...editing, monthlyIncome: Number(editing.monthlyIncome), existingObligations: Number(editing.existingObligations) });
      setEditing(null); load();
    } catch (x) { setErr(errMsg(x)); }
  };

  const del = async (c) => {
    if (!confirm(`Delete customer "${c.name}"?`)) return;
    try { await api.delete(`/customers/${c._id}`); load(); } catch (x) { setErr(errMsg(x)); }
  };

  const canCreate = can('HEAD_OFFICE', 'BRANCH_MANAGER', 'SALES_EXECUTIVE', 'CREDIT_OFFICER');
  const canDelete = can('HEAD_OFFICE', 'BRANCH_MANAGER');

  const CustomerForm = ({ data, onSet, onSetAddr, onSubmit, onCancel, title, submitLabel }) => (
    <div className="card">
      <h3>{title}</h3>
      <form onSubmit={onSubmit}>
        <div className="form">
          <div><label>Full Name</label><input value={data.name} onChange={onSet('name')} required /></div>
          <div><label>Phone</label><input value={data.phone} onChange={onSet('phone')} required /></div>
          <div><label>Email</label><input value={data.email || ''} onChange={onSet('email')} /></div>
          <div><label>PAN</label><input value={data.pan || ''} onChange={onSet('pan')} maxLength={10} /></div>
          <div><label>Aadhaar (last 4)</label><input value={data.aadhaarLast4 || ''} onChange={onSet('aadhaarLast4')} maxLength={4} /></div>
          <div><label>Employment Type</label>
            <select value={data.employmentType} onChange={onSet('employmentType')}>
              {['SALARIED', 'SELF_EMPLOYED', 'BUSINESS', 'OTHER'].map((x) => <option key={x}>{x}</option>)}
            </select>
          </div>
          <div><label>Employer / Business</label><input value={data.employer || ''} onChange={onSet('employer')} /></div>
          <div><label>Monthly Income (₹)</label><input type="number" value={data.monthlyIncome} onChange={onSet('monthlyIncome')} required /></div>
          <div><label>Existing EMIs / month (₹)</label><input type="number" value={data.existingObligations} onChange={onSet('existingObligations')} /></div>
          <div><label>Lead Source</label>
            <select value={data.leadSource} onChange={onSet('leadSource')}>
              {['WALK_IN', 'DEALER', 'DSA', 'ONLINE', 'REFERRAL'].map((x) => <option key={x}>{x}</option>)}
            </select>
          </div>
          <div><label>Address</label><input value={data.address?.line1 || ''} onChange={onSetAddr('line1')} /></div>
          <div><label>City</label><input value={data.address?.city || ''} onChange={onSetAddr('city')} /></div>
          <div><label>Pincode</label><input value={data.address?.pincode || ''} onChange={onSetAddr('pincode')} /></div>
        </div>
        <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
          <button type="submit">{submitLabel}</button>
          {onCancel && <button type="button" className="secondary" onClick={onCancel}>Cancel</button>}
        </div>
      </form>
    </div>
  );

  return (
    <>
      <div className="page-header">
        <h2>Customers</h2>
        {canCreate && (
          <button onClick={() => { setShowForm((v) => !v); setEditing(null); }}>
            {showForm ? 'Cancel' : '+ New Customer'}
          </button>
        )}
      </div>

      {err && <div className="err">{err}</div>}

      <div className="filter-bar">
        <input
          style={{ maxWidth: 320 }}
          placeholder="Search name, phone, PAN, customer no."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load()}
        />
        <button onClick={load}>Search</button>
        <span className="muted" style={{ fontSize: 12, marginLeft: 'auto' }}>{rows.length} customer{rows.length !== 1 ? 's' : ''}</span>
      </div>

      {showForm && canCreate && (
        <CustomerForm data={f} onSet={set} onSetAddr={setAddr} onSubmit={save} title="New Customer" submitLabel="Create Customer" />
      )}

      {editing && canCreate && (
        <CustomerForm data={editing} onSet={setE} onSetAddr={setEAddr} onSubmit={update} onCancel={() => setEditing(null)} title={`Edit — ${editing.customerNo}`} submitLabel="Save Changes" />
      )}

      <div className="card" style={{ padding: 0 }}>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>No.</th>
                <th>Name</th>
                <th>Phone</th>
                <th>PAN</th>
                <th className="num">Monthly Income</th>
                <th>KYC Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c._id}>
                  <td className="muted">{c.customerNo}</td>
                  <td className="click" onClick={() => nav(`/customers/${c._id}`)}><strong>{c.name}</strong></td>
                  <td>{c.phone}</td>
                  <td>{c.pan || <span className="muted">—</span>}</td>
                  <td className="num">{inr(c.monthlyIncome)}</td>
                  <td>
                    <span className={`badge ${c.kycStatus === 'VERIFIED' ? 'ok' : c.kycStatus === 'REJECTED' ? 'bad' : 'warn'}`}>
                      {c.kycStatus}
                    </span>
                  </td>
                  <td>
                    <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
                      {canCreate && (
                        <button className="secondary" style={{ padding: '5px 10px', fontSize: 12 }}
                          onClick={() => { setEditing({ ...c }); setShowForm(false); }}>
                          Edit
                        </button>
                      )}
                      {canDelete && (
                        <button className="danger" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => del(c)}>
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr><td colSpan={7}>
                  <div className="empty"><div className="empty-icon">👤</div><p>No customers found</p></div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
