import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg, inr, fmtDate } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { DealerForm, FinanceCompanyForm, VehicleSaleForm, FinancePaymentForm, StatusBadge } from './DealerForms.jsx';
import PurchaseInvoicePage, { ListPurchaseBills } from './PurchaseInvoice.jsx';

const TABS = ['Dashboard', 'Dealers', 'Vehicle Sales', 'Finance Companies', 'Dealer Ledger', 'Finance Ledger', 'Purchase Invoice', 'List Purchase Bills'];

function TabBar({ tab, setTab }) {
  return (
    <div style={{ display: 'flex', gap: 4, marginBottom: 24, borderBottom: '2px solid var(--line)', paddingBottom: 0, flexWrap: 'wrap' }}>
      {TABS.map((t, i) => (
        <button key={t} onClick={() => setTab(i)} style={{
          background: 'none', border: 'none', color: tab === i ? 'var(--brand-2)' : 'var(--muted)',
          borderBottom: tab === i ? '2px solid var(--brand-2)' : '2px solid transparent',
          borderRadius: 0, padding: '10px 16px', fontWeight: tab === i ? 700 : 500,
          fontSize: 13, cursor: 'pointer', marginBottom: -2, boxShadow: 'none', whiteSpace: 'nowrap',
        }}>{t}</button>
      ))}
    </div>
  );
}

