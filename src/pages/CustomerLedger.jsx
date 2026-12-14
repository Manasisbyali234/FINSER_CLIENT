import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg, inr, fmtDate } from '../api.js';

const TYPE_LABEL = {
  DISBURSEMENT: { label: 'Disbursement', color: '#e53e3e' },
  EMI_DUE: { label: 'EMI Due', color: '#dd6b20' },
  PAYMENT: { label: 'Payment', color: '#38a169' },
};

const typeBadge = (type) => {
  const t = TYPE_LABEL[type] || { label: type, color: '#718096' };
  return <span className="badge" style={{ background: t.color, color: '#fff' }}>{t.label}</span>;
};

export default function CustomerLedger() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [customers, setCustomers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [ledger, setLedger] = useState(null);
  const [err, setErr] = useState('');
  const [searching, setSearching] = useState(false);
  const [loadingLedger, setLoadingLedger] = useState(false);
  const [typeFilter, setTypeFilter] = useState(null);
  const tableRef = React.useRef(null);

  const filterAndScroll = (type) => {
    setTypeFilter(prev => prev === type ? null : type);
    setTimeout(() => tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const search = async () => {
    if (!q.trim()) return;
    setSearching(true); setErr(''); setCustomers([]); setSelected(null); setLedger(null);
    try {
      const { data } = await api.get('/customers', { params: { q } });
      setCustomers(data);
    } catch (x) { setErr(errMsg(x)); }
    finally { setSearching(false); }
  };

  const loadLedger = async (c) => {
    setSelected(c); setLedger(null); setLoadingLedger(true); setErr('');
    try {
      const { data } = await api.get(`/reports/ledger/${c._id}`);
      setLedger(data);
    } catch (x) { setErr(errMsg(x)); }
    finally { setLoadingLedger(false); }
  };

  return (
    <>
      <div className="page-header"><h2>Customer Ledger</h2></div>

      {/* Search */}
      <div className="card" style={{ display: 'flex', gap: 10, alignItems: 'flex-end', marginBottom: 16 }}>
        <div style={{ flex: 1, maxWidth: 360 }}>
          <label style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>Search Customer</label>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && search()}
            placeholder="Name, phone, PAN, customer no."
          />
        </div>
        <button onClick={search} disabled={searching}>{searching ? 'Searching…' : 'Search'}</button>
      </div>

      {err && <div className="err">{err}</div>}

      {/* Customer pick list */}
      {customers.length > 0 && !selected && (
        <div className="card" style={{ padding: 0, marginBottom: 16 }}>
          <div className="scroll">
            <table>
              <thead>
                <tr><th>No.</th><th>Name</th><th>Phone</th><th>PAN</th><th></th></tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c._id}>
                    <td className="muted">{c.customerNo}</td>
                    <td><strong>{c.name}</strong></td>
                    <td>{c.phone}</td>
                    <td>{c.pan || '—'}</td>
                    <td>
                      <button style={{ padding: '4px 12px', fontSize: 12 }} onClick={() => loadLedger(c)}>
                        View Ledger
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {loadingLedger && <div className="loading"><div className="spinner" />Loading ledger…</div>}

      {ledger && (
        <>
          {/* Header */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div>
                <strong style={{ fontSize: 16 }}>{ledger.customer.name}</strong>
                <span className="muted" style={{ marginLeft: 10 }}>{ledger.customer.customerNo}</span>
                <span className="muted" style={{ marginLeft: 10 }}>{ledger.customer.phone}</span>
              </div>
              <button className="secondary" style={{ fontSize: 12 }} onClick={() => { setSelected(null); setLedger(null); }}>
                ← Change Customer
              </button>
            </div>

            {/* Summary stats */}
            {(() => {
              const emiDueCount = ledger.entries.filter(e => e.type === 'EMI_DUE').length;
              const emiPaid = ledger.entries.filter(e => e.type === 'PAYMENT').reduce((s, e) => s + (e.credit || 0), 0);
              const emiDueTotal = ledger.entries.filter(e => e.type === 'EMI_DUE').reduce((s, e) => s + (e.debit || 0), 0);
              const emiToBePaid = Math.max(0, emiDueTotal - emiPaid);
              const stats = [
                { l: 'Total Disbursed', v: ledger.summary.totalDisbursed, c: '#e53e3e', filter: 'DISBURSEMENT' },
                { l: 'Total Paid', v: ledger.summary.totalPaid, c: '#38a169', filter: 'PAYMENT' },
                { l: 'Outstanding Principal', v: ledger.summary.outstanding, c: '#dd6b20', filter: null },
                { l: 'Active Loans', v: ledger.loans.filter((l) => l.status === 'ACTIVE').length, isCount: true, filter: null },
                { l: 'Total EMI Due Count', v: emiDueCount, isCount: true, c: '#dd6b20', filter: 'EMI_DUE' },
                { l: 'Total EMI Paid', v: emiPaid, c: '#38a169', filter: 'PAYMENT' },
                { l: 'Total EMI to be Paid', v: emiToBePaid, c: '#e53e3e', filter: 'EMI_DUE' },
              ];
              return (
                <div className="grid g4" style={{ marginTop: 16 }}>
                  {stats.map(({ l, v, c, isCount, filter }) => (
                    <div
                      key={l}
                      className="card stat"
                      onClick={() => filter && filterAndScroll(filter)}
                      style={{ cursor: filter ? 'pointer' : 'default', outline: typeFilter === filter && filter ? '2px solid var(--primary,#3182ce)' : 'none' }}
                    >
                      <div className="l">{l}</div>
                      <div className="v" style={{ color: c }}>{isCount ? v : inr(v)}</div>
                      {filter && <div style={{ fontSize: 10, color: '#a0aec0', marginTop: 4 }}>Click to filter ↓</div>}
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* Loans summary */}
            {ledger.loans.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <strong style={{ fontSize: 13 }}>Loans</strong>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                  {ledger.loans.map((l) => (
                    <span
                      key={l._id}
                      className="badge click"
                      style={{ cursor: 'pointer', padding: '4px 10px' }}
                      onClick={() => nav(`/loans/${l._id}`)}
                    >
                      {l.loanNo} · {l.status} · O/S {inr(l.outstandingPrincipal)}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Ledger table */}
          <div ref={tableRef} className="card" style={{ padding: 0 }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border,#e2e8f0)', fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Ledger Entries {typeFilter && <span className="badge" style={{ background: TYPE_LABEL[typeFilter]?.color || '#718096', color: '#fff', marginLeft: 8 }}>{TYPE_LABEL[typeFilter]?.label}</span>}</span>
              {typeFilter && <button className="secondary" style={{ fontSize: 11, padding: '2px 10px' }} onClick={() => setTypeFilter(null)}>Clear Filter ✕</button>}
            </div>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Loan No.</th>
                    <th>Description</th>
                    <th className="num">Debit (₹)</th>
                    <th className="num">Credit (₹)</th>
                    <th className="num">Balance (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.entries.filter(e => !typeFilter || e.type === typeFilter).map((e, i) => (
                    <tr
                      key={i}
                      className={e.loanId ? 'click' : ''}
                      onClick={() => e.loanId && nav(`/loans/${e.loanId}`)}
                      style={e.type === 'EMI_DUE' ? { background: 'var(--bg-subtle,#f7fafc)', color: '#718096' } : {}}
                    >
                      <td>{fmtDate(e.date)}</td>
                      <td>{typeBadge(e.type)}</td>
                      <td>{e.loanNo || '—'}</td>
                      <td>
                        {e.description}
                        {e.receiptNo && <span className="muted" style={{ fontSize: 11, marginLeft: 6 }}>#{e.receiptNo}</span>}
                        {e.installmentNo && <span className="muted" style={{ fontSize: 11, marginLeft: 6 }}>EMI #{e.installmentNo}</span>}
                      </td>
                      <td className="num" style={{ color: e.debit > 0 ? '#e53e3e' : undefined }}>
                        {e.debit > 0 ? inr(e.debit) : '—'}
                      </td>
                      <td className="num" style={{ color: e.credit > 0 ? '#38a169' : undefined }}>
                        {e.credit > 0 ? inr(e.credit) : '—'}
                      </td>
                      <td className="num" style={{ fontWeight: e.balance != null ? 600 : undefined }}>
                        {e.balance != null ? inr(e.balance) : '—'}
                      </td>
                    </tr>
                  ))}
                  {!ledger.entries.length && (
                    <tr><td colSpan={7}>
                      <div className="empty"><div className="empty-icon">📒</div><p>No ledger entries</p></div>
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </>
  );
}
