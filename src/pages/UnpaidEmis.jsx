import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg, inr, fmtDate } from '../api.js';

const statusBadge = (s, daysOverdue) => {
  if (daysOverdue > 0) return <span className="badge badge-danger">{daysOverdue}d overdue</span>;
  if (s === 'PARTIAL') return <span className="badge badge-warn">Partial</span>;
  return <span className="badge">Upcoming</span>;
};

export default function UnpaidEmis() {
  const nav = useNavigate();
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    api.get('/loans/unpaid-emis').then((r) => setRows(r.data)).catch((e) => setErr(errMsg(e)));
  }, []);

  if (err) return <div className="err">{err}</div>;
  if (!rows) return <div className="loading"><div className="spinner" />Loading…</div>;

  const filtered = q
    ? rows.filter((r) =>
        r.loanNo?.toLowerCase().includes(q.toLowerCase()) ||
        r.customer?.name?.toLowerCase().includes(q.toLowerCase()) ||
        r.customer?.phone?.includes(q)
      )
    : rows;

  const overdue = filtered.filter((r) => r.daysOverdue > 0).length;

  return (
    <>
      <div className="page-header">
        <h2>Unpaid EMIs</h2>
        <span className="muted" style={{ fontSize: 13 }}>
          {filtered.length} installment{filtered.length !== 1 ? 's' : ''} · {overdue} overdue
        </span>
      </div>

      <div className="card" style={{ marginBottom: 16, padding: '10px 16px' }}>
        <input
          placeholder="Search loan no., customer name or phone…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ width: '100%', maxWidth: 360 }}
        />
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Loan No.</th>
                <th>Customer</th>
                <th>Phone</th>
                <th className="num">EMI #</th>
                <th>Due Date</th>
                <th className="num">EMI Amt</th>
                <th className="num">Paid</th>
                <th className="num">Balance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, i) => (
                <tr key={i} className="click" onClick={() => nav(`/loans/${r.loanId}`)}>
                  <td><strong>{r.loanNo}</strong></td>
                  <td>{r.customer?.name}</td>
                  <td>{r.customer?.phone}</td>
                  <td className="num">{r.installmentNo}</td>
                  <td>{fmtDate(r.dueDate)}</td>
                  <td className="num">{inr(r.emi)}</td>
                  <td className="num">{inr(r.paidAmount)}</td>
                  <td className="num" style={{ color: r.balance > 0 ? 'var(--danger, #e53e3e)' : undefined }}>
                    {inr(r.balance)}
                  </td>
                  <td>{statusBadge(r.status, r.daysOverdue)}</td>
                </tr>
              ))}
              {!filtered.length && (
                <tr><td colSpan={9}>
                  <div className="empty"><div className="empty-icon">✅</div><p>No unpaid EMIs</p></div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
