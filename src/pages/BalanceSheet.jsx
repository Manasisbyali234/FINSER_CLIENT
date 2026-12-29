import React, { useEffect, useState, useRef } from 'react';
import api, { errMsg, inr, fmtDate } from '../api.js';

const today = () => new Date().toISOString().slice(0, 10);
const COMPANY = 'YOGI FINSERVE HEAD OFFICE';

/* ── format number with 2 decimal places, comma-separated ── */
const fmt = (n) => {
  if (n == null) return '';
  const abs = Math.abs(n);
  const str = abs.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return n < 0 ? `-${str}` : str;
};

/* ── print styles ── */
const PRINT_CSS = `
/* neutralise global td padding inside the BS report */
.bs-print-root table td,
.bs-print-root table th {
  padding: 2px 4px !important;
}

@media print {
  body * { visibility: hidden !important; }
  .bs-print-root, .bs-print-root * { visibility: visible !important; }
  .bs-no-print { display: none !important; }
  .bs-print-root {
    position: fixed !important;
    inset: 0 !important;
    background: #fff !important;
    padding: 10mm 14mm !important;
    font-family: 'Courier New', Courier, monospace !important;
    box-sizing: border-box !important;
  }
  @page { size: A4 landscape; margin: 0; }
  .bs-report-table { page-break-inside: avoid; }
}
`;

function useInjectStyle(css) {
  useEffect(() => {
    const el = document.createElement('style');
    el.textContent = css;
    document.head.appendChild(el);
    return () => document.head.removeChild(el);
  }, []);
}

/* ─────────────────────────────────────────────
   Build liability groups from API data
───────────────────────────────────────────── */
function buildLiabilityGroups(d) {
  const groups = [];

  groups.push({
    code: '301',
    name: 'PAIDUP CAPITAL',
    ledgers: [],
    total: 0,
  });

  groups.push({
    code: '353',
    name: 'OTHER LIABILITIES',
    ledgers: [
      { name: 'Funds Deployed (Borrowings)', amount: d.liabilities.borrowings },
    ],
    total: d.liabilities.borrowings,
  });

  groups.push({
    code: '361',
    name: 'NET OWN FUNDS',
    ledgers: [
      { name: 'Equity (Net Worth)', amount: d.equity },
    ],
    total: d.equity,
  });

  groups.push({
    code: '362',
    name: 'DEPOSIT SUSPENSE',
    ledgers: [],
    total: 0,
  });

  groups.push({
    code: '364',
    name: 'CURRENT LIABILITIES',
    ledgers: [],
    total: 0,
  });

  groups.push({
    code: '365',
    name: 'PROVISIONS',
    ledgers: [],
    total: 0,
  });

  return groups;
}

/* ─────────────────────────────────────────────
   Build asset groups from API data
───────────────────────────────────────────── */
function buildAssetGroups(d) {
  const groups = [];

  groups.push({
    code: '475',
    name: "COMPANY'S ASSETS",
    ledgers: [],
    total: 0,
  });

  groups.push({
    code: '476',
    name: 'CASH IN HAND',
    ledgers: [
      { name: 'Cash & Equivalents (Period)', amount: d.assets.cashAndEquivalents },
    ],
    total: d.assets.cashAndEquivalents,
  });

  groups.push({
    code: '477',
    name: 'CASH AT BANK',
    ledgers: [],
    total: 0,
  });

  groups.push({
    code: '483',
    name: 'CURRENT ASSETS',
    ledgers: [
      { name: 'Accrued Interest Receivable', amount: d.assets.accruedInterestReceivable },
      { name: 'Accrued Penalty Receivable', amount: d.assets.accruedPenaltyReceivable },
    ],
    total: d.assets.accruedInterestReceivable + d.assets.accruedPenaltyReceivable,
  });

  groups.push({
    code: '486',
    name: 'LOANS & ADVANCES',
    ledgers: [
      { name: 'Loan Book (Net Receivables)', amount: d.assets.loanBook },
    ],
    total: d.assets.loanBook,
  });

  return groups;
}

