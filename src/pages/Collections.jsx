import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg, inr } from '../api.js';
import { dpdBadge } from './Loans.jsx';

const BUCKETS = ['1-30', '31-60', '61-90', '90+'];

export default function Collections() {
  const nav = useNavigate();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get('/loans/overdue/list').then((r) => setD(r.data)).catch((e) => setErr(errMsg(e))); }, []);

  if (err) return <div className="err">{err}</div>;
  if (!d) return <div className="loading"><div className="spinner" />Loading…</div>;

  return (
    <>
      <div className="page-header">
        <h2>Collections & Recovery</h2>
        <span className="muted" style={{ fontSize: 13 }}>{d.rows.length} overdue account{d.rows.length !== 1 ? 's' : ''}</span>
      </div>

      <div className="grid g4">
        {BUCKETS.map((b) => (
          <div key={b} className="card stat">
            <div className="l">DPD {b}</div>
            <div className="v">{d.buckets[b]?.count || 0}</div>
            <div className="sub">{inr(d.buckets[b]?.amount || 0)}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Loan No.</th>
                <th>Customer</th>
                <th>Phone</th>
                <th className="num">Overdue</th>
                <th className="num">Penalty</th>
                <th>DPD</th>
                <th>Collector</th>
              </tr>
            </thead>
            <tbody>
              {d.rows.map((r) => (
                <tr key={r._id} className="click" onClick={() => nav(`/loans/${r._id}`)}>
                  <td><strong>{r.loanNo}</strong></td>
                  <td>{r.customer?.name}</td>
                  <td>{r.customer?.phone}</td>
                  <td className="num">{inr(r.overdueAmount)}</td>
                  <td className="num">{inr(r.penaltyDue)}</td>
                  <td><span style={{ marginRight: 6 }}>{r.dpd}d</span>{dpdBadge(r.bucket)}</td>
                  <td>{r.collectorName || <span className="muted">Unassigned</span>}</td>
                </tr>
              ))}
              {!d.rows.length && (
                <tr><td colSpan={7}>
                  <div className="empty"><div className="empty-icon">✅</div><p>No overdue accounts</p></div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
