import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errMsg, inr, fmtDate } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

export const statusBadge = (s) => {
  const cls = ['APPROVED', 'DISBURSED', 'ACTIVE', 'CLOSED'].includes(s) ? 'ok'
    : s === 'REJECTED' ? 'bad' : 'warn';
  return <span className={`badge ${cls}`}>{s?.replace(/_/g, ' ')}</span>;
};

const STATUSES = ['', 'APPLIED', 'KYC_VERIFIED', 'CREDIT_REVIEW', 'FIELD_VERIFICATION', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'DISBURSED'];

export default function Applications() {
  const { can } = useAuth();
  const nav = useNavigate();
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('');
  const [err, setErr] = useState('');

  const load = () => api.get('/applications', { params: { status } }).then((r) => setRows(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, [status]);

  const del = async (a, e) => {
    e.stopPropagation();
    if (!confirm(`Delete application ${a.appNo}?`)) return;
    try { await api.delete(`/applications/${a._id}`); load(); } catch (x) { setErr(errMsg(x)); }
  };

  const canDelete = can('HEAD_OFFICE', 'BRANCH_MANAGER', 'SALES_EXECUTIVE');

  return (
    <>
      <div className="page-header">
        <h2>Loan Applications</h2>
        {can('SALES_EXECUTIVE', 'BRANCH_MANAGER', 'HEAD_OFFICE', 'CREDIT_OFFICER', 'DEALER') && (
          <Link className="btn" to="/applications/new">+ New Application</Link>
        )}
      </div>

      {err && <div className="err">{err}</div>}

      <div className="filter-bar">
        <label style={{ margin: 0, whiteSpace: 'nowrap' }}>Filter by status</label>
        <select style={{ maxWidth: 220 }} value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUSES.map((s) => <option key={s} value={s}>{s || 'All statuses'}</option>)}
        </select>
        <span className="muted" style={{ fontSize: 12, marginLeft: 'auto' }}>{rows.length} record{rows.length !== 1 ? 's' : ''}</span>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>App No.</th>
                <th>Customer</th>
                <th>Dealer</th>
                <th>Vehicle</th>
                <th className="num">Amount</th>
                <th>Status</th>
                <th>Created</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a._id} className="click" onClick={() => nav(`/applications/${a._id}`)}>
                  <td><strong>{a.appNo}</strong></td>
                  <td>{a.customer?.name}</td>
                  <td>{a.dealer?.name || <span className="muted">—</span>}</td>
                  <td>
                    {[a.vehicle?.make, a.vehicle?.model].filter(Boolean).join(' ')}
                    {a.vehicle?.condition && <span className="muted"> · {a.vehicle.condition}</span>}
                  </td>
                  <td className="num">{inr(a.loan?.amount)}</td>
                  <td>{statusBadge(a.status)}</td>
                  <td className="muted">{fmtDate(a.createdAt)}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    {canDelete && a.status === 'APPLIED' && (
                      <button className="danger" style={{ padding: '5px 10px', fontSize: 12 }} onClick={(e) => del(a, e)}>
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr><td colSpan={8}>
                  <div className="empty"><div className="empty-icon">📋</div><p>No applications found</p></div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