/* ─────────────────────────────────────────────
   Styles (inline, no class changes to app)
───────────────────────────────────────────── */
const S = {
  root: {
    fontFamily: "'Courier New', Courier, monospace",
    fontSize: 12,
    color: 'var(--ink)',
    background: '#fff',
    padding: '16px 20px',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
    boxShadow: 'var(--shadow)',
    boxSizing: 'border-box',
    width: '100%',
  },
  headerMeta: {
    display: 'grid',
    gridTemplateColumns: '1fr auto 1fr',
    alignItems: 'flex-start',
    fontSize: 11,
    marginBottom: 4,
  },
  headerLeft: { textAlign: 'left' },
  headerRight: { textAlign: 'right' },
  companyBlock: {
    textAlign: 'center',
    marginBottom: 2,
  },
  companyName: {
    fontWeight: 700,
    fontSize: 14,
    letterSpacing: '1px',
    textTransform: 'uppercase',
  },
  reportTitle: {
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: '.5px',
    marginTop: 2,
  },
  hrThick: {
    border: 'none',
    borderTop: '2px solid var(--ink)',
    margin: '6px 0',
  },
  hrThin: {
    border: 'none',
    borderTop: '1px solid var(--ink)',
    margin: '3px 0',
  },
  hrDouble: {
    borderTop: '3px double var(--ink)',
    margin: '4px 0',
  },
  twoCol: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 0,
    width: '100%',
    alignItems: 'start',
  },
  leftPane: {
    borderRight: '1px solid var(--ink)',
    paddingRight: 18,
    boxSizing: 'border-box',
    minWidth: 0,
  },
  rightPane: {
    paddingLeft: 18,
    boxSizing: 'border-box',
    minWidth: 0,
  },
  /* fixed-layout table; code=36px, amount=145px, name=auto */
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    tableLayout: 'fixed',
    boxSizing: 'border-box',
  },
  tdCode: {
    width: 36,
    color: 'var(--muted)',
    fontWeight: 400,
    fontSize: 11,
    verticalAlign: 'baseline',
    whiteSpace: 'nowrap',
    padding: '2px 4px 2px 0',
  },
  tdName: {
    verticalAlign: 'baseline',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    padding: '2px 4px',
  },
  tdAmt: {
    width: 145,
    textAlign: 'right',
    verticalAlign: 'baseline',
    whiteSpace: 'nowrap',
    fontVariantNumeric: 'tabular-nums',
    padding: '2px 0',
  },
  /* heading row */
  thName: {
    fontWeight: 700,
    fontSize: 12,
    letterSpacing: '1px',
    textTransform: 'uppercase',
    borderBottom: '1px solid var(--ink)',
    padding: '0 4px 4px 0',
    verticalAlign: 'bottom',
  },
  thAmt: {
    width: 145,
    fontWeight: 700,
    fontSize: 12,
    letterSpacing: '1px',
    textTransform: 'uppercase',
    textAlign: 'right',
    borderBottom: '1px solid var(--ink)',
    padding: '0 0 4px 0',
    verticalAlign: 'bottom',
    whiteSpace: 'nowrap',
  },
  /* group header row */
  trGroup: {
    fontWeight: 700,
    fontSize: 12,
  },
  /* ledger row */
  trLedger: {
    fontSize: 11,
  },
  tdLedgerName: {
    paddingLeft: 16,
    paddingTop: 2,
    paddingBottom: 2,
    paddingRight: 4,
    verticalAlign: 'baseline',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  /* separator row */
  trSep: {
    height: 1,
  },
  tdSepFull: {
    borderBottom: '1px dashed #ccc',
    padding: 0,
    height: 1,
  },
  /* net profit row */
  trNetProfit: {
    fontWeight: 700,
    fontSize: 12,
    borderTop: '1px solid var(--ink)',
  },
  tdNetProfitTop: {
    paddingTop: 6,
  },
  /* total row */
  trTotal: {
    fontWeight: 700,
    fontSize: 12,
  },
  tdTotalAmt: {
    width: 145,
    textAlign: 'right',
    fontWeight: 700,
    whiteSpace: 'nowrap',
    fontVariantNumeric: 'tabular-nums',
    verticalAlign: 'baseline',
    padding: '2px 0',
  },
};

