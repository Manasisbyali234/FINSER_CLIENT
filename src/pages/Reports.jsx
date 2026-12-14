import React, { useState, useEffect } from 'react';
import api, { errMsg, inr, fmtDate } from '../api.js';

const TABS = ['Collection Report', 'GST Summary', 'Loan Statement', 'Dealer & Finance Reports', 'Purchase Invoice Report'];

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


// ── Dealer & Finance Reports ───────────────────────────────────────────────────
const DR_TABS = [
  'Dealer Ledger Summary','Vehicle Sales','Finance Company Summary',
  'Finance Pending','Finance Disbursements','Monthly Dealer Sales',
];

function DealerFinanceReports() {
  const [sub, setSub] = useState(0);
  const [dealers, setDealers] = useState([]);
  const [fcs, setFcs] = useState([]);
  useEffect(() => {
    api.get('/dealers').then(r => setDealers(r.data)).catch(() => {});
    api.get('/finance-companies').then(r => setFcs(r.data)).catch(() => {});
  }, []);

  return (
    <>
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid var(--line)', paddingBottom: 0, flexWrap: 'wrap' }}>
        {DR_TABS.map((t, i) => (
          <button key={t} onClick={() => setSub(i)} style={{
            background: 'none', border: 'none', color: sub === i ? 'var(--brand-2)' : 'var(--muted)',
            borderBottom: sub === i ? '2px solid var(--brand-2)' : '2px solid transparent',
            borderRadius: 0, padding: '8px 14px', fontWeight: sub === i ? 700 : 500,
            fontSize: 12, cursor: 'pointer', marginBottom: -1, boxShadow: 'none', whiteSpace: 'nowrap',
          }}>{t}</button>
        ))}
      </div>
      {sub === 0 && <DealerLedgerSummaryReport dealers={dealers} />}
      {sub === 1 && <VehicleSalesReport dealers={dealers} fcs={fcs} />}
      {sub === 2 && <FinanceCompanySummaryReport fcs={fcs} />}
      {sub === 3 && <FinancePendingReport dealers={dealers} fcs={fcs} />}
      {sub === 4 && <FinanceDisbursementsReport dealers={dealers} fcs={fcs} />}
      {sub === 5 && <MonthlyDealerSalesReport dealers={dealers} />}
    </>
  );
}

