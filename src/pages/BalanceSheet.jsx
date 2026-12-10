import React, { useEffect, useState } from 'react';
import api, { errMsg, inr, fmtDate } from '../api.js';

const today = () => new Date().toISOString().slice(0, 10);

const Row = ({ label, value, bold, color, indent }) => (
  <tr style={bold ? { fontWeight: 700 } : {}}>
    <td style={indent ? { paddingLeft: 28 } : {}}>{label}</td>
    <td className="num" style={{ color }}>{typeof value === 'number' ? inr(value) : value}</td>
  </tr>
);

const Section = ({ title, children }) => (
  <div className="card" style={{ padding: 0 }}>
    <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border, #e2e8f0)', fontWeight: 700 }}>
      {title}
    </div>
    <table><tbody>{children}</tbody></table>
  </div>
);

export default function BalanceSheet() {
  const [asOf, setAsOf] = useState(today());
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const load = () => {
    setLoading(true); setErr('');
    api.get('/reports/balance-sheet', { params: { to: asOf } })
      .then((r) => setD(r.data))
      .catch((e) => setErr(errMsg(e)))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  return (
    <>
      <div className="page-header">
        <h2>Balance Sheet</h2>
        {d && <span className="muted" style={{ fontSize: 13 }}>As of {fmtDate(d.asOf)}</span>}
      </div>

      <div className="card" style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 20 }}>
        <div>
          <label style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>As of Date</label>
          <input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
        </div>
        <button onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Apply'}</button>
      </div>

      {err && <div className="err">{err}</div>}

      {d && (
        <div className="grid g2" style={{ alignItems: 'start' }}>
          {/* Assets */}
          <Section title="Assets">
            <Row label="Loan Book (Net Receivables)" value={d.assets.loanBook} indent />
            <Row label="Accrued Interest Receivable" value={d.assets.accruedInterestReceivable} indent />
            <Row label="Accrued Penalty Receivable" value={d.assets.accruedPenaltyReceivable} indent />
            <Row label="Cash & Equivalents (Period)" value={d.assets.cashAndEquivalents} indent />
            <Row label="Total Assets" value={d.assets.totalAssets} bold color="var(--primary, #3182ce)" />
          </Section>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Liabilities */}
            <Section title="Liabilities">
              <Row label="Borrowings (Funds Deployed)" value={d.liabilities.borrowings} indent />
              <Row label="Total Liabilities" value={d.liabilities.totalLiabilities} bold />
            </Section>

            {/* Equity */}
            <Section title="Equity / Net Worth">
              <Row
                label="Equity (Assets − Liabilities)"
                value={d.equity}
                bold
                color={d.equity >= 0 ? 'var(--success, #38a169)' : 'var(--danger, #e53e3e)'}
              />
            </Section>

            {/* Memo */}
            <Section title="Memo">
              <Row label="Active Loans" value={d.memo.activeLoans} />
              <Row label="Closed Loans" value={d.memo.closedLoans} />
              <Row label="Foreclosed Loans" value={d.memo.foreclosedLoans} />
              <Row label="Total Ever Disbursed" value={d.memo.totalDisbursed} />
            </Section>
          </div>
        </div>
      )}
    </>
  );
}
