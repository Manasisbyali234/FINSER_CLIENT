import React, { useState, useEffect, useRef } from 'react';
import api, { errMsg, inr, fmtDate } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

const can = (user, ...roles) => roles.includes(user?.role);

export default function VehicleStatement() {
  const { user } = useAuth();
  const canWrite = can(user, 'HEAD_OFFICE', 'BRANCH_MANAGER', 'ACCOUNTS_EXECUTIVE');

  const [vehicles, setVehicles] = useState([]);
  const [selected, setSelected] = useState('');
  const [newVehicle, setNewVehicle] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ date: '', description: '', debit: '', credit: '', reference: '' });
  const [saving, setSaving] = useState(false);
  const tableRef = useRef(null);

  useEffect(() => { loadVehicles(); }, []);

  const loadVehicles = async () => {
    try { const { data } = await api.get('/vehicle-statements/vehicles'); setVehicles(data); }
    catch (x) { setErr(errMsg(x)); }
  };

  const loadStatement = async (name, f, t) => {
    if (!name) return;
    setLoading(true); setErr(''); setData(null);
    try {
      const params = {};
      if (f) params.from = f;
      if (t) params.to = t;
      const { data } = await api.get(`/vehicle-statements/statement/${encodeURIComponent(name)}`, { params });
      setData(data);
    } catch (x) { setErr(errMsg(x)); }
    finally { setLoading(false); }
  };

  const handleSelect = (name) => { setSelected(name); loadStatement(name, from, to); };
  const handleFilter = () => {
    if (from && to && from > to) return setErr('"From" date cannot be after "To" date');
    setErr('');
    loadStatement(selected, from, to);
  };

  const handleAddVehicle = () => {
    const v = newVehicle.trim();
    if (!v) return;
    if (!vehicles.includes(v)) setVehicles((prev) => [...prev, v].sort());
    setSelected(v); setNewVehicle(''); loadStatement(v, from, to);
  };

  const handleSave = async () => {
    if (!form.date || !form.description) return setErr('Date and description are required');
    if (!form.debit && !form.credit) return setErr('Enter debit or credit amount');
    setSaving(true); setErr('');
    try {
      await api.post('/vehicle-statements', { vehicleName: selected, ...form });
      setForm({ date: '', description: '', debit: '', credit: '', reference: '' });
      setShowForm(false);
      await loadVehicles();
      await loadStatement(selected, from, to);
    } catch (x) { setErr(errMsg(x)); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    try {
      await api.delete(`/vehicle-statements/${id}`);
      await loadStatement(selected, from, to);
    } catch (x) { setErr(errMsg(x)); }
  };

  const exportPDF = () => {
    if (!data) return;
    const win = window.open('', '_blank');
    const rows = data.entries.map((e) => `
      <tr>
        <td>${fmtDate(e.date)}</td>
        <td>${e.description}${e.reference ? ` <small>(${e.reference})</small>` : ''}</td>
        <td style="text-align:right;color:#dc2626">${e.debit > 0 ? fmt(e.debit) : ''}</td>
        <td style="text-align:right;color:#059669">${e.credit > 0 ? fmt(e.credit) : ''}</td>
        <td style="text-align:right;font-weight:600">${fmt(e.balance)}</td>
      </tr>`).join('');
    const s = data.summary;
    win.document.write(`<!DOCTYPE html><html><head><title>${data.vehicleName} Statement</title>
    <style>body{font-family:Arial,sans-serif;padding:24px;font-size:13px}
    h2{margin-bottom:4px}p{color:#666;margin-bottom:16px}
    table{width:100%;border-collapse:collapse}
    th{background:#1e3a5f;color:#fff;padding:8px 10px;text-align:left;font-size:11px;text-transform:uppercase}
    td{padding:7px 10px;border-bottom:1px solid #e5e7eb}
    .summary{display:flex;gap:24px;margin-bottom:16px;background:#f0f2f7;padding:12px 16px;border-radius:8px}
    .summary div{font-size:12px}.summary strong{display:block;font-size:15px}
    @media print{button{display:none}}</style></head><body>
    <h2>Vehicle Statement — ${data.vehicleName}</h2>
    <p>${from ? `From: ${from}` : ''} ${to ? `To: ${to}` : ''}</p>
    <div class="summary">
      <div><span>Opening Balance</span><strong>₹0.00</strong></div>
      <div><span>Total Debit</span><strong style="color:#dc2626">${fmt(s.totalDebit)}</strong></div>
      <div><span>Total Credit</span><strong style="color:#059669">${fmt(s.totalCredit)}</strong></div>
      <div><span>Closing Balance</span><strong>${fmt(s.closingBalance)}</strong></div>
    </div>
    <table><thead><tr><th>Date</th><th>Description</th><th style="text-align:right">Debit (₹)</th><th style="text-align:right">Credit (₹)</th><th style="text-align:right">Balance (₹)</th></tr></thead>
    <tbody>${rows}</tbody></table>
    <script>window.print();</script></body></html>`);
    win.document.close();
  };

  const fmt = (n) => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const exportExcel = () => {
    if (!data) return;
    const s = data.summary;
    const header = ['Date', 'Description', 'Reference', 'Debit (₹)', 'Credit (₹)', 'Balance (₹)'];
    const rows = data.entries.map((e) => [
      fmtDate(e.date), e.description, e.reference || '',
      e.debit || 0, e.credit || 0, e.balance,
    ]);
    const summary = [
      [], ['', '', 'Opening Balance', '', '', 0],
      ['', '', 'Total Debit', '', '', s.totalDebit],
      ['', '', 'Total Credit', '', '', s.totalCredit],
      ['', '', 'Closing Balance', '', '', s.closingBalance],
    ];
    const csv = [header, ...rows, ...summary]
      .map((r) => r.map((c) => `"${c}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${data.vehicleName}_statement.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="page-header">
        <h2>Vehicle Debit &amp; Credit Statement</h2>
      </div>

      {err && <div className="err">{err}</div>}

      {/* Vehicle selector */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 200px', maxWidth: 280 }}>
            <label>Select Vehicle</label>
            <select value={selected} onChange={(e) => handleSelect(e.target.value)}>
              <option value="">— Choose vehicle —</option>
              {vehicles.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          {canWrite && (
            <>
              <div style={{ flex: '1 1 180px', maxWidth: 240 }}>
                <label>Add New Vehicle</label>
                <input
                  value={newVehicle}
                  onChange={(e) => setNewVehicle(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddVehicle()}
                  placeholder="e.g. SBL, MH12AB1234"
                />
              </div>
              <button className="secondary" onClick={handleAddVehicle} disabled={!newVehicle.trim()}>Add Vehicle</button>
            </>
          )}
        </div>
      </div>

      {/* Date filter */}
      {selected && (
        <div className="filter-bar" style={{ marginBottom: 16 }}>
          <div>
            <label style={{ fontSize: 11, marginBottom: 3 }}>From</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={{ width: 150 }} />
          </div>
          <div>
            <label style={{ fontSize: 11, marginBottom: 3 }}>To</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} style={{ width: 150 }} />
          </div>
          <button onClick={handleFilter} style={{ alignSelf: 'flex-end' }}>Apply Filter</button>
          {(from || to) && (
            <button className="secondary" style={{ alignSelf: 'flex-end' }} onClick={() => { setFrom(''); setTo(''); loadStatement(selected, '', ''); }}>
              Clear
            </button>
          )}
          {data && (
            <>
              <button className="secondary" style={{ alignSelf: 'flex-end', marginLeft: 'auto' }} onClick={exportPDF}>⬇ PDF</button>
              <button className="secondary" style={{ alignSelf: 'flex-end' }} onClick={exportExcel}>⬇ Excel</button>
              {canWrite && (
                <button style={{ alignSelf: 'flex-end' }} onClick={() => setShowForm((v) => !v)}>
                  {showForm ? '✕ Cancel' : '+ Add Transaction'}
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* Add transaction form */}
      {showForm && selected && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3 style={{ marginBottom: 14 }}>New Transaction — {selected}</h3>
          <div className="form">
            <div>
              <label>Date *</label>
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <label>Description / Particulars *</label>
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. Fuel expense, Insurance premium" />
            </div>
            <div>
              <label>Debit Amount (₹)</label>
              <input type="number" min="0" value={form.debit} onChange={(e) => setForm({ ...form, debit: e.target.value, credit: '' })} placeholder="0.00" />
            </div>
            <div>
              <label>Credit Amount (₹)</label>
              <input type="number" min="0" value={form.credit} onChange={(e) => setForm({ ...form, credit: e.target.value, debit: '' })} placeholder="0.00" />
            </div>
            <div>
              <label>Reference / Voucher No.</label>
              <input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="Optional" />
            </div>
          </div>
          <div className="row" style={{ marginTop: 14 }}>
            <button onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save Transaction'}</button>
            <button className="secondary" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {loading && <div className="loading"><div className="spinner" />Loading statement…</div>}

      {data && (
        <>
          {/* Summary bar */}
          <div className="grid g4" style={{ marginBottom: 16 }}>
            {[
              { l: 'Opening Balance', v: 0, c: 'var(--ink)' },
              { l: 'Total Debit', v: data.summary.totalDebit, c: 'var(--bad)' },
              { l: 'Total Credit', v: data.summary.totalCredit, c: 'var(--ok)' },
              { l: 'Closing Balance', v: data.summary.closingBalance, c: data.summary.closingBalance >= 0 ? 'var(--ok)' : 'var(--bad)' },
            ].map(({ l, v, c }) => (
              <div key={l} className="card stat">
                <div className="l">{l}</div>
                <div className="v" style={{ color: c }}>{inr(v)}</div>
              </div>
            ))}
          </div>

          {/* Statement table */}
          <div ref={tableRef} className="card" style={{ padding: 0 }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--line)', fontWeight: 700, fontSize: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>📋 {data.vehicleName} — Account Statement</span>
              <span className="muted" style={{ fontSize: 12, fontWeight: 400 }}>{data.entries.length} transaction{data.entries.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Date</th>
                    <th>Description / Particulars</th>
                    <th>Reference</th>
                    <th className="num" style={{ color: 'var(--bad)' }}>Debit (₹)</th>
                    <th className="num" style={{ color: 'var(--ok)' }}>Credit (₹)</th>
                    <th className="num">Balance (₹)</th>
                    {canWrite && <th></th>}
                  </tr>
                </thead>
                <tbody>
                  {/* Opening balance row */}
                  <tr style={{ background: '#f8faff', fontStyle: 'italic' }}>
                    <td className="muted">—</td>
                    <td className="muted">—</td>
                    <td><strong>Opening Balance</strong></td>
                    <td>—</td>
                    <td className="num">—</td>
                    <td className="num">—</td>
                    <td className="num" style={{ fontWeight: 700 }}>{inr(0)}</td>
                    {canWrite && <td></td>}
                  </tr>

                  {data.entries.length === 0 && (
                    <tr><td colSpan={canWrite ? 8 : 7}>
                      <div className="empty"><div className="empty-icon">📒</div><p>No transactions found</p></div>
                    </td></tr>
                  )}

                  {data.entries.map((e, i) => (
                    <tr key={e._id}>
                      <td className="muted" style={{ fontSize: 12 }}>{i + 1}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(e.date)}</td>
                      <td>{e.description}</td>
                      <td className="muted" style={{ fontSize: 12 }}>{e.reference || '—'}</td>
                      <td className="num" style={{ color: e.debit > 0 ? 'var(--bad)' : undefined, fontWeight: e.debit > 0 ? 600 : undefined }}>
                        {e.debit > 0 ? inr(e.debit) : '—'}
                      </td>
                      <td className="num" style={{ color: e.credit > 0 ? 'var(--ok)' : undefined, fontWeight: e.credit > 0 ? 600 : undefined }}>
                        {e.credit > 0 ? inr(e.credit) : '—'}
                      </td>
                      <td className="num" style={{ fontWeight: 700, color: e.balance < 0 ? 'var(--bad)' : 'var(--ink)' }}>
                        {inr(e.balance)}
                      </td>
                      {canWrite && (
                        <td>
                          <button className="danger" style={{ padding: '3px 10px', fontSize: 11 }} onClick={() => handleDelete(e._id)}>
                            Delete
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}

                  {/* Closing balance row */}
                  {data.entries.length > 0 && (
                    <tr style={{ background: '#f0f2f7', fontWeight: 700 }}>
                      <td colSpan={4} style={{ textAlign: 'right', paddingRight: 14, fontSize: 13 }}>Closing Balance</td>
                      <td className="num" style={{ color: 'var(--bad)' }}>{inr(data.summary.totalDebit)}</td>
                      <td className="num" style={{ color: 'var(--ok)' }}>{inr(data.summary.totalCredit)}</td>
                      <td className="num" style={{ color: data.summary.closingBalance < 0 ? 'var(--bad)' : 'var(--ok)' }}>
                        {inr(data.summary.closingBalance)}
                      </td>
                      {canWrite && <td></td>}
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {!selected && !loading && (
        <div className="empty">
          <div className="empty-icon">🚗</div>
          <p>Select a vehicle to view its debit &amp; credit statement</p>
        </div>
      )}
    </>
  );
}
