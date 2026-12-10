import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg, inr } from '../api.js';
import { statusBadge } from './Applications.jsx';

export const dpdBadge = (b) => (
  <span className={`badge ${b === 'CURRENT' ? 'ok' : b === '1-30' ? 'warn' : 'bad'}`}>{b}</span>
);

export default function Loans() {
  const nav = useNavigate();
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [err, setErr] = useState('');
  const load = () => api.get('/loans', { params: { q, status } }).then((r) => setRows(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, [status]);

  return (
    <>
      <div className="page-header">
        <h2>Loan Accounts</h2>
        <span className="muted" style={{ fontSize: 13 }}>{rows.length} account{rows.length !== 1 ? 's' : ''}</span>
      </div>

      {err && <div className="err">{err}</div>}

      <div className="filter-bar">
        <input
          style={{ maxWidth: 240 }}
          placeholder="Search loan no."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load()}
        />
        <select style={{ maxWidth: 180 }} value={status} onChange={(e) => setStatus(e.target.value)}>
          {['', 'ACTIVE', 'CLOSED', 'FORECLOSED'].map((s) => <option key={s} value={s}>{s || 'All statuses'}</option>)}
        </select>
        <button onClick={load}>Search</button>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Loan No.</th>
                <th>Customer</th>
                <th>Vehicle</th>
                <th className="num">Principal</th>
                <th className="num">EMI</th>
                <th className="num">Outstanding</th>
                <th>DPD</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((l) => (
                <tr key={l._id} className="click" onClick={() => nav(`/loans/${l._id}`)}>
                  <td><strong>{l.loanNo}</strong></td>
                  <td>{l.customer?.name}</td>
                  <td>{l.vehicleSummary}</td>
                  <td className="num">{inr(l.principal)}</td>
                  <td className="num">{inr(l.emi)}</td>
                  <td className="num">{inr(l.outstandingPrincipal)}</td>
                  <td><span style={{ marginRight: 6 }}>{l.dpd}d</span>{dpdBadge(l.bucket)}</td>
                  <td>{statusBadge(l.status)}</td>
                </tr>
              ))}
              {!rows.length && (
                <tr><td colSpan={8}>
                  <div className="empty"><div className="empty-icon">📂</div><p>No loan accounts found</p></div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
