import React, { useEffect, useState } from 'react';
import api, { errMsg, inr } from '../api.js';

const CATEGORIES = ['SALARY','RENT','UTILITIES','TRAVEL','MARKETING','LEGAL','MAINTENANCE','STATIONERY','OTHER'];

function AddExpenseModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ category: 'SALARY', description: '', amount: '', date: new Date().toISOString().slice(0,10), paidBy: '', reference: '' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const submit = async (e) => {
    e.preventDefault(); setSaving(true); setErr('');
    try {
      await api.post('/expenses', { ...form, amount: Number(form.amount) });
      onSaved();
    } catch (ex) { setErr(errMsg(ex)); }
    finally { setSaving(false); }
  };
  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.4)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 }}>
      <div className="card" style={{ width:620, padding:24 }}>
        <h3 style={{ marginBottom:16 }}>Add Expense</h3>
        {err && <div className="err" style={{ marginBottom:10 }}>{err}</div>}
        <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:10 }}>
          <select value={form.category} onChange={e => set('category', e.target.value)} required>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
          <input placeholder="Description *" value={form.description} onChange={e => set('description', e.target.value)} required />
          <input type="number" placeholder="Amount *" value={form.amount} onChange={e => set('amount', e.target.value)} min={1} required />
          <input type="date" value={form.date} onChange={e => set('date', e.target.value)} required />
          <input placeholder="Paid By" value={form.paidBy} onChange={e => set('paidBy', e.target.value)} />
          <input placeholder="Reference" value={form.reference} onChange={e => set('reference', e.target.value)} />
          <div style={{ display:'flex', gap:8, justifyContent:'flex-end', marginTop:4 }}>
            <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

const today = () => new Date().toISOString().slice(0, 10);

// Indian financial year: Apr 1 – Mar 31
function fyOptions() {
  const now = new Date();
  const curYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return Array.from({ length: 5 }, (_, i) => {
    const y = curYear - i;
    return { label: `FY ${y}-${String(y + 1).slice(2)}`, from: `${y}-04-01`, to: `${y + 1}-03-31` };
  });
}
const FY_OPTIONS = fyOptions();

const Row = ({ label, value, bold, color, indent, isCount }) => (
  <tr style={bold ? { fontWeight: 700 } : {}}>
    <td style={indent ? { paddingLeft: 28, color: '#718096', fontSize: 13 } : {}}>{label}</td>
    <td className="num" style={{ color }}>{isCount ? value : inr(value)}</td>
  </tr>
);

const Card = ({ title, children }) => (
  <div className="card" style={{ padding: 0 }}>
    <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border,#e2e8f0)', fontWeight: 700 }}>{title}</div>
    <table><tbody>{children}</tbody></table>
  </div>
);

export default function PnL() {
  const [fy, setFy] = useState(FY_OPTIONS[0].label);
  const [from, setFrom] = useState(FY_OPTIONS[0].from);
  const [to, setTo] = useState(today());
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const load = () => {
    setLoading(true); setErr('');
    api.get('/reports/pnl', { params: { from, to } })
      .then((r) => setD(r.data))
      .catch((e) => setErr(errMsg(e)))
      .finally(() => setLoading(false));
  };

  const handleFyChange = (label) => {
    setFy(label);
    const opt = FY_OPTIONS.find(o => o.label === label);
    if (opt) { setFrom(opt.from); setTo(opt.to); }
  };

  useEffect(load, []);

  const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '';

  return (
    <>
      <div className="page-header">
        <h2>Profit & Loss Statement</h2>
        <button onClick={() => setShowAdd(true)}>+ Add Expense</button>
      </div>
      {showAdd && <AddExpenseModal onClose={() => setShowAdd(false)} onSaved={() => { setShowAdd(false); load(); }} />}

      <div className="card" style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 20 }}>
        <div>
          <label style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>Financial Year</label>
          <select value={fy} onChange={e => handleFyChange(e.target.value)} style={{ minWidth: 140 }}>
            {FY_OPTIONS.map(o => <option key={o.label}>{o.label}</option>)}
            <option value="custom">Custom Range</option>
          </select>
        </div>
        <div>
          <label style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>From</label>
          <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setFy('custom'); }} />
        </div>
        <div>
          <label style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>To</label>
          <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setFy('custom'); }} />
        </div>
        <button onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Apply'}</button>
      </div>

      {d && (
        <div style={{ marginBottom: 16, padding: '8px 16px', background: 'var(--bg-subtle,#f7fafc)', borderRadius: 6, fontSize: 13, color: '#4a5568' }}>
          Period: <strong>{fmtDate(d.period?.from)}</strong> — <strong>{fmtDate(d.period?.to)}</strong>
        </div>
      )}

      {err && <div className="err">{err}</div>}

      {d && (
        <div className="grid g2" style={{ alignItems: 'start' }}>
          {/* Income */}
          <Card title="Income">
            <Row label="Interest Income" value={d.income.interestIncome} />
            <Row label="Penalty / Penal Interest" value={d.income.penaltyIncome} />
            <Row label="Bounce Charge Income" value={d.income.bounceChargeIncome} />
            <Row label="Total Income" value={d.income.totalIncome} bold color="var(--primary,#3182ce)" />
          </Card>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Expenses */}
            <Card title="Expenses">
              <Row label="Cost of Funds (8% p.a.)" value={d.expenses.costOfFunds} />
              {Object.entries(d.expenses.officeExpenses || {}).map(([cat, amt]) => (
                <Row key={cat} label={cat.replace(/_/g, ' ')} value={amt} indent />
              ))}
              <Row label="Total Office Expenses" value={d.expenses.totalOfficeExpenses} />
              <Row label="Total Expenses" value={d.expenses.totalExpenses} bold />
            </Card>

            {/* Net */}
            <Card title="Net Profit / (Loss)">
              <Row
                label="Net Profit / (Loss)"
                value={d.netProfit}
                bold
                color={d.netProfit >= 0 ? 'var(--success,#38a169)' : 'var(--danger,#e53e3e)'}
              />
            </Card>

            {/* Memo */}
            <Card title="Memo">
              <Row label="Principal Disbursed" value={d.memo.totalDisbursed} />
              <Row label="Principal Collected" value={d.memo.principalCollected} />
              <Row label="Receipts Count" value={d.memo.paymentsCount} isCount />
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
