import React, { useState } from 'react';
import api, { errMsg, inr, fmtDate } from '../api.js';

const TABS = ['Collection Report', 'GST Summary', 'Loan Statement'];

const today = () => new Date().toISOString().slice(0, 10);
const monthStart = () => { const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10); };

// ── shared filter bar ──────────────────────────────────────────────────────────
function DateFilter({ from, to, onChange, extra, onRun, loading }) {
  return (
    <div className="filter-bar">
      <div><label>From</label><input type="date" value={from} onChange={(e) => onChange('from', e.target.value)} /></div>
      <div><label>To</label><input type="date" value={to} onChange={(e) => onChange('to', e.target.value)} /></div>
      {extra}
      <button onClick={onRun} disabled={loading} style={{ alignSelf: 'flex-end' }}>
        {loading ? 'Loading…' : 'Run Report'}
      </button>
    </div>
  );
}

// ── Collection Report ──────────────────────────────────────────────────────────
function CollectionReport() {
  const [f, setF] = useState({ from: monthStart(), to: today(), mode: '' });
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const run = async () => {
    setErr(''); setLoading(true);
    try {
      const params = { from: f.from, to: f.to };
      if (f.mode) params.mode = f.mode;
      const r = await api.get('/reports/collection-report', { params });
      setData(r.data);
    } catch (e) { setErr(errMsg(e)); }
    setLoading(false);
  };

  return (
    <div>
      <DateFilter
        from={f.from} to={f.to}
        onChange={(k, v) => setF({ ...f, [k]: v })}
        onRun={run} loading={loading}
        extra={
          <div>
            <label>Mode</label>
            <select value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })}>
              <option value="">All</option>
              {['CASH','UPI','BANK_TRANSFER','CHEQUE','NACH','ENACH','GATEWAY','FORECLOSURE'].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </div>
        }
      />
      {err && <div className="err">{err}</div>}
      {data && (
        <>
          <div className="grid g4" style={{ marginBottom: 20 }}>
            {[
              { l: 'Total Collected', v: inr(data.totals.amount), sub: `${data.totals.count} receipts` },
              { l: 'Principal', v: inr(data.totals.principal) },
              { l: 'Interest', v: inr(data.totals.interest) },
              { l: 'Penalty + Charges', v: inr(data.totals.penalty), sub: `GST: ${inr(data.totals.gst)}` },
            ].map((s) => (
              <div key={s.l} className="card stat">
                <div className="l">{s.l}</div>
                <div className="v">{s.v}</div>
                {s.sub && <div className="sub">{s.sub}</div>}
              </div>
            ))}
          </div>

          <div className="card" style={{ padding: 0 }}>
            <div style={{ padding: '16px 20px 0' }}><h3>Payment Receipts</h3></div>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Receipt</th><th>Date</th><th>Loan</th><th>Customer</th>
                    <th>Mode</th><th>Kind</th>
                    <th className="num">Principal</th><th className="num">Interest</th>
                    <th className="num">Penalty</th><th className="num">GST</th>
                    <th className="num">Total</th><th>Collected By</th>
                  </tr>
                </thead>
                <tbody>
                  {data.payments.map((p) => (
                    <tr key={p._id}>
                      <td><strong>{p.receiptNo}</strong></td>
                      <td>{fmtDate(p.date)}</td>
                      <td className="muted">{p.loan?.loanNo}</td>
                      <td>{p.customer?.name}<br /><span className="muted" style={{ fontSize: 11 }}>{p.customer?.phone}</span></td>
                      <td>{p.mode}</td>
                      <td><span className="badge">{p.kind}</span></td>
                      <td className="num">{inr(p.allocation?.principal)}</td>
                      <td className="num">{inr(p.allocation?.interest)}</td>
                      <td className="num">{inr(p.allocation?.penalty)}</td>
                      <td className="num">{p.gstAmount > 0 ? inr(p.gstAmount) : <span className="muted">—</span>}</td>
                      <td className="num"><strong>{inr(p.amount)}</strong></td>
                      <td className="muted">{p.collectedBy?.name || '—'}</td>
                    </tr>
                  ))}
                  {!data.payments.length && (
                    <tr><td colSpan={12}><div className="empty"><div className="empty-icon">📋</div><p>No payments in this period</p></div></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ── GST Summary ────────────────────────────────────────────────────────────────
function GstSummary() {
  const [f, setF] = useState({ from: monthStart(), to: today() });
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const run = async () => {
    setErr(''); setLoading(true);
    try {
      const r = await api.get('/reports/gst-summary', { params: { from: f.from, to: f.to } });
      setData(r.data);
    } catch (e) { setErr(errMsg(e)); }
    setLoading(false);
  };

  return (
    <div>
      <DateFilter from={f.from} to={f.to} onChange={(k, v) => setF({ ...f, [k]: v })} onRun={run} loading={loading} />
      {err && <div className="err">{err}</div>}
      {data && (
        <>
          <div className="grid g2" style={{ marginBottom: 20 }}>
            <div className="card stat">
              <div className="l">Total GST Collected</div>
              <div className="v">{inr(data.grandTotalGst)}</div>
              <div className="sub">{data.lines.length} taxable receipts</div>
            </div>
            <div className="card" style={{ padding: 0 }}>
              <div style={{ padding: '16px 20px 0' }}><h3>Month-wise GST</h3></div>
              <div className="scroll">
                <table>
                  <thead><tr><th>Month</th><th className="num">Taxable</th><th className="num">GST</th><th className="num">Receipts</th></tr></thead>
                  <tbody>
                    {data.byMonth.map((m) => (
                      <tr key={m.month}>
                        <td>{m.month}</td>
                        <td className="num">{inr(m.taxable)}</td>
                        <td className="num"><strong>{inr(m.gst)}</strong></td>
                        <td className="num">{m.count}</td>
                      </tr>
                    ))}
                    {!data.byMonth.length && (
                      <tr><td colSpan={4}><div className="empty"><p>No GST entries in this period</p></div></td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: 0 }}>
            <div style={{ padding: '16px 20px 0' }}><h3>GST Detail Lines</h3></div>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Receipt</th><th>Date</th><th>Loan</th><th>Customer</th>
                    <th>Kind</th><th>Mode</th>
                    <th className="num">Amount</th><th className="num">Taxable</th>
                    <th className="num">GST %</th><th className="num">GST ₹</th>
                  </tr>
                </thead>
                <tbody>
                  {data.lines.map((l) => (
                    <tr key={l.receiptNo}>
                      <td><strong>{l.receiptNo}</strong></td>
                      <td>{fmtDate(l.date)}</td>
                      <td className="muted">{l.loanNo}</td>
                      <td>{l.customer?.name}</td>
                      <td><span className="badge">{l.kind}</span></td>
                      <td>{l.mode}</td>
                      <td className="num">{inr(l.amount)}</td>
                      <td className="num">{inr(l.taxable)}</td>
                      <td className="num">{l.gstRate}%</td>
                      <td className="num"><strong>{inr(l.gstAmount)}</strong></td>
                    </tr>
                  ))}
                  {!data.lines.length && (
                    <tr><td colSpan={10}><div className="empty"><p>No GST entries in this period</p></div></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ── Loan Statement ─────────────────────────────────────────────────────────────
function LoanStatement() {
  const [loanNo, setLoanNo] = useState('');
  const [loanId, setLoanId] = useState('');
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const search = async () => {
    setErr(''); setLoading(true);
    try {
      // search by loanNo first
      const r = await api.get('/loans', { params: { q: loanNo } });
      const found = r.data[0];
      if (!found) { setErr('Loan not found'); setLoading(false); return; }
      setLoanId(found._id);
      const s = await api.get(`/reports/loan-statement/${found._id}`);
      setData(s.data);
    } catch (e) { setErr(errMsg(e)); }
    setLoading(false);
  };

  const { loan, paid, remaining, schedule, gstLines, payments } = data || {};

  return (
    <div>
      <div className="filter-bar">
        <div style={{ flex: 1 }}>
          <label>Loan Number</label>
          <input placeholder="e.g. LN-0001" value={loanNo} onChange={(e) => setLoanNo(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && search()} />
        </div>
        <button onClick={search} disabled={loading || !loanNo} style={{ alignSelf: 'flex-end' }}>
          {loading ? 'Loading…' : 'Get Statement'}
        </button>
      </div>
      {err && <div className="err">{err}</div>}

      {data && (
        <>
          {/* Loan info */}
          <div className="card">
            <h3>Loan Details</h3>
            <dl className="kv">
              <dt>Loan No.</dt><dd><strong>{loan.loanNo}</strong></dd>
              <dt>Customer</dt><dd>{loan.customer?.name} · {loan.customer?.phone}</dd>
              <dt>Vehicle</dt><dd>{loan.vehicleSummary} {loan.regNo}</dd>
              <dt>Dealer</dt><dd>{loan.dealer?.name || '—'}</dd>
              <dt>Principal</dt><dd>{inr(loan.principal)}</dd>
              <dt>Terms</dt><dd>{loan.tenure}m @ {loan.rate}% ({loan.method})</dd>
              <dt>EMI</dt><dd>{inr(loan.emi)}</dd>
              <dt>Disbursed</dt><dd>{fmtDate(loan.disbursedOn)}</dd>
              <dt>Status</dt><dd><span className="badge">{loan.status}</span></dd>
              <dt>EMIs</dt><dd>{schedule.paid} paid / {schedule.total} total · {schedule.remaining} remaining</dd>
            </dl>
          </div>

          {/* Paid vs Remaining */}
          <div className="grid g2">
            <div className="card">
              <h3>✅ Amount Paid</h3>
              <table>
                <tbody>
                  <tr><td>Principal Paid</td><td className="num">{inr(paid.principal)}</td></tr>
                  <tr><td>Interest Paid</td><td className="num">{inr(paid.interest)}</td></tr>
                  <tr><td>Penalty / Charges Paid</td><td className="num">{inr(paid.penalty)}</td></tr>
                  <tr><td>GST Collected</td><td className="num">{inr(paid.gst)}</td></tr>
                  <tr style={{ borderTop: '2px solid var(--line)' }}>
                    <td><strong>Total Paid</strong></td>
                    <td className="num"><strong style={{ color: 'var(--ok)' }}>{inr(paid.total)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="card">
              <h3>⏳ Amount Remaining</h3>
              <table>
                <tbody>
                  <tr><td>Principal Outstanding</td><td className="num">{inr(remaining.principal)}</td></tr>
                  <tr><td>Interest Remaining</td><td className="num">{inr(remaining.interest)}</td></tr>
                  <tr><td>Penalty Outstanding</td><td className="num">{inr(remaining.penalty)}</td></tr>
                  <tr style={{ borderTop: '2px solid var(--line)' }}>
                    <td><strong>Total Remaining</strong></td>
                    <td className="num"><strong style={{ color: 'var(--bad)' }}>{inr(remaining.total)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* GST lines (only if any) */}
          {gstLines.length > 0 && (
            <div className="card" style={{ padding: 0 }}>
              <div style={{ padding: '16px 20px 0' }}><h3>GST Breakdown</h3></div>
              <div className="scroll">
                <table>
                  <thead>
                    <tr><th>Receipt</th><th>Date</th><th>Kind</th><th className="num">Taxable</th><th className="num">GST %</th><th className="num">GST ₹</th></tr>
                  </thead>
                  <tbody>
                    {gstLines.map((g) => (
                      <tr key={g.receiptNo}>
                        <td><strong>{g.receiptNo}</strong></td>
                        <td>{fmtDate(g.date)}</td>
                        <td><span className="badge">{g.kind}</span></td>
                        <td className="num">{inr(g.taxableAmount)}</td>
                        <td className="num">{g.gstRate}%</td>
                        <td className="num"><strong>{inr(g.gstAmount)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* All receipts */}
          <div className="card" style={{ padding: 0 }}>
            <div style={{ padding: '16px 20px 0' }}><h3>All Receipts</h3></div>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Receipt</th><th>Date</th><th>Mode</th><th>Kind</th>
                    <th className="num">Principal</th><th className="num">Interest</th>
                    <th className="num">Penalty</th><th className="num">GST</th>
                    <th className="num">Total</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p._id}>
                      <td><strong>{p.receiptNo}</strong></td>
                      <td>{fmtDate(p.date)}</td>
                      <td>{p.mode} <span className="muted">{p.reference}</span></td>
                      <td><span className="badge">{p.kind}</span></td>
                      <td className="num">{inr(p.allocation?.principal)}</td>
                      <td className="num">{inr(p.allocation?.interest)}</td>
                      <td className="num">{inr(p.allocation?.penalty)}</td>
                      <td className="num">{p.gstAmount > 0 ? inr(p.gstAmount) : <span className="muted">—</span>}</td>
                      <td className="num"><strong>{inr(p.amount)}</strong></td>
                      <td><span className={`badge ${p.status === 'POSTED' ? 'ok' : p.status === 'BOUNCED' ? 'bad' : ''}`}>{p.status}</span></td>
                    </tr>
                  ))}
                  {!payments.length && (
                    <tr><td colSpan={10}><div className="empty"><div className="empty-icon">🧾</div><p>No receipts yet</p></div></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ── Main Reports page ──────────────────────────────────────────────────────────
export default function Reports() {
  const [tab, setTab] = useState(0);

  return (
    <>
      <div className="page-header">
        <h2>Reports</h2>
      </div>

      {/* Tab bar */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, borderBottom: '2px solid var(--line)', paddingBottom: 0 }}>
        {TABS.map((t, i) => (
          <button
            key={t}
            onClick={() => setTab(i)}
            style={{
              background: 'none', border: 'none', color: tab === i ? 'var(--brand-2)' : 'var(--muted)',
              borderBottom: tab === i ? '2px solid var(--brand-2)' : '2px solid transparent',
              borderRadius: 0, padding: '10px 18px', fontWeight: tab === i ? 700 : 500,
              fontSize: 14, cursor: 'pointer', marginBottom: -2, boxShadow: 'none',
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 0 && <CollectionReport />}
      {tab === 1 && <GstSummary />}
      {tab === 2 && <LoanStatement />}
    </>
  );
}
