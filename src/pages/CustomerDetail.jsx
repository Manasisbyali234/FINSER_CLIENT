import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg, inr, fmtDate } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

const DOC_TYPES = ['PAN', 'AADHAAR', 'ADDRESS_PROOF', 'PHOTO', 'BANK_STATEMENT', 'INCOME_PROOF'];

export default function CustomerDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { can } = useAuth();
  const [d, setD] = useState(null);
  const [doc, setDoc] = useState({ type: 'PAN', fileName: '', url: '' });
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [ef, setEf] = useState(null);

  const load = () => api.get(`/customers/${id}`).then((r) => setD(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, [id]);

  const act = (fn) => async () => { setErr(''); try { await fn(); await load(); } catch (e) { setErr(errMsg(e)); } };

  const startEdit = (c) => {
    setEf({
      name: c.name, phone: c.phone, email: c.email || '', pan: c.pan || '',
      aadhaarLast4: c.aadhaarLast4 || '', employmentType: c.employmentType,
      employer: c.employer || '', monthlyIncome: c.monthlyIncome,
      existingObligations: c.existingObligations || 0, leadSource: c.leadSource || 'WALK_IN',
      address: { line1: c.address?.line1 || '', city: c.address?.city || '', state: c.address?.state || 'Karnataka', pincode: c.address?.pincode || '' },
    });
    setEditMode(true);
  };

  const saveEdit = async (e) => {
    e.preventDefault(); setErr('');
    try {
      await api.patch(`/customers/${id}`, { ...ef, monthlyIncome: Number(ef.monthlyIncome), existingObligations: Number(ef.existingObligations) });
      setEditMode(false); load();
    } catch (x) { setErr(errMsg(x)); }
  };

  const delCustomer = async () => {
    if (!confirm('Delete this customer? This cannot be undone.')) return;
    try { await api.delete(`/customers/${id}`); nav('/customers'); } catch (x) { setErr(errMsg(x)); }
  };

  const setE = (k) => (e) => setEf({ ...ef, [k]: e.target.value });
  const setEAddr = (k) => (e) => setEf({ ...ef, address: { ...ef.address, [k]: e.target.value } });

  if (!d) return err ? <div className="err">{err}</div> : <div className="loading"><div className="spinner" />Loading…</div>;
  const c = d.customer;
  const canEdit = can('SALES_EXECUTIVE', 'BRANCH_MANAGER', 'HEAD_OFFICE', 'CREDIT_OFFICER');
  const canDelete = can('HEAD_OFFICE', 'BRANCH_MANAGER');

  return (
    <>
      <div className="page-header">
        <div>
          <h2>{c.name}</h2>
          <span className="muted" style={{ fontSize: 13 }}>{c.customerNo}</span>
        </div>
        <div className="row">
          <span className={`badge ${c.kycStatus === 'VERIFIED' ? 'ok' : c.kycStatus === 'REJECTED' ? 'bad' : 'warn'}`}>
            KYC: {c.kycStatus}
          </span>
          {canEdit && (
            <button className="secondary" onClick={() => editMode ? setEditMode(false) : startEdit(c)}>
              {editMode ? 'Cancel Edit' : 'Edit Profile'}
            </button>
          )}
          {canDelete && (
            <button className="danger" onClick={delCustomer}>Delete</button>
          )}
          {can('SALES_EXECUTIVE', 'BRANCH_MANAGER', 'HEAD_OFFICE', 'CREDIT_OFFICER') && (
            <Link className="btn" to={`/applications/new?customer=${c._id}`}>+ New Application</Link>
          )}
        </div>
      </div>

      {err && <div className="err">{err}</div>}

      {editMode && ef ? (
        <div className="card">
          <h3>Edit Profile</h3>
          <form onSubmit={saveEdit}>
            <div className="form">
              <div><label>Full Name</label><input value={ef.name} onChange={setE('name')} required /></div>
              <div><label>Phone</label><input value={ef.phone} onChange={setE('phone')} required /></div>
              <div><label>Email</label><input value={ef.email} onChange={setE('email')} /></div>
              <div><label>PAN</label><input value={ef.pan} onChange={setE('pan')} maxLength={10} /></div>
              <div><label>Aadhaar (last 4)</label><input value={ef.aadhaarLast4} onChange={setE('aadhaarLast4')} maxLength={4} /></div>
              <div><label>Employment Type</label>
                <select value={ef.employmentType} onChange={setE('employmentType')}>
                  {['SALARIED', 'SELF_EMPLOYED', 'BUSINESS', 'OTHER'].map((x) => <option key={x}>{x}</option>)}
                </select>
              </div>
              <div><label>Employer / Business</label><input value={ef.employer} onChange={setE('employer')} /></div>
              <div><label>Monthly Income (₹)</label><input type="number" value={ef.monthlyIncome} onChange={setE('monthlyIncome')} required /></div>
              <div><label>Existing EMIs / month (₹)</label><input type="number" value={ef.existingObligations} onChange={setE('existingObligations')} /></div>
              <div><label>Lead Source</label>
                <select value={ef.leadSource} onChange={setE('leadSource')}>
                  {['WALK_IN', 'DEALER', 'DSA', 'ONLINE', 'REFERRAL'].map((x) => <option key={x}>{x}</option>)}
                </select>
              </div>
              <div><label>Address</label><input value={ef.address.line1} onChange={setEAddr('line1')} /></div>
              <div><label>City</label><input value={ef.address.city} onChange={setEAddr('city')} /></div>
              <div><label>Pincode</label><input value={ef.address.pincode} onChange={setEAddr('pincode')} /></div>
            </div>
            <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
              <button type="submit">Save Changes</button>
              <button type="button" className="secondary" onClick={() => setEditMode(false)}>Cancel</button>
            </div>
          </form>
        </div>
      ) : (
        <div className="grid g2">
          <div className="card">
            <h3>Profile</h3>
            <dl className="kv">
              <dt>Phone</dt><dd>{c.phone}</dd>
              <dt>Email</dt><dd>{c.email || <span className="muted">—</span>}</dd>
              <dt>PAN</dt><dd>{c.pan || <span className="muted">—</span>}</dd>
              <dt>Aadhaar</dt><dd>{c.aadhaarLast4 ? `XXXX-XXXX-${c.aadhaarLast4}` : <span className="muted">—</span>}</dd>
              <dt>Employment</dt><dd>{c.employmentType}{c.employer && ` · ${c.employer}`}</dd>
              <dt>Monthly Income</dt><dd>{inr(c.monthlyIncome)}</dd>
              <dt>Existing EMIs</dt><dd>{inr(c.existingObligations)}</dd>
              <dt>Address</dt><dd>{[c.address?.line1, c.address?.city, c.address?.pincode].filter(Boolean).join(', ') || <span className="muted">—</span>}</dd>
              <dt>Consent</dt><dd>{c.consentGiven ? `Given ${fmtDate(c.consentAt)}` : <span className="muted">Not given</span>}</dd>
            </dl>
          </div>

          <div className="card">
            <h3>Loans & Applications</h3>
            <table>
              <thead><tr><th>Reference</th><th>Status</th><th className="num">Amount</th></tr></thead>
              <tbody>
                {d.applications.map((a) => (
                  <tr key={a._id}>
                    <td><Link to={`/applications/${a._id}`}>{a.appNo}</Link></td>
                    <td><span className="badge warn">{a.status?.replace(/_/g, ' ')}</span></td>
                    <td className="num">{inr(a.loan?.amount)}</td>
                  </tr>
                ))}
                {d.loans.map((l) => (
                  <tr key={l._id}>
                    <td><Link to={`/loans/${l._id}`}>{l.loanNo}</Link></td>
                    <td><span className="badge ok">{l.status}</span></td>
                    <td className="num">{inr(l.outstandingPrincipal)}</td>
                  </tr>
                ))}
                {!d.applications.length && !d.loans.length && (
                  <tr><td colSpan={3} className="muted">No records yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <h3>KYC Documents</h3>
        <div className="scroll">
          <table>
            <thead><tr><th>Type</th><th>File</th><th>Status</th><th>Remarks</th><th></th></tr></thead>
            <tbody>
              {c.documents.map((x) => (
                <tr key={x._id}>
                  <td><span className="badge">{x.type}</span></td>
                  <td className="muted">{x.fileName || x.url || '—'}</td>
                  <td><span className={`badge ${x.status === 'VERIFIED' ? 'ok' : x.status === 'REJECTED' ? 'bad' : 'warn'}`}>{x.status}</span></td>
                  <td className="muted">{x.remarks}</td>
                  <td>
                    {can('CREDIT_OFFICER', 'CREDIT_MANAGER', 'BRANCH_MANAGER', 'HEAD_OFFICE') && (
                      <div className="row">
                        <button className="ok" style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={act(() => api.patch(`/customers/${id}/documents/${x._id}`, { status: 'VERIFIED' }))}>
                          Verify
                        </button>
                        <button className="danger" style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={act(() => { const r = prompt('Rejection remarks'); return api.patch(`/customers/${id}/documents/${x._id}`, { status: 'REJECTED', remarks: r }); })}>
                          Reject
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {!c.documents.length && (
                <tr><td colSpan={5} className="muted" style={{ textAlign: 'center', padding: 20 }}>No documents added</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
          <div className="section-title">Add Document Record</div>
          <div className="form">
            <div><label>Type</label>
              <select value={doc.type} onChange={(e) => setDoc({ ...doc, type: e.target.value })}>
                {DOC_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div><label>File Name</label><input value={doc.fileName} onChange={(e) => setDoc({ ...doc, fileName: e.target.value })} /></div>
            <div><label>Storage URL</label><input value={doc.url} onChange={(e) => setDoc({ ...doc, url: e.target.value })} /></div>
            <div style={{ alignSelf: 'end' }}>
              <button onClick={act(() => api.post(`/customers/${id}/documents`, doc))}>Add Record</button>
            </div>
          </div>
          <p className="muted" style={{ marginTop: 8, fontSize: 12 }}>Phase 1 stores a document record and storage link. Connect private object storage (S3/GCS) for real uploads.</p>
        </div>
      </div>

      <div className="card">
        <h3>Follow-ups</h3>
        {c.followUps?.length > 0 ? (
          <div style={{ marginBottom: 12 }}>
            {c.followUps.map((fu) => (
              <div key={fu._id} style={{ padding: '8px 0', borderBottom: '1px solid var(--line)', fontSize: 13 }}>
                <span className="muted" style={{ fontSize: 12 }}>{fmtDate(fu.at)}</span>
                <span style={{ marginLeft: 12 }}>{fu.note}</span>
              </div>
            ))}
          </div>
        ) : <p className="muted" style={{ marginBottom: 12, fontSize: 13 }}>No follow-ups recorded</p>}
        <div className="row">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add follow-up note…" style={{ maxWidth: 400 }} />
          <button onClick={act(async () => { await api.post(`/customers/${id}/followups`, { note }); setNote(''); })}>Add Note</button>
        </div>
      </div>
    </>
  );
}
