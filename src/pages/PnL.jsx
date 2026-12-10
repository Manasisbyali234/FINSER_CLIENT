import React, { useEffect, useState } from 'react';
import api, { errMsg, inr } from '../api.js';

const today = () => new Date().toISOString().slice(0, 10);
const monthStart = () => { const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10); };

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
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(today());
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const load = () => {
    setLoading(true); setErr('');
    api.get('/reports/pnl', { params: { from, to } })
      .then((r) => setD(r.data))
      .catch((e) => setErr(errMsg(e)))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  return (
    <>
      <div className="page-header"><h2>Profit & Loss Statement</h2></div>

      <div className="card" style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 20 }}>
        <div>
          <label style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>To</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <button onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Apply'}</button>
      </div>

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
