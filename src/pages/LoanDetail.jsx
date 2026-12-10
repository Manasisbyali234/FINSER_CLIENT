import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api, { errMsg, inr, fmtDate } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { statusBadge } from './Applications.jsx';
import { dpdBadge } from './Loans.jsx';

const MODES = ['CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'NACH', 'ENACH', 'GATEWAY'];

export default function LoanDetail() {
  const { id } = useParams();
  const { can } = useAuth();
  const [d, setD] = useState(null);
  const [pay, setPay] = useState({ amount: '', mode: 'UPI', reference: '', note: '' });
  const [quote, setQuote] = useState(null);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [rcEdit, setRcEdit] = useState(null);
  const load = () => api.get(`/loans/${id}`).then((r) => setD(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, [id]);

  const run = (fn, msg) => async () => {
    setErr(''); setOk('');
    try { await fn(); if (msg) setOk(msg); await load(); } catch (e) { setErr(errMsg(e)); }
  };

  if (!d) return err ? <div className="err">{err}</div> : <div className="loading"><div className="spinner" />Loading…</div>;
  const { loan, summary, payments, totals } = d;
  const active = loan.status === 'ACTIVE';

  return (
    <>
      <div className="page-header">
        <div><h2>{loan.loanNo}</h2></div>
        <div className="row">
          {statusBadge(loan.status)} {dpdBadge(summary.bucket)}
          <Link to={`/reports`} style={{ fontSize: 13 }}>📄 Full Statement →</Link>
        </div>
      </div>

      {err && <div className="err">{err}</div>}
      {ok && <div className="okmsg">{ok}</div>}

      <div className="grid g3">
        <div className="card">
          <h3>Account</h3>
          <dl className="kv">
            <dt>Customer</dt><dd>{loan.customer?.name} · {loan.customer?.phone}</dd>
            <dt>Vehicle</dt><dd>{loan.vehicleSummary} {loan.regNo}</dd>
            <dt>Dealer</dt><dd>{loan.dealer?.name || '—'}</dd>
            <dt>Disbursed</dt><dd>{fmtDate(loan.disbursedOn)} · UTR {loan.disbursement?.utr}</dd>
            <dt>Terms</dt><dd>{loan.tenure}m @ {loan.rate}% ({loan.method})</dd>
          </dl>
        </div>

        <div className="card">
          <h3>Balances</h3>
          <dl className="kv">
            <dt>Principal</dt><dd>{inr(loan.principal)}</dd>
            <dt>EMI</dt><dd>{inr(loan.emi)}</dd>
            <dt>Paid (P+I)</dt><dd style={{ color: 'var(--ok)' }}>{inr(
              loan.schedule.reduce((a, s) => a + (s.paidPrincipal || 0) + (s.paidInterest || 0), 0)
            )}</dd>
            <dt>Outstanding</dt><dd><strong>{inr(totals.outstandingPrincipal)}</strong></dd>
            <dt>Remaining dues</dt><dd>{inr(totals.remainingDues)}</dd>
            <dt>Overdue</dt><dd style={{ color: summary.overdueAmount > 0 ? 'var(--bad)' : undefined }}>{inr(summary.overdueAmount)} ({summary.dpd} DPD)</dd>
            <dt>Penalty due</dt><dd>{inr(summary.penaltyDue)}</dd>
          </dl>
        </div>

        <div className="card">
          <h3>Vehicle / RC Tracking</h3>
          {rcEdit ? (
            <form onSubmit={async (e) => { e.preventDefault(); setErr(''); try { await api.patch(`/loans/${id}/rc`, rcEdit); setRcEdit(null); setOk('RC updated'); load(); } catch (x) { setErr(errMsg(x)); } }}>
              <div className="form">
                <div><label>RC Number</label><input value={rcEdit.rcNumber || ''} onChange={(x) => setRcEdit({ ...rcEdit, rcNumber: x.target.value })} /></div>
                <div><label>Chassis No.</label><input value={rcEdit.chassisNo || ''} onChange={(x) => setRcEdit({ ...rcEdit, chassisNo: x.target.value })} /></div>
                <div><label>Engine No.</label><input value={rcEdit.engineNo || ''} onChange={(x) => setRcEdit({ ...rcEdit, engineNo: x.target.value })} /></div>
              </div>
              <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                <button type="submit">Save RC</button>
                <button type="button" className="secondary" onClick={() => setRcEdit(null)}>Cancel</button>
              </div>
            </form>
          ) : (
            <>
              <dl className="kv">
                <dt>RC number</dt><dd>{loan.rc?.rcNumber || '—'}</dd>
                <dt>Chassis No.</dt><dd>{loan.rc?.chassisNo || '—'}</dd>
                <dt>Engine No.</dt><dd>{loan.rc?.engineNo || '—'}</dd>
                <dt>Hypothecation</dt><dd>{loan.rc?.hypothecationNoted ? 'Noted' : 'Pending'}</dd>
                <dt>NOC</dt><dd>{loan.nocIssued ? 'Issued' : '—'}</dd>
              </dl>
              {can('HEAD_OFFICE', 'BRANCH_MANAGER', 'ACCOUNTS_EXECUTIVE', 'CREDIT_OFFICER') && (
                <div className="row" style={{ marginTop: 12 }}>
                  <button className="secondary" onClick={() => setRcEdit({ rcNumber: loan.rc?.rcNumber || '', chassisNo: loan.rc?.chassisNo || '', engineNo: loan.rc?.engineNo || '' })}>
                    Edit RC
                  </button>
                  <button className="secondary" onClick={run(() => api.patch(`/loans/${id}/rc`, { hypothecationNoted: true }), 'Hypothecation marked')}>
                    Mark Hypothecation
                  </button>
                  {!active && !loan.nocIssued && (
                    <button onClick={run(() => api.post(`/loans/${id}/noc`), 'NOC issued')}>Issue NOC</button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {active && can('HEAD_OFFICE', 'BRANCH_MANAGER', 'ACCOUNTS_EXECUTIVE', 'COLLECTION_MANAGER', 'FIELD_COLLECTOR') && (
        <div className="card">
          <h3>Record Payment</h3>
          <div className="form">
            <div><label>Amount (₹)</label><input type="number" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></div>
            <div><label>Mode</label>
              <select value={pay.mode} onChange={(e) => setPay({ ...pay, mode: e.target.value })}>
                {MODES.map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div><label>Reference</label><input value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} /></div>
            <div><label>Note</label><input value={pay.note} onChange={(e) => setPay({ ...pay, note: e.target.value })} /></div>
          </div>
          <div className="row" style={{ marginTop: 14 }}>
            <button onClick={run(async () => { await api.post(`/loans/${id}/payments`, { ...pay, amount: Number(pay.amount) }); setPay({ ...pay, amount: '', reference: '', note: '' }); }, 'Payment posted')}>
              Post Payment
            </button>
            <button className="secondary" onClick={run(async () => setQuote((await api.get(`/loans/${id}/foreclosure-quote`)).data))}>
              Foreclosure Quote
            </button>
          </div>
          {quote && (
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--line)' }}>
              <dl className="kv">
                <dt>Principal</dt><dd>{inr(quote.principal)}</dd>
                <dt>Overdue interest</dt><dd>{inr(quote.overdueInterest)}</dd>
                <dt>Penalty</dt><dd>{inr(quote.penalty)}</dd>
                <dt>Foreclosure charge</dt><dd>{inr(quote.charge)}</dd>
                <dt><strong>Total</strong></dt><dd><strong>{inr(quote.total)}</strong></dd>
              </dl>
              {can('HEAD_OFFICE', 'BRANCH_MANAGER', 'ACCOUNTS_EXECUTIVE') && (
                <button className="danger" style={{ marginTop: 10 }} onClick={run(async () => {
                  if (confirm(`Foreclose for ${inr(quote.total)}?`)) {
                    await api.post(`/loans/${id}/foreclose`, { mode: pay.mode, reference: pay.reference });
                    setQuote(null);
                  }
                }, 'Loan foreclosed')}>
                  Confirm Foreclosure
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div className="card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px 0' }}><h3>Repayment Schedule</h3></div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>#</th><th>Due Date</th>
                <th className="num">EMI</th><th className="num">Principal</th>
                <th className="num">Interest</th><th className="num">Paid</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loan.schedule.map((s) => (
                <tr key={s.no}>
                  <td className="muted">{s.no}</td>
                  <td>{fmtDate(s.dueDate)}</td>
                  <td className="num">{inr(s.emi)}</td>
                  <td className="num">{inr(s.principal)}</td>
                  <td className="num">{inr(s.interest)}</td>
                  <td className="num">{inr(s.paidPrincipal + s.paidInterest)}</td>
                  <td>
                    <span className={`badge ${s.status === 'PAID' ? 'ok' : s.status === 'PARTIAL' ? 'warn' : new Date(s.dueDate) < new Date() && s.status === 'DUE' ? 'bad' : ''}`}>
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px 0' }}><h3>Receipts</h3></div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Receipt</th><th>Date</th><th>Mode</th>
                <th className="num">Amount</th><th>Allocation (P / I / Pen)</th>
                <th>Status</th><th></th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p._id}>
                  <td><strong>{p.receiptNo}</strong></td>
                  <td>{fmtDate(p.date)}</td>
                  <td>{p.mode} <span className="muted">{p.reference}</span></td>
                  <td className="num">{inr(p.amount)}</td>
                  <td className="muted">{inr(p.allocation?.principal)} / {inr(p.allocation?.interest)} / {inr(p.allocation?.penalty)}</td>
                  <td><span className="badge">{p.status}</span></td>
                  <td>
                    {p.status === 'POSTED' && p.kind === 'EMI' && can('HEAD_OFFICE', 'ACCOUNTS_EXECUTIVE', 'COLLECTION_MANAGER') && (
                      <button className="danger" style={{ padding: '4px 10px', fontSize: 12 }}
                        onClick={run(() => api.post(`/loans/${id}/payments/${p._id}/bounce`), 'Marked as bounced')}>
                        Bounce
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!payments.length && (
                <tr><td colSpan={7}>
                  <div className="empty"><div className="empty-icon">🧾</div><p>No receipts yet</p></div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