function DashboardTab() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    api.get('/vehicle-sales/summary/dashboard').then(r => setData(r.data)).catch(e => setErr(errMsg(e)));
  }, []);
  if (err) return <div className="err">{err}</div>;
  if (!data) return <div className="loading"><div className="spinner" />Loading...</div>;
  const cards = [
    { l: 'Active Dealers', v: data.totalDealers },
    { l: 'Vehicles Sold', v: data.totalVehicles },
    { l: 'Total Sales', v: inr(data.totalSalesAmt) },
    { l: 'Customer Collections', v: inr(data.totalDownPayment) },
    { l: 'Finance Approved', v: inr(data.totalFinanceApproved) },
    { l: 'Finance Received', v: inr(data.totalFinanceReceived) },
    { l: 'Finance Pending', v: inr(data.financePending), bad: true },
    { l: 'Total Outstanding', v: inr(data.totalOutstanding), bad: true },
  ];
  return (
    <>
      <div className="grid g4" style={{ marginBottom: 20 }}>
        {cards.map(c => (
          <div key={c.l} className="card stat" style={{ margin: 0 }}>
            <div className="l">{c.l}</div>
            <div className="v" style={c.bad ? { color: 'var(--bad)' } : {}}>{c.v}</div>
          </div>
        ))}
      </div>
      {data.monthlySales.length > 0 && (
        <div className="card">
          <h3>Monthly Vehicle Sales</h3>
          <div className="scroll">
            <table>
              <thead><tr><th>Month</th><th className="num">Vehicles</th><th className="num">Sales Amount</th></tr></thead>
              <tbody>
                {data.monthlySales.map(m => (
                  <tr key={m.month}><td>{m.month}</td><td className="num">{m.count}</td><td className="num">{inr(m.amount)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

function DealersTab({ canManage, canDelete }) {
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [perf, setPerf] = useState(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => api.get('/dealers', { params: q ? { q } : {} }).then(r => setRows(r.data)).catch(e => setErr(errMsg(e))), [q]);
  useEffect(() => { load(); }, [load]);

  const save = async (f) => { await api.post('/dealers', f); setShowForm(false); load(); };
  const update = async (f) => { await api.patch('/dealers/' + editing._id, f); setEditing(null); load(); };
  const toggle = async (d) => { await api.patch('/dealers/' + d._id, { active: !d.active }); load(); };
  const del = async (d) => { if (!confirm('Delete dealer ' + d.name + '?')) return; await api.delete('/dealers/' + d._id); load(); };

  return (
    <>
      {err && <div className="err">{err}</div>}
      <div className="row" style={{ marginBottom: 16 }}>
        <input placeholder="Search dealers..." value={q} onChange={e => setQ(e.target.value)} style={{ maxWidth: 280 }} />
        {canManage && <button onClick={() => { setShowForm(v => !v); setEditing(null); }}>{showForm ? 'Cancel' : '+ Add Dealer'}</button>}
      </div>
      {showForm && canManage && (
        <div className="card"><h3>Add New Dealer</h3>
          <DealerForm onSave={save} onCancel={() => setShowForm(false)} />
        </div>
      )}
      {editing && canManage && (
        <div className="card"><h3>Edit Dealer — {editing.code}</h3>
          <DealerForm initial={editing} onSave={update} onCancel={() => setEditing(null)} />
        </div>
      )}
      {perf && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0 }}>{perf.dealer} — Performance</h3>
            <button className="secondary" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setPerf(null)}>✕ Close</button>
          </div>
          <div className="grid g4">
            {[{ l: 'Applications', v: perf.applications }, { l: 'Disbursed Loans', v: perf.disbursedLoans }, { l: 'Disbursed Amount', v: inr(perf.disbursedAmount) }, { l: 'Commission Payable', v: inr(perf.commissionPayable) }].map(s => (
              <div key={s.l} className="card stat" style={{ margin: 0 }}><div className="l">{s.l}</div><div className="v">{s.v}</div></div>
            ))}
          </div>
        </div>
      )}
      <div className="card" style={{ padding: 0 }}>
        <div className="scroll">
          <table>
            <thead><tr><th>Code</th><th>Name</th><th>Owner</th><th>City</th><th>Phone</th><th>GST</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map(d => (
                <tr key={d._id}>
                  <td className="muted">{d.code}</td>
                  <td><strong>{d.name}</strong></td>
                  <td>{d.ownerName || '-'}</td>
                  <td>{d.city}</td>
                  <td>{d.phone}</td>
                  <td className="muted" style={{ fontSize: 12 }}>{d.gstin || '-'}</td>
                  <td><span className={'badge ' + (d.active ? 'ok' : 'bad')}>{d.active ? 'Active' : 'Inactive'}</span></td>
                  <td>
                    <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
                      <button className="secondary" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => api.get('/dealers/' + d._id + '/performance').then(r => setPerf(r.data))}>Performance</button>
                      {canManage && <button className="secondary" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => { setEditing({ ...d }); setShowForm(false); }}>Edit</button>}
                      {canManage && <button className={'secondary ' + (d.active ? '' : 'ok')} style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => toggle(d)}>{d.active ? 'Deactivate' : 'Activate'}</button>}
                      {canDelete && <button className="danger" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => del(d)}>Delete</button>}
                    </div>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={8}><div className="empty"><div className="empty-icon">🏪</div><p>No dealers found</p></div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function VehicleSalesTab({ canManage, dealers, financeCompanies }) {
  const [rows, setRows] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [payTarget, setPayTarget] = useState(null);
  const [err, setErr] = useState('');
  const [filters, setFilters] = useState({ q: '', dealer: '', status: '', from: '', to: '' });

  const load = useCallback(() => {
    const p = {};
    if (filters.q) p.q = filters.q;
    if (filters.dealer) p.dealer = filters.dealer;
    if (filters.status) p.status = filters.status;
    if (filters.from) p.from = filters.from;
    if (filters.to) p.to = filters.to;
    api.get('/vehicle-sales', { params: p }).then(r => setRows(r.data)).catch(e => setErr(errMsg(e)));
  }, [filters]);
  useEffect(() => { load(); }, [load]);

  const save = async (f) => { await api.post('/vehicle-sales', f); setShowForm(false); load(); };
  const update = async (f) => { await api.patch('/vehicle-sales/' + editing._id, f); setEditing(null); load(); };
  const recordPayment = async (f) => {
    await api.post('/vehicle-sales/' + payTarget._id + '/finance-payments', f);
    setPayTarget(null);
    if (detail && detail._id === payTarget._id) {
      const r = await api.get('/vehicle-sales/' + detail._id);
      setDetail(r.data);
    }
    load();
  };
  const sf = (k) => (e) => setFilters(p => ({ ...p, [k]: e.target.value }));

  return (
    <>
      {err && <div className="err">{err}</div>}
      <div className="filter-bar">
        <div><label>Search</label><input placeholder="Customer / Invoice / Reg No" value={filters.q} onChange={sf('q')} /></div>
        <div><label>Dealer</label>
          <select value={filters.dealer} onChange={sf('dealer')}>
            <option value="">All Dealers</option>
            {dealers.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
        </div>
        <div><label>Status</label>
          <select value={filters.status} onChange={sf('status')}>
            <option value="">All</option>
            {['PENDING','PARTIALLY_PAID','PAID','OVERDUE','CANCELLED'].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div><label>From</label><input type="date" value={filters.from} onChange={sf('from')} /></div>
        <div><label>To</label><input type="date" value={filters.to} onChange={sf('to')} /></div>
        {canManage && <button onClick={() => { setShowForm(v => !v); setEditing(null); }} style={{ alignSelf: 'flex-end' }}>{showForm ? 'Cancel' : '+ Record Sale'}</button>}
      </div>

      {showForm && canManage && (
        <div className="card"><h3>Record Vehicle Sale</h3>
          <VehicleSaleForm dealers={dealers} financeCompanies={financeCompanies} onSave={save} onCancel={() => setShowForm(false)} />
        </div>
      )}
      {editing && canManage && (
        <div className="card"><h3>Edit Sale — {editing.saleNo}</h3>
          <VehicleSaleForm dealers={dealers} financeCompanies={financeCompanies} initial={editing} onSave={update} onCancel={() => setEditing(null)} />
        </div>
      )}
      {payTarget && (
        <div className="card"><h3>Record Finance Payment</h3>
          <FinancePaymentForm sale={payTarget} onSave={recordPayment} onCancel={() => setPayTarget(null)} />
        </div>
      )}
      {detail && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0 }}>Sale Detail — {detail.saleNo}</h3>
            <button className="secondary" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setDetail(null)}>✕ Close</button>
          </div>
          <div className="grid g4" style={{ marginBottom: 14 }}>
            {[
              { l: 'Invoice Amount', v: inr(detail.totalInvoiceAmount) },
              { l: 'Down Payment', v: inr(detail.downPayment) },
              { l: 'Finance Approved', v: inr(detail.financeApprovedAmount) },
              { l: 'Finance Received', v: inr(detail.financeReceivedTotal) },
              { l: 'Finance Pending', v: inr(detail.financePending), bad: true },
              { l: 'Total Received', v: inr(detail.totalReceived) },
              { l: 'Total Outstanding', v: inr(detail.totalOutstanding), bad: true },
              { l: 'Status', v: <StatusBadge status={detail.status} /> },
            ].map(s => (
              <div key={s.l} className="card stat" style={{ margin: 0 }}>
                <div className="l">{s.l}</div>
                <div className="v" style={s.bad ? { color: 'var(--bad)', fontSize: 18 } : { fontSize: 18 }}>{s.v}</div>
              </div>
            ))}
          </div>
          {detail.financePayments?.length > 0 && (
            <div className="scroll" style={{ marginBottom: 12 }}>
              <table>
                <thead><tr><th>Txn ID</th><th>Date</th><th>Mode</th><th>Reference</th><th className="num">Amount</th><th>Remarks</th></tr></thead>
                <tbody>
                  {detail.financePayments.map(fp => (
                    <tr key={fp.txnId}>
                      <td className="muted">{fp.txnId}</td>
                      <td>{fmtDate(fp.paymentDate)}</td>
                      <td>{fp.mode}</td>
                      <td>{fp.reference || '-'}</td>
                      <td className="num"><strong>{inr(fp.amount)}</strong></td>
                      <td>{fp.remarks || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {canManage && detail.status !== 'PAID' && detail.status !== 'CANCELLED' && (
            <button onClick={() => setPayTarget(detail)}>+ Record Finance Payment</button>
          )}
        </div>
      )}

      <div className="card" style={{ padding: 0 }}>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Sale No</th><th>Date</th><th>Dealer</th><th>Customer</th><th>Vehicle</th>
                <th>Invoice No</th><th className="num">Invoice Amt</th><th className="num">Down Pmt</th>
                <th className="num">Fin Approved</th><th className="num">Fin Received</th><th className="num">Pending</th>
                <th>Status</th><th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(s => {
                const pending = Math.max(0, (s.financeApprovedAmount || 0) - (s.financeReceivedTotal || 0));
                return (
                  <tr key={s._id} className="click" onClick={() => api.get('/vehicle-sales/' + s._id).then(r => setDetail(r.data))}>
                    <td className="muted">{s.saleNo}</td>
                    <td>{fmtDate(s.invoiceDate)}</td>
                    <td>{s.dealer?.name}</td>
                    <td><strong>{s.customerName}</strong><br/><span className="muted" style={{ fontSize: 11 }}>{s.customerPhone}</span></td>
                    <td>{s.brand} {s.model}<br/><span className="muted" style={{ fontSize: 11 }}>{s.vehicleType}</span></td>
                    <td className="muted">{s.invoiceNo || '-'}</td>
                    <td className="num">{inr(s.totalInvoiceAmount)}</td>
                    <td className="num">{inr(s.downPayment)}</td>
                    <td className="num">{inr(s.financeApprovedAmount)}</td>
                    <td className="num">{inr(s.financeReceivedTotal)}</td>
                    <td className="num" style={{ color: pending > 0 ? 'var(--bad)' : 'var(--ok)', fontWeight: 700 }}>{inr(pending)}</td>
                    <td><StatusBadge status={s.status} /></td>
                    <td onClick={e => e.stopPropagation()}>
                      <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
                        {canManage && s.status !== 'PAID' && s.status !== 'CANCELLED' && (
                          <button className="ok" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => setPayTarget(s)}>+ Payment</button>
                        )}
                        {canManage && <button className="secondary" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => { setEditing(s); setShowForm(false); setDetail(null); }}>Edit</button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan={13}><div className="empty"><div className="empty-icon">🚗</div><p>No vehicle sales recorded</p></div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function FinanceCompaniesTab({ canManage }) {
  const [rows, setRows] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');
  const load = () => api.get('/finance-companies').then(r => setRows(r.data)).catch(e => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);

  const save = async (f) => { await api.post('/finance-companies', f); setShowForm(false); load(); };
  const update = async (f) => { await api.patch('/finance-companies/' + editing._id, f); setEditing(null); load(); };
  const toggle = async (fc) => { await api.patch('/finance-companies/' + fc._id, { active: !fc.active }); load(); };

  return (
    <>
      {err && <div className="err">{err}</div>}
      <div className="row" style={{ marginBottom: 16 }}>
        {canManage && <button onClick={() => { setShowForm(v => !v); setEditing(null); }}>{showForm ? 'Cancel' : '+ Add Finance Company'}</button>}
      </div>
      {showForm && canManage && (
        <div className="card"><h3>Add Finance Company</h3>
          <FinanceCompanyForm onSave={save} onCancel={() => setShowForm(false)} />
        </div>
      )}
      {editing && canManage && (
        <div className="card"><h3>Edit — {editing.name}</h3>
          <FinanceCompanyForm initial={editing} onSave={update} onCancel={() => setEditing(null)} />
        </div>
      )}
      <div className="card" style={{ padding: 0 }}>
        <div className="scroll">
          <table>
            <thead><tr><th>Code</th><th>Company Name</th><th>Contact Person</th><th>Phone</th><th>GST</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map(fc => (
                <tr key={fc._id}>
                  <td className="muted">{fc.code}</td>
                  <td><strong>{fc.name}</strong></td>
                  <td>{fc.contactPerson || '-'}</td>
                  <td>{fc.phone || '-'}</td>
                  <td className="muted" style={{ fontSize: 12 }}>{fc.gstin || '-'}</td>
                  <td><span className={'badge ' + (fc.active ? 'ok' : 'bad')}>{fc.active ? 'Active' : 'Inactive'}</span></td>
                  <td>
                    <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
                      {canManage && <button className="secondary" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => { setEditing({ ...fc }); setShowForm(false); }}>Edit</button>}
                      {canManage && <button className={'secondary ' + (fc.active ? '' : 'ok')} style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => toggle(fc)}>{fc.active ? 'Deactivate' : 'Activate'}</button>}
                    </div>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={7}><div className="empty"><div className="empty-icon">🏦</div><p>No finance companies added</p></div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function DealerLedgerTab({ dealers }) {
  const [dealerId, setDealerId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const run = async () => {
    if (!dealerId) return;
    setErr(''); setLoading(true);
    try {
      const p = {};
      if (from) p.from = from;
      if (to) p.to = to;
      const r = await api.get('/vehicle-sales/ledger/dealer/' + dealerId, { params: p });
      setData(r.data);
    } catch (e) { setErr(errMsg(e)); }
    setLoading(false);
  };

  const { dealer, summary, entries } = data || {};

  return (
    <>
      <div className="filter-bar">
        <div><label>Dealer *</label>
          <select value={dealerId} onChange={e => setDealerId(e.target.value)}>
            <option value="">— Select Dealer —</option>
            {dealers.map(d => <option key={d._id} value={d._id}>{d.name} ({d.code})</option>)}
          </select>
        </div>
        <div><label>From</label><input type="date" value={from} onChange={e => setFrom(e.target.value)} /></div>
        <div><label>To</label><input type="date" value={to} onChange={e => setTo(e.target.value)} /></div>
        <button onClick={run} disabled={loading || !dealerId} style={{ alignSelf: 'flex-end' }}>{loading ? 'Loading…' : 'View Ledger'}</button>
      </div>
      {err && <div className="err">{err}</div>}
      {data && (
        <>
          <div className="card">
            <h3>{dealer.name} ({dealer.code}) — Ledger Summary</h3>
            <div className="grid g4">
              {[
                { l: 'Opening Balance', v: inr(summary.openingBalance) },
                { l: 'Total Sales (Debit)', v: inr(summary.totalSales) },
                { l: 'Down Payments (Credit)', v: inr(summary.totalDownPayment) },
                { l: 'Finance Received (Credit)', v: inr(summary.totalFinanceReceived) },
                { l: 'Total Debit', v: inr(summary.totalDebit) },
                { l: 'Total Credit', v: inr(summary.totalCredit) },
                { l: 'Finance Pending', v: inr(summary.financePending), bad: true },
                { l: 'Closing Balance', v: inr(summary.closingBalance), bad: summary.closingBalance > 0 },
              ].map(s => (
                <div key={s.l} className="card stat" style={{ margin: 0 }}>
                  <div className="l">{s.l}</div>
                  <div className="v" style={s.bad ? { color: 'var(--bad)', fontSize: 18 } : { fontSize: 18 }}>{s.v}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="card" style={{ padding: 0 }}>
            <div className="scroll">
              <table>
                <thead>
                  <tr><th>Date</th><th>Txn ID</th><th>Invoice No</th><th>Customer</th><th>Vehicle</th><th>Description</th><th className="num">Debit</th><th className="num">Credit</th><th className="num">Balance</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {entries.map((e, i) => (
                    <tr key={i}>
                      <td>{fmtDate(e.date)}</td>
                      <td className="muted" style={{ fontSize: 12 }}>{e.txnId}</td>
                      <td>{e.invoiceNo}</td>
                      <td>{e.customer}</td>
                      <td>{e.vehicle}</td>
                      <td>{e.description}</td>
                      <td className="num" style={{ color: e.debit > 0 ? 'var(--bad)' : '' }}>{e.debit > 0 ? inr(e.debit) : '-'}</td>
                      <td className="num" style={{ color: e.credit > 0 ? 'var(--ok)' : '' }}>{e.credit > 0 ? inr(e.credit) : '-'}</td>
                      <td className="num"><strong>{inr(e.balance)}</strong></td>
                      <td><StatusBadge status={e.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function FinanceLedgerTab({ financeCompanies }) {
  const [fcId, setFcId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const run = async () => {
    if (!fcId) return;
    setErr(''); setLoading(true);
    try {
      const p = {};
      if (from) p.from = from;
      if (to) p.to = to;
      const r = await api.get('/vehicle-sales/ledger/finance/' + fcId, { params: p });
      setData(r.data);
    } catch (e) { setErr(errMsg(e)); }
    setLoading(false);
  };

  const fc = financeCompanies.find(f => f._id === fcId);
  const { summary, rows } = data || {};

  return (
    <>
      <div className="filter-bar">
        <div><label>Finance Company *</label>
          <select value={fcId} onChange={e => setFcId(e.target.value)}>
            <option value="">— Select Finance Company —</option>
            {financeCompanies.map(f => <option key={f._id} value={f._id}>{f.name}</option>)}
          </select>
        </div>
        <div><label>From</label><input type="date" value={from} onChange={e => setFrom(e.target.value)} /></div>
        <div><label>To</label><input type="date" value={to} onChange={e => setTo(e.target.value)} /></div>
        <button onClick={run} disabled={loading || !fcId} style={{ alignSelf: 'flex-end' }}>{loading ? 'Loading…' : 'View Ledger'}</button>
      </div>
      {err && <div className="err">{err}</div>}
      {data && (
        <>
          <div className="card">
            <h3>{fc?.name} — Finance Ledger Summary</h3>
            <div className="grid g4">
              {[
                { l: 'Total Applications', v: summary.totalApplications },
                { l: 'Total Approved', v: summary.totalApproved },
                { l: 'Approved Amount', v: inr(summary.totalApproved) },
                { l: 'Disbursed Amount', v: inr(summary.totalReceived) },
                { l: 'Pending Disbursement', v: inr(summary.pendingDisbursement), bad: true },
              ].map(s => (
                <div key={s.l} className="card stat" style={{ margin: 0 }}>
                  <div className="l">{s.l}</div>
                  <div className="v" style={s.bad ? { color: 'var(--bad)', fontSize: 18 } : { fontSize: 18 }}>{s.v}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="card" style={{ padding: 0 }}>
            <div className="scroll">
              <table>
                <thead>
                  <tr><th>Date</th><th>Dealer</th><th>Customer</th><th>Invoice No</th><th>Loan No</th><th className="num">Approved</th><th className="num">Received</th><th className="num">Pending</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td>{fmtDate(r.date)}</td>
                      <td>{r.dealer}</td>
                      <td>{r.customer}</td>
                      <td className="muted">{r.invoiceNo}</td>
                      <td className="muted">{r.loanNo}</td>
                      <td className="num">{inr(r.approvedAmount)}</td>
                      <td className="num" style={{ color: 'var(--ok)' }}>{inr(r.receivedAmount)}</td>
                      <td className="num" style={{ color: r.pendingAmount > 0 ? 'var(--bad)' : '', fontWeight: 700 }}>{inr(r.pendingAmount)}</td>
                      <td><StatusBadge status={r.status} /></td>
                    </tr>
                  ))}
                  {!rows.length && <tr><td colSpan={9}><div className="empty"><p>No transactions found</p></div></td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </>
  );
}

export default function Dealers() {
  const { can } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState(0);
  const [dealers, setDealers] = useState([]);
  const [financeCompanies, setFinanceCompanies] = useState([]);

  useEffect(() => {
    api.get('/dealers').then(r => setDealers(r.data)).catch(() => {});
    api.get('/finance-companies').then(r => setFinanceCompanies(r.data)).catch(() => {});
  }, [tab]);

  const canManage = can('HEAD_OFFICE', 'BRANCH_MANAGER', 'SALES_EXECUTIVE', 'ACCOUNTS_EXECUTIVE');
  const canDelete = can('HEAD_OFFICE');

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Dealers & Vehicle Finance</h2>
        <button className="secondary" onClick={() => navigate('/vehicle-statement')} style={{ fontSize: 13 }}>📋 Vehicle Statement →</button>
      </div>
      <TabBar tab={tab} setTab={setTab} />
      {tab === 0 && <DashboardTab />}
      {tab === 1 && <DealersTab canManage={canManage} canDelete={canDelete} />}
      {tab === 2 && <VehicleSalesTab canManage={canManage} dealers={dealers} financeCompanies={financeCompanies} />}
      {tab === 3 && <FinanceCompaniesTab canManage={canManage} />}
      {tab === 4 && <DealerLedgerTab dealers={dealers} />}
      {tab === 5 && <FinanceLedgerTab financeCompanies={financeCompanies} />}
      {tab === 6 && <PurchaseInvoicePage />}
      {tab === 7 && <ListPurchaseBills />}
    </>
  );
}
