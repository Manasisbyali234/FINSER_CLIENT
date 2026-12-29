import React, { useEffect, useState } from 'react';
import api, { errMsg, inr, fmtDate } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

const CATEGORIES = ['SALARY', 'RENT', 'UTILITIES', 'TRAVEL', 'MARKETING', 'LEGAL', 'MAINTENANCE', 'STATIONERY', 'OTHER'];

const today = () => new Date().toISOString().slice(0, 10);
const monthStart = () => { const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10); };

const empty = { category: 'OTHER', description: '', amount: '', date: today(), paidBy: '', reference: '' };

export default function Expenses() {
  const { can } = useAuth();
  const [rows, setRows] = useState([]);
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(today());
  const [cat, setCat] = useState('');
  const [f, setF] = useState(empty);
  const [showForm, setShowForm] = useState(false);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () =>
    api.get('/expenses', { params: { from, to, ...(cat ? { category: cat } : {}) } })
      .then((r) => setRows(r.data))
      .catch((e) => setErr(errMsg(e)));

  useEffect(load, []);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async (ev) => {
    ev.preventDefault(); setSaving(true); setErr('');
    try {
      await api.post('/expenses', { ...f, amount: Number(f.amount) });
      setF(empty); setShowForm(false); load();
    } catch (x) { setErr(errMsg(x)); }
    finally { setSaving(false); }
  };

  const del = async (id) => {
    if (!confirm('Delete this expense?')) return;
    try { await api.delete(`/expenses/${id}`); load(); } catch (x) { setErr(errMsg(x)); }
  };

  const total = rows.reduce((a, r) => a + r.amount, 0);
  const canWrite = can('HEAD_OFFICE', 'BRANCH_MANAGER', 'ACCOUNTS_EXECUTIVE');
  const canDelete = can('HEAD_OFFICE', 'BRANCH_MANAGER');

  const exportCSV = () => {
    const header = ['Exp No.', 'Date', 'Category', 'Description', 'Paid By', 'Reference', 'Amount', 'Added By'];
    const csvRows = [
      header.join(','),
      ...rows.map((r) =>
        [
          r.expenseNo,
          fmtDate(r.date),
          r.category,
          `"${r.description}"`,
          r.paidBy || '',
          r.reference || '',
          r.amount,
          r.addedBy?.name || '',
        ].join(',')
      ),
      ['', '', '', '', '', 'Total', total, ''].join(','),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `office-expenses-${from}-to-${to}.csv`;
    a.click();
  };

  const printSheet = () => {
    const html = `
      <html><head><title>Office Expenses</title>
      <style>
        body{font-family:Arial,sans-serif;font-size:12px;color:#111;}
        h2{margin-bottom:4px;}p{margin-bottom:12px;color:#555;font-size:11px;}
        table{width:100%;border-collapse:collapse;}
        th{background:#1e3a5f;color:#fff;padding:7px 10px;text-align:left;font-size:11px;}
        td{padding:6px 10px;border-bottom:1px solid #e5e7eb;font-size:11px;}
        .num{text-align:right;} .total td{font-weight:700;background:#f0f2f7;}
      </style></head><body>
      <h2>Office Expenses</h2>
      <p>Period: ${from} to ${to}${cat ? ' · Category: ' + cat : ''} · ${rows.length} entries · Total: ₹${total.toLocaleString('en-IN')}</p>
      <table>
        <thead><tr><th>Exp No.</th><th>Date</th><th>Category</th><th>Description</th><th>Paid By</th><th>Reference</th><th class="num">Amount (₹)</th><th>Added By</th></tr></thead>
        <tbody>
          ${rows.map((r) => `<tr>
            <td>${r.expenseNo}</td><td>${fmtDate(r.date)}</td><td>${r.category}</td>
            <td>${r.description}</td><td>${r.paidBy || '—'}</td><td>${r.reference || '—'}</td>
            <td class="num">${r.amount.toLocaleString('en-IN')}</td><td>${r.addedBy?.name || '—'}</td>
          </tr>`).join('')}
          <tr class="total"><td colspan="6">Total</td><td class="num">${total.toLocaleString('en-IN')}</td><td></td></tr>
        </tbody>
      </table>
      </body></html>`;
    const w = window.open('', '_blank');
    w.document.write(html);
    w.document.close();
    w.print();
  };

  return (
    <>
      <div className="page-header">
        <h2>Office Expenses</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="secondary" onClick={printSheet}>🖨 Print</button>
          <button className="secondary" onClick={exportCSV}>⬇ Excel</button>
          {canWrite && (
            <button onClick={() => setShowForm((v) => !v)}>{showForm ? 'Cancel' : '+ Add Expense'}</button>
          )}
        </div>
      </div>

      {err && <div className="err">{err}</div>}

      {showForm && canWrite && (
        <div className="card">
          <h3>New Expense</h3>
          <form onSubmit={save}>
            <div className="form">
              <div>
                <label>Category</label>
                <select value={f.category} onChange={set('category')}>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label>Description</label>
                <input value={f.description} onChange={set('description')} required />
              </div>
              <div>
                <label>Amount (₹)</label>
                <input type="number" value={f.amount} onChange={set('amount')} required min={1} />
              </div>
              <div>
                <label>Date</label>
                <input type="date" value={f.date} onChange={set('date')} required />
              </div>
              <div>
                <label>Paid By</label>
                <input value={f.paidBy} onChange={set('paidBy')} placeholder="Name / account" />
              </div>
              <div>
                <label>Reference / Voucher No.</label>
                <input value={f.reference} onChange={set('reference')} />
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Expense'}</button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="card" style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 4 }}>
        <div>
          <label style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>To</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div>
          <label style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>Category</label>
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">All</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <button onClick={load}>Apply</button>
        <span className="muted" style={{ marginLeft: 'auto', fontSize: 13 }}>
          {rows.length} entries · Total: <strong>{inr(total)}</strong>
        </span>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Exp No.</th>
                <th>Date</th>
                <th>Category</th>
                <th>Description</th>
                <th>Paid By</th>
                <th>Reference</th>
                <th className="num">Amount</th>
                <th>Added By</th>
                {canDelete && <th></th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id}>
                  <td className="muted">{r.expenseNo}</td>
                  <td>{fmtDate(r.date)}</td>
                  <td><span className="badge">{r.category}</span></td>
                  <td>{r.description}</td>
                  <td>{r.paidBy || <span className="muted">—</span>}</td>
                  <td>{r.reference || <span className="muted">—</span>}</td>
                  <td className="num"><strong>{inr(r.amount)}</strong></td>
                  <td className="muted">{r.addedBy?.name || '—'}</td>
                  {canDelete && (
                    <td>
                      <button className="danger" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => del(r._id)}>
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {!rows.length && (
                <tr><td colSpan={9}>
                  <div className="empty"><div className="empty-icon">🧾</div><p>No expenses found</p></div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
