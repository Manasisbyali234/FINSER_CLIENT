import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg, inr, fmtDate } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { statusBadge } from './Applications.jsx';

const NEXT = {
  APPLIED: 'KYC_VERIFIED', KYC_VERIFIED: 'CREDIT_REVIEW', CREDIT_REVIEW: 'FIELD_VERIFICATION',
  FIELD_VERIFICATION: 'PENDING_APPROVAL', PENDING_APPROVAL: 'APPROVED',
};
const FV = ['PENDING', 'POSITIVE', 'NEGATIVE'];

export default function ApplicationDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { can } = useAuth();
  const [a, setA] = useState(null);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [remarks, setRemarks] = useState('');
  const [deviation, setDeviation] = useState(false);
  const [fv, setFv] = useState(null);
  const [dis, setDis] = useState({ invoiceNo: '', invoiceAmount: '', utr: '', beneficiaryVerified: false });
  const [editApp, setEditApp] = useState(null);

  const load = () => api.get(`/applications/${id}`).then((r) => { setA(r.data); setFv(r.data.fieldVerification); }).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, [id]);

  const run = (fn, msg) => async () => {
    setErr(''); setOk('');
    try { await fn(); if (msg) setOk(msg); setRemarks(''); await load(); } catch (e) { setErr(errMsg(e)); }
  };

  const saveAppEdit = async (ev) => {
    ev.preventDefault(); setErr('');
    try {
      await api.patch(`/applications/${id}`, { vehicle: editApp.vehicle, loan: { ...editApp.loan, amount: Number(editApp.loan.amount), rate: Number(editApp.loan.rate), tenure: Number(editApp.loan.tenure) } });
      setEditApp(null); setOk('Application updated'); load();
    } catch (x) { setErr(errMsg(x)); }
  };

  if (!a) return err ? <div className="err">{err}</div> : <div className="loading"><div className="spinner" />Loading…</div>;
  const next = NEXT[a.status];
  const e = a.eligibility || {};

  return (
    <>
      <div className="page-header">
        <div><h2>{a.appNo}</h2></div>
        <div className="row">
          {statusBadge(a.status)}
          {a.status === 'APPLIED' && can('SALES_EXECUTIVE', 'BRANCH_MANAGER', 'HEAD_OFFICE', 'CREDIT_OFFICER') && (
            <button className="secondary" onClick={() => editApp ? setEditApp(null) : setEditApp({ vehicle: { ...a.vehicle }, loan: { ...a.loan } })}>
              {editApp ? 'Cancel Edit' : 'Edit'}
            </button>
          )}
        </div>
      </div>
      {err && <div className="err">{err}</div>}
      {ok && <div className="okmsg">{ok}</div>}

      {editApp && (
        <div className="card">
          <h3>Edit Application</h3>
          <form onSubmit={saveAppEdit}>
            <div className="form">
              <div><label>Make</label><input value={editApp.vehicle.make || ''} onChange={(x) => setEditApp({ ...editApp, vehicle: { ...editApp.vehicle, make: x.target.value } })} /></div>
              <div><label>Model</label><input value={editApp.vehicle.model || ''} onChange={(x) => setEditApp({ ...editApp, vehicle: { ...editApp.vehicle, model: x.target.value } })} /></div>
              <div><label>Variant</label><input value={editApp.vehicle.variant || ''} onChange={(x) => setEditApp({ ...editApp, vehicle: { ...editApp.vehicle, variant: x.target.value } })} /></div>
              <div><label>On-road Price (₹)</label><input type="number" value={editApp.vehicle.onRoad || ''} onChange={(x) => setEditApp({ ...editApp, vehicle: { ...editApp.vehicle, onRoad: x.target.value } })} /></div>
              <div><label>Loan Amount (₹)</label><input type="number" value={editApp.loan.amount} onChange={(x) => setEditApp({ ...editApp, loan: { ...editApp.loan, amount: x.target.value } })} required /></div>
              <div><label>Rate (%)</label><input type="number" step="0.01" value={editApp.loan.rate} onChange={(x) => setEditApp({ ...editApp, loan: { ...editApp.loan, rate: x.target.value } })} required /></div>
              <div><label>Tenure (months)</label><input type="number" value={editApp.loan.tenure} onChange={(x) => setEditApp({ ...editApp, loan: { ...editApp.loan, tenure: x.target.value } })} required /></div>
            </div>
            <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
              <button type="submit">Save Changes</button>
              <button type="button" className="secondary" onClick={() => setEditApp(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid g2">
        <div className="card">
          <h3>Applicant & loan</h3>
          <dl className="kv">
            <dt>Customer</dt><dd><Link to={`/customers/${a.customer?._id}`}>{a.customer?.name}</Link> · KYC {a.customer?.kycStatus}</dd>
            <dt>Dealer</dt><dd>{a.dealer?.name || '-'}</dd>
            <dt>Vehicle</dt><dd>{[a.vehicle?.make, a.vehicle?.model, a.vehicle?.variant].filter(Boolean).join(' ')} ({a.vehicle?.condition})</dd>
            <dt>On-road price</dt><dd>{inr(a.vehicle?.onRoad)}</dd>
            <dt>Loan amount</dt><dd>{inr(a.loan.amount)}</dd><dt>Tenure / rate</dt><dd>{a.loan.tenure} months @ {a.loan.rate}% ({a.loan.method})</dd>
          </dl>
        </div>
        <div className="card">
          <h3>Eligibility</h3>
          <dl className="kv">
            <dt>Recommendation</dt><dd><span className={`badge ${e.recommendation === 'ELIGIBLE' ? 'ok' : 'warn'}`}>{e.recommendation}</span></dd>
            <dt>EMI</dt><dd>{inr(e.emi)}</dd><dt>FOIR</dt><dd>{e.foir ?? '-'}</dd><dt>LTV</dt><dd>{e.ltv ?? '-'}</dd>
          </dl>
          {e.reasons?.map((r) => <div key={r} className="muted">• {r}</div>)}
          {a.rejectionReason && <div className="err" style={{ marginTop: 8 }}>Rejected: {a.rejectionReason}</div>}
        </div>
      </div>

      {fv && (
        <div className="card">
          <h3>Field verification</h3>
          <div className="form">
            {['residence', 'workplace', 'references'].map((k) => (
              <div key={k}><label>{k}</label>
                <select value={fv[k]} onChange={(x) => setFv({ ...fv, [k]: x.target.value })} disabled={!can('CREDIT_OFFICER', 'CREDIT_MANAGER', 'BRANCH_MANAGER', 'HEAD_OFFICE')}>{FV.map((o) => <option key={o}>{o}</option>)}</select></div>
            ))}
            <div style={{ gridColumn: '1/-1' }}><label>Remarks / evidence</label><input value={fv.remarks || ''} onChange={(x) => setFv({ ...fv, remarks: x.target.value })} /></div>
          </div>
          {can('CREDIT_OFFICER', 'CREDIT_MANAGER', 'BRANCH_MANAGER', 'HEAD_OFFICE') && <div style={{ marginTop: 10 }}><button className="secondary" onClick={run(() => api.patch(`/applications/${id}/field-verification`, fv), 'Field verification saved')}>Save report</button></div>}
        </div>
      )}

      {next && can('CREDIT_OFFICER', 'CREDIT_MANAGER', 'BRANCH_MANAGER', 'HEAD_OFFICE') && (
        <div className="card">
          <h3>Workflow action</h3>
          <div className="row">
            <input style={{ maxWidth: 400 }} placeholder="Remarks (required for rejection)" value={remarks} onChange={(x) => setRemarks(x.target.value)} />
            {next === 'APPROVED' && <label style={{ margin: 0 }}><input type="checkbox" style={{ width: 'auto' }} checked={deviation} onChange={(x) => setDeviation(x.target.checked)} /> Approve with deviation</label>}
            <button className="ok" onClick={run(() => api.post(`/applications/${id}/transition`, { to: next, remarks, deviation }), `Moved to ${next}`)}>Move to {next}</button>
            <button className="danger" onClick={run(() => api.post(`/applications/${id}/transition`, { to: 'REJECTED', remarks }), 'Application rejected')}>Reject</button>
          </div>
        </div>
      )}

      {a.status === 'APPROVED' && can('ACCOUNTS_EXECUTIVE', 'HEAD_OFFICE') && (
        <div className="card">
          <h3>Disbursement</h3>
          <div className="form">
            <div><label>Dealer invoice no.</label><input value={dis.invoiceNo} onChange={(x) => setDis({ ...dis, invoiceNo: x.target.value })} /></div>
            <div><label>Invoice amount</label><input type="number" value={dis.invoiceAmount} onChange={(x) => setDis({ ...dis, invoiceAmount: x.target.value })} /></div>
            <div><label>Payment reference (UTR)</label><input value={dis.utr} onChange={(x) => setDis({ ...dis, utr: x.target.value })} /></div>
          </div>
          <label style={{ marginTop: 10 }}><input type="checkbox" style={{ width: 'auto' }} checked={dis.beneficiaryVerified} onChange={(x) => setDis({ ...dis, beneficiaryVerified: x.target.checked })} /> Dealer beneficiary bank account verified</label>
          <div style={{ marginTop: 10 }}><button onClick={run(async () => { const { data } = await api.post(`/applications/${id}/disburse`, { ...dis, invoiceAmount: Number(dis.invoiceAmount) }); nav(`/loans/${data._id}`); })}>Disburse & create loan account</button></div>
        </div>
      )}
      {a.loanRef && <div className="card">Loan account: <Link to={`/loans/${a.loanRef}`}>open loan</Link></div>}

      <div className="card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px 0' }}><h3>Audit Trail</h3></div>
        <div className="scroll">
        <table><thead><tr><th>When</th><th>By</th><th>From → To</th><th>Remarks</th></tr></thead>
          <tbody>{a.history.map((h, i) => <tr key={i}><td className="muted" style={{fontSize:12,whiteSpace:'nowrap'}}>{fmtDate(h.at)}</td><td><strong>{h.byName}</strong> <span className="badge" style={{marginLeft:4}}>{h.role?.replace(/_/g,' ')}</span></td><td className="muted">{h.from || '—'} → {h.to}</td><td>{h.remarks}{h.deviation && <span className="badge warn" style={{marginLeft:6}}>deviation</span>}</td></tr>)}</tbody></table>
        </div>
      </div>
    </>
  );
}