function DealerLedgerSummaryReport({ dealers }) {
  const [f, setF] = useState({ from: '', to: '', dealer: '' });
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const run = async () => {
    setErr(''); setLoading(true);
    try { const r = await api.get('/reports/dealer-ledger-summary', { params: f }); setData(r.data); }
    catch (e) { setErr(errMsg(e)); }
    setLoading(false);
  };
  return (
    <div>
      <div className="filter-bar">
        <div><label>From</label><input type="date" value={f.from} onChange={e => setF(p => ({ ...p, from: e.target.value }))} /></div>
        <div><label>To</label><input type="date" value={f.to} onChange={e => setF(p => ({ ...p, to: e.target.value }))} /></div>
        <div><label>Dealer</label>
          <select value={f.dealer} onChange={e => setF(p => ({ ...p, dealer: e.target.value }))}>
            <option value="">All Dealers</option>
            {dealers.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
        </div>
        <button onClick={run} disabled={loading} style={{ alignSelf: 'flex-end' }}>{loading ? 'Loading…' : 'Run Report'}</button>
      </div>
      {err && <div className="err">{err}</div>}
      {data && (
        <div className="card" style={{ padding: 0 }}>
          <div className="scroll">
            <table>
              <thead><tr><th>Dealer</th><th className="num">Opening Bal</th><th className="num">Total Sales</th><th className="num">Customer Coll.</th><th className="num">Finance Coll.</th><th className="num">Total Debit</th><th className="num">Total Credit</th><th className="num">Finance Pending</th><th className="num">Closing Bal</th></tr></thead>
              <tbody>
                {data.map(r => (
                  <tr key={r.dealerId}>
                    <td><strong>{r.dealerName}</strong><br/><span className="muted" style={{ fontSize: 11 }}>{r.dealerCode}</span></td>
                    <td className="num">{inr(r.openingBalance)}</td>
                    <td className="num">{inr(r.totalSales)}</td>
                    <td className="num">{inr(r.totalDownPayment)}</td>
                    <td className="num">{inr(r.totalFinanceReceived)}</td>
                    <td className="num">{inr(r.totalDebit)}</td>
                    <td className="num">{inr(r.totalCredit)}</td>
                    <td className="num" style={{ color: r.financePending > 0 ? 'var(--bad)' : '' }}>{inr(r.financePending)}</td>
                    <td className="num"><strong style={{ color: r.closingBalance > 0 ? 'var(--bad)' : 'var(--ok)' }}>{inr(r.closingBalance)}</strong></td>
                  </tr>
                ))}
                {!data.length && <tr><td colSpan={9}><div className="empty"><p>No data</p></div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function VehicleSalesReport({ dealers, fcs }) {
  const [f, setF] = useState({ from: '', to: '', dealer: '', financeCompany: '', status: '', q: '' });
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const run = async () => {
    setErr(''); setLoading(true);
    try { const r = await api.get('/reports/vehicle-sales', { params: f }); setData(r.data); }
    catch (e) { setErr(errMsg(e)); }
    setLoading(false);
  };
  return (
    <div>
      <div className="filter-bar">
        <div><label>From</label><input type="date" value={f.from} onChange={e => setF(p => ({ ...p, from: e.target.value }))} /></div>
        <div><label>To</label><input type="date" value={f.to} onChange={e => setF(p => ({ ...p, to: e.target.value }))} /></div>
        <div><label>Dealer</label>
          <select value={f.dealer} onChange={e => setF(p => ({ ...p, dealer: e.target.value }))}>
            <option value="">All</option>{dealers.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
        </div>
        <div><label>Finance Co.</label>
          <select value={f.financeCompany} onChange={e => setF(p => ({ ...p, financeCompany: e.target.value }))}>
            <option value="">All</option>{fcs.map(fc => <option key={fc._id} value={fc._id}>{fc.name}</option>)}
          </select>
        </div>
        <div><label>Status</label>
          <select value={f.status} onChange={e => setF(p => ({ ...p, status: e.target.value }))}>
            <option value="">All</option>
            {['PENDING','PARTIALLY_PAID','PAID','OVERDUE','CANCELLED'].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <button onClick={run} disabled={loading} style={{ alignSelf: 'flex-end' }}>{loading ? 'Loading…' : 'Run Report'}</button>
      </div>
      {err && <div className="err">{err}</div>}
      {data && (
        <div className="card" style={{ padding: 0 }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--line)', fontSize: 13, color: 'var(--muted)' }}>{data.length} records</div>
          <div className="scroll">
            <table>
              <thead><tr><th>Sale No</th><th>Date</th><th>Dealer</th><th>Customer</th><th>Brand/Model</th><th>Reg No</th><th>Invoice No</th><th className="num">Invoice Amt</th><th className="num">Down Pmt</th><th className="num">Fin Approved</th><th className="num">Fin Received</th><th className="num">Pending</th><th>Status</th></tr></thead>
              <tbody>
                {data.map(s => (
                  <tr key={s._id}>
                    <td className="muted">{s.saleNo}</td>
                    <td>{fmtDate(s.invoiceDate)}</td>
                    <td>{s.dealer?.name}</td>
                    <td>{s.customerName}</td>
                    <td>{s.brand} {s.model}</td>
                    <td className="muted">{s.regNo || '-'}</td>
                    <td className="muted">{s.invoiceNo || '-'}</td>
                    <td className="num">{inr(s.totalInvoiceAmount)}</td>
                    <td className="num">{inr(s.downPayment)}</td>
                    <td className="num">{inr(s.financeApprovedAmount)}</td>
                    <td className="num">{inr(s.financeReceivedTotal)}</td>
                    <td className="num" style={{ color: s.financePending > 0 ? 'var(--bad)' : '' }}>{inr(Math.max(0,(s.financeApprovedAmount||0)-(s.financeReceivedTotal||0)))}</td>
                    <td><span className={'badge ' + (s.status==='PAID'?'ok':s.status==='PARTIALLY_PAID'?'warn':s.status==='PENDING'?'':'bad')}>{s.status?.replace('_',' ')}</span></td>
                  </tr>
                ))}
                {!data.length && <tr><td colSpan={13}><div className="empty"><p>No sales found</p></div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function FinanceCompanySummaryReport({ fcs }) {
  const [f, setF] = useState({ from: '', to: '', financeCompany: '' });
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const run = async () => {
    setErr(''); setLoading(true);
    try { const r = await api.get('/reports/finance-company-summary', { params: f }); setData(r.data); }
    catch (e) { setErr(errMsg(e)); }
    setLoading(false);
  };
  return (
    <div>
      <div className="filter-bar">
        <div><label>From</label><input type="date" value={f.from} onChange={e => setF(p => ({ ...p, from: e.target.value }))} /></div>
        <div><label>To</label><input type="date" value={f.to} onChange={e => setF(p => ({ ...p, to: e.target.value }))} /></div>
        <div><label>Finance Co.</label>
          <select value={f.financeCompany} onChange={e => setF(p => ({ ...p, financeCompany: e.target.value }))}>
            <option value="">All</option>{fcs.map(fc => <option key={fc._id} value={fc._id}>{fc.name}</option>)}
          </select>
        </div>
        <button onClick={run} disabled={loading} style={{ alignSelf: 'flex-end' }}>{loading ? 'Loading…' : 'Run Report'}</button>
      </div>
      {err && <div className="err">{err}</div>}
      {data && (
        <div className="card" style={{ padding: 0 }}>
          <div className="scroll">
            <table>
              <thead><tr><th>Finance Company</th><th className="num">Applications</th><th className="num">Approved Loans</th><th className="num">Approved Amount</th><th className="num">Received Amount</th><th className="num">Pending Amount</th></tr></thead>
              <tbody>
                {data.map(r => (
                  <tr key={r.fcId}>
                    <td><strong>{r.name}</strong></td>
                    <td className="num">{r.totalApplications}</td>
                    <td className="num">{r.totalApproved}</td>
                    <td className="num">{inr(r.approvedAmount)}</td>
                    <td className="num" style={{ color: 'var(--ok)' }}>{inr(r.receivedAmount)}</td>
                    <td className="num" style={{ color: r.pendingAmount > 0 ? 'var(--bad)' : '', fontWeight: 700 }}>{inr(r.pendingAmount)}</td>
                  </tr>
                ))}
                {!data.length && <tr><td colSpan={6}><div className="empty"><p>No data</p></div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function FinancePendingReport({ dealers, fcs }) {
  const [f, setF] = useState({ from: '', to: '', dealer: '', financeCompany: '' });
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const run = async () => {
    setErr(''); setLoading(true);
    try { const r = await api.get('/reports/finance-pending', { params: f }); setData(r.data); }
    catch (e) { setErr(errMsg(e)); }
    setLoading(false);
  };
  return (
    <div>
      <div className="filter-bar">
        <div><label>From</label><input type="date" value={f.from} onChange={e => setF(p => ({ ...p, from: e.target.value }))} /></div>
        <div><label>To</label><input type="date" value={f.to} onChange={e => setF(p => ({ ...p, to: e.target.value }))} /></div>
        <div><label>Dealer</label>
          <select value={f.dealer} onChange={e => setF(p => ({ ...p, dealer: e.target.value }))}>
            <option value="">All</option>{dealers.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
        </div>
        <div><label>Finance Co.</label>
          <select value={f.financeCompany} onChange={e => setF(p => ({ ...p, financeCompany: e.target.value }))}>
            <option value="">All</option>{fcs.map(fc => <option key={fc._id} value={fc._id}>{fc.name}</option>)}
          </select>
        </div>
        <button onClick={run} disabled={loading} style={{ alignSelf: 'flex-end' }}>{loading ? 'Loading…' : 'Run Report'}</button>
      </div>
      {err && <div className="err">{err}</div>}
      {data && (
        <>
          <div className="card stat" style={{ marginBottom: 16 }}>
            <div className="l">Total Finance Pending</div>
            <div className="v" style={{ color: 'var(--bad)' }}>{inr(data.reduce((s, r) => s + r.pendingAmount, 0))}</div>
            <div className="sub">{data.length} outstanding invoices</div>
          </div>
          <div className="card" style={{ padding: 0 }}>
            <div className="scroll">
              <table>
                <thead><tr><th>Dealer</th><th>Customer</th><th>Vehicle</th><th>Finance Co.</th><th>Invoice No</th><th>Loan No</th><th className="num">Approved</th><th className="num">Received</th><th className="num">Pending</th><th>Invoice Date</th><th>Status</th></tr></thead>
                <tbody>
                  {data.map((r, i) => (
                    <tr key={i}>
                      <td>{r.dealerName}</td>
                      <td>{r.customerName}</td>
                      <td>{r.vehicle}</td>
                      <td>{r.financeCompany}</td>
                      <td className="muted">{r.invoiceNo}</td>
                      <td className="muted">{r.loanNo}</td>
                      <td className="num">{inr(r.approvedAmount)}</td>
                      <td className="num" style={{ color: 'var(--ok)' }}>{inr(r.receivedAmount)}</td>
                      <td className="num" style={{ color: 'var(--bad)', fontWeight: 700 }}>{inr(r.pendingAmount)}</td>
                      <td>{fmtDate(r.invoiceDate)}</td>
                      <td><span className={'badge ' + (r.status==='PAID'?'ok':r.status==='PARTIALLY_PAID'?'warn':'bad')}>{r.status?.replace('_',' ')}</span></td>
                    </tr>
                  ))}
                  {!data.length && <tr><td colSpan={11}><div className="empty"><p>No pending finance</p></div></td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function FinanceDisbursementsReport({ dealers, fcs }) {
  const [f, setF] = useState({ from: '', to: '', dealer: '', financeCompany: '' });
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const run = async () => {
    setErr(''); setLoading(true);
    try { const r = await api.get('/reports/finance-disbursements', { params: f }); setData(r.data); }
    catch (e) { setErr(errMsg(e)); }
    setLoading(false);
  };
  return (
    <div>
      <div className="filter-bar">
        <div><label>From</label><input type="date" value={f.from} onChange={e => setF(p => ({ ...p, from: e.target.value }))} /></div>
        <div><label>To</label><input type="date" value={f.to} onChange={e => setF(p => ({ ...p, to: e.target.value }))} /></div>
        <div><label>Dealer</label>
          <select value={f.dealer} onChange={e => setF(p => ({ ...p, dealer: e.target.value }))}>
            <option value="">All</option>{dealers.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
        </div>
        <div><label>Finance Co.</label>
          <select value={f.financeCompany} onChange={e => setF(p => ({ ...p, financeCompany: e.target.value }))}>
            <option value="">All</option>{fcs.map(fc => <option key={fc._id} value={fc._id}>{fc.name}</option>)}
          </select>
        </div>
        <button onClick={run} disabled={loading} style={{ alignSelf: 'flex-end' }}>{loading ? 'Loading…' : 'Run Report'}</button>
      </div>
      {err && <div className="err">{err}</div>}
      {data && (
        <>
          <div className="card stat" style={{ marginBottom: 16 }}>
            <div className="l">Total Disbursed</div>
            <div className="v" style={{ color: 'var(--ok)' }}>{inr(data.reduce((s, r) => s + r.amount, 0))}</div>
            <div className="sub">{data.length} payment transactions</div>
          </div>
          <div className="card" style={{ padding: 0 }}>
            <div className="scroll">
              <table>
                <thead><tr><th>Date</th><th>Finance Co.</th><th>Dealer</th><th>Customer</th><th>Invoice No</th><th>Txn ID</th><th>Reference</th><th>Mode</th><th className="num">Amount</th></tr></thead>
                <tbody>
                  {data.map((r, i) => (
                    <tr key={i}>
                      <td>{fmtDate(r.paymentDate)}</td>
                      <td>{r.financeCompany}</td>
                      <td>{r.dealer}</td>
                      <td>{r.customer}</td>
                      <td className="muted">{r.invoiceNo}</td>
                      <td className="muted" style={{ fontSize: 11 }}>{r.txnId}</td>
                      <td>{r.reference || '-'}</td>
                      <td>{r.mode}</td>
                      <td className="num"><strong style={{ color: 'var(--ok)' }}>{inr(r.amount)}</strong></td>
                    </tr>
                  ))}
                  {!data.length && <tr><td colSpan={9}><div className="empty"><p>No disbursements found</p></div></td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function MonthlyDealerSalesReport({ dealers }) {
  const [f, setF] = useState({ from: '', to: '', dealer: '' });
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const run = async () => {
    setErr(''); setLoading(true);
    try { const r = await api.get('/reports/monthly-dealer-sales', { params: f }); setData(r.data); }
    catch (e) { setErr(errMsg(e)); }
    setLoading(false);
  };
  return (
    <div>
      <div className="filter-bar">
        <div><label>From</label><input type="date" value={f.from} onChange={e => setF(p => ({ ...p, from: e.target.value }))} /></div>
        <div><label>To</label><input type="date" value={f.to} onChange={e => setF(p => ({ ...p, to: e.target.value }))} /></div>
        <div><label>Dealer</label>
          <select value={f.dealer} onChange={e => setF(p => ({ ...p, dealer: e.target.value }))}>
            <option value="">All</option>{dealers.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
        </div>
        <button onClick={run} disabled={loading} style={{ alignSelf: 'flex-end' }}>{loading ? 'Loading…' : 'Run Report'}</button>
      </div>
      {err && <div className="err">{err}</div>}
      {data && (
        <div className="card" style={{ padding: 0 }}>
          <div className="scroll">
            <table>
              <thead><tr><th>Month</th><th>Dealer</th><th className="num">Vehicles</th><th className="num">Invoice Value</th><th className="num">Customer Coll.</th><th className="num">Finance Coll.</th><th className="num">Outstanding</th></tr></thead>
              <tbody>
                {data.map((r, i) => (
                  <tr key={i}>
                    <td>{r.month}</td>
                    <td>{r.dealerName}</td>
                    <td className="num">{r.count}</td>
                    <td className="num">{inr(r.invoiceValue)}</td>
                    <td className="num">{inr(r.customerCollections)}</td>
                    <td className="num">{inr(r.financeCollections)}</td>
                    <td className="num" style={{ color: r.outstanding > 0 ? 'var(--bad)' : 'var(--ok)', fontWeight: 700 }}>{inr(r.outstanding)}</td>
                  </tr>
                ))}
                {!data.length && <tr><td colSpan={7}><div className="empty"><p>No data</p></div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Purchase Invoice Report ───────────────────────────────────────────────────
function PurchaseInvoiceReport() {
  const [f, setF] = useState({ from: '', to: '', contact: '', status: '' });
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const run = async () => {
    setErr(''); setLoading(true);
    try { const r = await api.get('/reports/purchase-invoices', { params: f }); setData(r.data); }
    catch (e) { setErr(errMsg(e)); }
    setLoading(false);
  };
  return (
    <div>
      <div className="filter-bar">
        <div><label>From</label><input type="date" value={f.from} onChange={e => setF(p => ({ ...p, from: e.target.value }))} /></div>
        <div><label>To</label><input type="date" value={f.to} onChange={e => setF(p => ({ ...p, to: e.target.value }))} /></div>
        <div><label>Contact</label><input placeholder="Search contact..." value={f.contact} onChange={e => setF(p => ({ ...p, contact: e.target.value }))} /></div>
        <div><label>Status</label>
          <select value={f.status} onChange={e => setF(p => ({ ...p, status: e.target.value }))}>
            <option value="">All</option><option value="SAVED">Saved</option><option value="DRAFT">Draft</option>
          </select>
        </div>
        <button onClick={run} disabled={loading} style={{ alignSelf: 'flex-end' }}>{loading ? 'Loading…' : 'Run Report'}</button>
      </div>
      {err && <div className="err">{err}</div>}
      {data && (
        <>
          <div className="grid g4" style={{ marginBottom: 16 }}>
            {[
              { l: 'Total Taxable', v: inr(data.totals.taxable) },
              { l: 'Total GST', v: inr(data.totals.gst) },
              { l: 'Eligible ITC', v: inr(data.totals.itc) },
              { l: 'Total Payable', v: inr(data.totals.payable) },
            ].map(s => (
              <div key={s.l} className="card stat" style={{ margin: 0 }}>
                <div className="l">{s.l}</div><div className="v">{s.v}</div>
              </div>
            ))}
          </div>
          <div className="card" style={{ padding: 0 }}>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Invoice No</th><th>Bill Date</th><th>Supplier</th><th>GST No</th>
                    <th>Place of Supply</th><th className="num">Taxable</th>
                    <th className="num">IGST</th><th className="num">CGST</th><th className="num">SGST</th>
                    <th className="num">Total GST</th><th className="num">ITC</th>
                    <th className="num">Total Payable</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map(r => (
                    <tr key={r._id}>
                      <td><strong>{r.invoiceNo}</strong></td>
                      <td>{fmtDate(r.billDate)}</td>
                      <td>{r.contactName}</td>
                      <td className="muted" style={{ fontSize: 12 }}>{r.contactGst || '-'}</td>
                      <td>{r.placeOfSupply}</td>
                      <td className="num">{inr(r.totalTaxable)}</td>
                      <td className="num">{inr(r.totalIgst)}</td>
                      <td className="num">{inr(r.totalCgst)}</td>
                      <td className="num">{inr(r.totalSgst)}</td>
                      <td className="num">{inr(r.totalGst)}</td>
                      <td className="num" style={{ color: 'var(--ok)' }}>{inr(r.eligibleItc)}</td>
                      <td className="num"><strong>{inr(r.totalPayable)}</strong></td>
                      <td><span className={'badge ' + (r.status === 'SAVED' ? 'ok' : 'warn')}>{r.status}</span></td>
                    </tr>
                  ))}
                  {!data.rows.length && <tr><td colSpan={13}><div className="empty"><p>No purchase invoices found</p></div></td></tr>}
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
      {tab === 3 && <DealerFinanceReports />}
      {tab === 4 && <PurchaseInvoiceReport />}
    </>
  );
}