/* ─────────────────────────────────────────────
   Side panel renderer
───────────────────────────────────────────── */
function SidePanel({ heading, groups, netProfit, grandTotal }) {
  return (
    <table style={S.table}>
      <colgroup>
        <col style={{ width: 36 }} />
        <col />
        <col style={{ width: 145 }} />
      </colgroup>
      <thead>
        <tr>
          <th style={{ ...S.thName, width: 36, padding: '0 4px 4px 0' }} />
          <th style={S.thName}>{heading}</th>
          <th style={S.thAmt}>Amount</th>
        </tr>
      </thead>
      <tbody>
        {groups.map((g) => (
          <React.Fragment key={g.code}>
            {/* group header row */}
            <tr style={S.trGroup}>
              <td style={S.tdCode}>{g.code}</td>
              <td style={S.tdName}>{g.name}</td>
              <td style={S.tdAmt}>{g.total !== 0 ? fmt(g.total) : ''}</td>
            </tr>

            {/* ledger rows */}
            {g.ledgers.map((l, i) => (
              <tr key={i} style={S.trLedger}>
                <td />
                <td style={S.tdLedgerName}>{l.name}</td>
                <td style={S.tdAmt}>{fmt(l.amount)}</td>
              </tr>
            ))}

            {/* thin separator after each group */}
            <tr style={S.trSep}>
              <td colSpan={3} style={S.tdSepFull} />
            </tr>
          </React.Fragment>
        ))}

        {/* NET PROFIT (liabilities side only) */}
        {netProfit != null && (
          <tr style={S.trNetProfit}>
            <td style={S.tdNetProfitTop} />
            <td style={{ ...S.tdName, ...S.tdNetProfitTop }}>NET PROFIT</td>
            <td style={{ ...S.tdAmt, ...S.tdNetProfitTop }}>{fmt(netProfit)}</td>
          </tr>
        )}

        {/* double rule */}
        <tr>
          <td colSpan={3} style={{ padding: 0 }}>
            <hr style={S.hrDouble} />
          </td>
        </tr>

        {/* grand total */}
        <tr style={S.trTotal}>
          <td />
          <td style={S.tdName}>TOTAL {heading}</td>
          <td style={S.tdTotalAmt}>{fmt(grandTotal)}</td>
        </tr>

        {/* double rule below total */}
        <tr>
          <td colSpan={3} style={{ padding: 0 }}>
            <hr style={S.hrDouble} />
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/* ─────────────────────────────────────────────
   Main component
───────────────────────────────────────────── */
export default function BalanceSheet() {
  useInjectStyle(PRINT_CSS);

  const [asOf, setAsOf] = useState(today());
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [zoom, setZoom] = useState(1);

  const load = () => {
    setLoading(true); setErr('');
    api.get('/reports/balance-sheet', { params: { to: asOf } })
      .then((r) => setD(r.data))
      .catch((e) => setErr(errMsg(e)))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const reportDate = d ? fmtDate(d.asOf) : fmtDate(asOf);

  /* derive P&L net profit from equity as proxy (no separate P&L endpoint called here) */
  const netProfit = d ? d.equity : 0;

  const liabGroups = d ? buildLiabilityGroups(d) : [];
  const assetGroups = d ? buildAssetGroups(d) : [];

  const totalLiab = d
    ? liabGroups.reduce((s, g) => s + g.total, 0) + (netProfit || 0)
    : 0;
  const totalAssets = d ? d.assets.totalAssets : 0;

  return (
    <>
      {/* ── toolbar (hidden on print) ── */}
      <div className="bs-no-print">
        <div className="page-header">
          <h2>Balance Sheet</h2>
          {d && <span className="muted" style={{ fontSize: 13 }}>As of {fmtDate(d.asOf)}</span>}
        </div>

        {/* date filter */}
        <div className="card" style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 16 }}>
          <div>
            <label style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>As of Date</label>
            <input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} style={{ width: 160 }} />
          </div>
          <button onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Apply'}</button>
        </div>

        {/* report toolbar */}
        {d && (
          <div className="card" style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 16, padding: '10px 16px' }}>
            <button onClick={() => window.print()} style={{ gap: 6 }}>
              🖨 Print
            </button>
            <button className="secondary" onClick={() => setZoom((z) => Math.min(z + 0.1, 2))} title="Zoom In">
              🔍+
            </button>
            <button className="secondary" onClick={() => setZoom((z) => Math.max(z - 0.1, 0.5))} title="Zoom Out">
              🔍−
            </button>
            <button className="secondary" onClick={() => setZoom(1)} title="Reset Zoom">
              Reset
            </button>
            <button className="secondary" style={{ marginLeft: 'auto' }} onClick={() => setD(null)}>
              ✕ Close
            </button>
          </div>
        )}

        {err && <div className="err">{err}</div>}
      </div>

      {/* ── printable report ── */}
      {d && (
        <div
          className="bs-print-root"
          style={{
            ...S.root,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
            width: zoom !== 1 ? `${100 / zoom}%` : undefined,
          }}
        >
          {/* header meta row */}
          <div style={S.headerMeta}>
            <span style={S.headerLeft}>Date: {reportDate}</span>
            <div style={S.companyBlock}>
              <div style={S.companyName}>{COMPANY}</div>
              <div style={S.reportTitle}>BALANCE SHEET AS ON: {reportDate}</div>
            </div>
            <span style={S.headerRight}>Page: 1</span>
          </div>

          <hr style={S.hrThick} />
          <hr style={S.hrThin} />

          {/* two-column body */}
          <div style={S.twoCol}>
            {/* LEFT – LIABILITIES */}
            <div style={S.leftPane}>
              <SidePanel
                heading="LIABILITIES"
                groups={liabGroups}
                netProfit={netProfit}
                grandTotal={totalLiab}
              />
            </div>

            {/* RIGHT – ASSETS */}
            <div style={S.rightPane}>
              <SidePanel
                heading="ASSETS"
                groups={assetGroups}
                netProfit={null}
                grandTotal={totalAssets}
              />
            </div>
          </div>

          {/* memo */}
          <div style={{ marginTop: 14, borderTop: '1px solid var(--line)', paddingTop: 8, fontSize: 11, color: 'var(--muted)' }}>
            <strong style={{ textTransform: 'uppercase', letterSpacing: '.5px' }}>Memo:</strong>
            {' '}Active Loans: {d.memo.activeLoans} &nbsp;|&nbsp;
            Closed: {d.memo.closedLoans} &nbsp;|&nbsp;
            Foreclosed: {d.memo.foreclosedLoans} &nbsp;|&nbsp;
            Total Ever Disbursed: {inr(d.memo.totalDisbursed)}
          </div>
        </div>
      )}
    </>
  );
}
