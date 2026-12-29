import React, { useEffect, useState } from 'react';
import api, { errMsg, inr, fmtDate } from '../api.js';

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

// ── Ledger-style two-column report (Expenses | Income) ────────────────────────
const PRINT_STYLE = `
@media print {
  body > * { display: none !important; }
  .pnl-print-root { display: block !important; }
  .pnl-report-wrap { box-shadow: none !important; border: none !important; }
}
.pnl-print-root { display: none; }
`;

function LedgerReport({ d, from, to, companyName = 'Pro Finance Ltd' }) {
  const fmtD = (iso) => iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
  const period = `${fmtD(from)} to ${fmtD(to)}`;

  const expRows = [
    { label: 'Cost of Funds (8% p.a.)', value: d.expenses.costOfFunds },
    ...Object.entries(d.expenses.officeExpenses || {}).map(([cat, amt]) => ({ label: cat.replace(/_/g, ' '), value: amt, indent: true })),
    { label: 'Total Office Expenses', value: d.expenses.totalOfficeExpenses, sub: true },
    { label: 'Total Expenses', value: d.expenses.totalExpenses, bold: true },
  ];

  const incRows = [
    { label: 'Interest Income', value: d.income.interestIncome },
    { label: 'Penalty / Penal Interest', value: d.income.penaltyIncome },
    { label: 'Bounce Charge Income', value: d.income.bounceChargeIncome },
    { label: 'Total Income', value: d.income.totalIncome, bold: true },
  ];

  const maxRows = Math.max(expRows.length, incRows.length);
  const rows = Array.from({ length: maxRows }, (_, i) => ({ exp: expRows[i], inc: incRows[i] }));

  const netProfit = d.netProfit;
  const netColor = netProfit >= 0 ? 'var(--ok,#059669)' : 'var(--bad,#dc2626)';

  const cellStyle = (r, side) => ({
    padding: '5px 8px',
    fontSize: 13,
    color: r?.bold ? 'var(--ink,#111827)' : r?.indent ? 'var(--muted,#6b7280)' : 'var(--ink-2,#374151)',
    fontWeight: r?.bold ? 700 : r?.sub ? 600 : 400,
    paddingLeft: r?.indent ? (side === 'exp' ? 24 : 24) : 8,
    borderBottom: 'none',
    background: 'transparent',
    verticalAlign: 'middle',
  });

  const amtStyle = (r) => ({
    padding: '5px 8px',
    textAlign: 'right',
    fontVariantNumeric: 'tabular-nums',
    fontSize: 13,
    fontWeight: r?.bold ? 700 : r?.sub ? 600 : 400,
    color: r?.bold ? 'var(--ink,#111827)' : 'var(--ink-2,#374151)',
    borderBottom: 'none',
    background: 'transparent',
    whiteSpace: 'nowrap',
    verticalAlign: 'middle',
  });

  const divider = { borderRight: '1px solid var(--line,#e5e7eb)', padding: 0, width: 1, background: 'transparent', borderBottom: 'none' };

  const thStyle = (align = 'left') => ({
    padding: '7px 8px',
    fontSize: 11,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '.5px',
    color: 'var(--muted,#6b7280)',
    textAlign: align,
    background: 'transparent',
    borderBottom: '2px solid var(--line,#e5e7eb)',
    borderTop: '2px solid var(--line,#e5e7eb)',
  });

  return (
    <div className="pnl-report-wrap" style={{ background: 'var(--card,#fff)', border: '1px solid var(--line,#e5e7eb)', borderRadius: 10, overflow: 'hidden', boxShadow: 'var(--shadow)' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', padding: '16px 20px 10px', borderBottom: '1px solid var(--line,#e5e7eb)' }}>
        <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--ink,#111827)' }}>{companyName}</div>
        <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--ink-2,#374151)', marginTop: 2 }}>Profit &amp; Loss Account</div>
      </div>
      {/* Date / Page row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 20px', fontSize: 12, color: 'var(--muted,#6b7280)', borderBottom: '1px solid var(--line,#e5e7eb)' }}>
        <span>Period: {period}</span>
        <span>Page 1</span>
      </div>
      {/* Table */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <colgroup>
            <col style={{ width: '38%' }} />
            <col style={{ width: '12%' }} />
            <col style={{ width: 1 }} />
            <col style={{ width: '38%' }} />
            <col style={{ width: '12%' }} />
          </colgroup>
          <thead>
            <tr>
              <th style={thStyle('left')}>Expenses</th>
              <th style={thStyle('right')}>Amount</th>
              <th style={{ ...thStyle(), padding: 0, borderLeft: '1px solid var(--line,#e5e7eb)', borderRight: '1px solid var(--line,#e5e7eb)' }} />
              <th style={thStyle('left')}>Income</th>
              <th style={thStyle('right')}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td style={cellStyle(r.exp, 'exp')}>{r.exp?.label ?? ''}</td>
                <td style={amtStyle(r.exp)}>{r.exp ? inr(r.exp.value) : ''}</td>
                <td style={divider} />
                <td style={cellStyle(r.inc, 'inc')}>{r.inc?.label ?? ''}</td>
                <td style={amtStyle(r.inc)}>{r.inc ? inr(r.inc.value) : ''}</td>
              </tr>
            ))}
            {/* Net Profit row */}
            <tr style={{ borderTop: '2px solid var(--line,#e5e7eb)' }}>
              <td style={{ ...cellStyle({ bold: true }, 'exp'), color: netColor }}>NET PROFIT</td>
              <td style={{ ...amtStyle({ bold: true }), color: netColor }}>{inr(netProfit)}</td>
              <td style={divider} />
              <td />
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function BSLedgerReport({ bsData, to, companyName = 'Pro Finance Ltd' }) {
  const fmtD = (iso) => iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';

  const liabRows = [
    { label: 'Borrowings (Funds Deployed)', value: bsData.liabilities.borrowings, indent: true },
    { label: 'Total Liabilities', value: bsData.liabilities.totalLiabilities, bold: true },
  ];

  const assetRows = [
    { label: 'Loan Book (Net Receivables)', value: bsData.assets.loanBook, indent: true },
    { label: 'Accrued Interest Receivable', value: bsData.assets.accruedInterestReceivable, indent: true },
    { label: 'Accrued Penalty Receivable', value: bsData.assets.accruedPenaltyReceivable, indent: true },
    { label: 'Cash & Equivalents (Period)', value: bsData.assets.cashAndEquivalents, indent: true },
    { label: 'Total Assets', value: bsData.assets.totalAssets, bold: true },
  ];

  const maxRows = Math.max(liabRows.length, assetRows.length);
  const rows = Array.from({ length: maxRows }, (_, i) => ({ left: liabRows[i], right: assetRows[i] }));

  const equityColor = bsData.equity >= 0 ? 'var(--ok,#059669)' : 'var(--bad,#dc2626)';

  const cellStyle = (r) => ({
    padding: '5px 8px', fontSize: 13,
    color: r?.bold ? 'var(--ink,#111827)' : r?.indent ? 'var(--muted,#6b7280)' : 'var(--ink-2,#374151)',
    fontWeight: r?.bold ? 700 : 400,
    paddingLeft: r?.indent ? 24 : 8,
    borderBottom: 'none', background: 'transparent', verticalAlign: 'middle',
  });
  const amtStyle = (r) => ({
    padding: '5px 8px', textAlign: 'right', fontVariantNumeric: 'tabular-nums',
    fontSize: 13, fontWeight: r?.bold ? 700 : 400,
    color: r?.bold ? 'var(--ink,#111827)' : 'var(--ink-2,#374151)',
    borderBottom: 'none', background: 'transparent', whiteSpace: 'nowrap', verticalAlign: 'middle',
  });
  const divider = { borderRight: '1px solid var(--line,#e5e7eb)', padding: 0, width: 1, background: 'transparent', borderBottom: 'none' };
  const thStyle = (align = 'left') => ({
    padding: '7px 8px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
    letterSpacing: '.5px', color: 'var(--muted,#6b7280)', textAlign: align,
    background: 'transparent',
    borderBottom: '2px solid var(--line,#e5e7eb)', borderTop: '2px solid var(--line,#e5e7eb)',
  });

  return (
    <div className="pnl-report-wrap" style={{ background: 'var(--card,#fff)', border: '1px solid var(--line,#e5e7eb)', borderRadius: 10, overflow: 'hidden', boxShadow: 'var(--shadow)' }}>
      <div style={{ textAlign: 'center', padding: '16px 20px 10px', borderBottom: '1px solid var(--line,#e5e7eb)' }}>
        <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--ink,#111827)' }}>{companyName}</div>
        <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--ink-2,#374151)', marginTop: 2 }}>Balance Sheet</div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 20px', fontSize: 12, color: 'var(--muted,#6b7280)', borderBottom: '1px solid var(--line,#e5e7eb)' }}>
        <span>As of: {fmtD(to)}</span>
        <span>Page 1</span>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <colgroup>
            <col style={{ width: '38%' }} />
            <col style={{ width: '12%' }} />
            <col style={{ width: 1 }} />
            <col style={{ width: '38%' }} />
            <col style={{ width: '12%' }} />
          </colgroup>
          <thead>
            <tr>
              <th style={thStyle('left')}>Liabilities</th>
              <th style={thStyle('right')}>Amount</th>
              <th style={{ ...thStyle(), padding: 0, borderLeft: '1px solid var(--line,#e5e7eb)', borderRight: '1px solid var(--line,#e5e7eb)' }} />
              <th style={thStyle('left')}>Assets</th>
              <th style={thStyle('right')}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td style={cellStyle(r.left)}>{r.left?.label ?? ''}</td>
                <td style={amtStyle(r.left)}>{r.left ? inr(r.left.value) : ''}</td>
                <td style={divider} />
                <td style={cellStyle(r.right)}>{r.right?.label ?? ''}</td>
                <td style={amtStyle(r.right)}>{r.right ? inr(r.right.value) : ''}</td>
              </tr>
            ))}
            <tr style={{ borderTop: '2px solid var(--line,#e5e7eb)' }}>
              <td style={{ ...cellStyle({ bold: true }), color: equityColor }}>EQUITY / NET WORTH</td>
              <td style={{ ...amtStyle({ bold: true }), color: equityColor }}>{inr(bsData.equity)}</td>
              <td style={divider} />
              <td />
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── iso date → DD-MM-YYYY for display in inputs ──────────────────────────────
const isoToDmy = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}-${m}-${y}`;
};
const dmyToIso = (dmy) => {
  if (!dmy) return '';
  const [d, m, y] = dmy.split('-');
  return `${y}-${m}-${d}`;
};

// ── Config popup ──────────────────────────────────────────────────────────────
function ConfigPopup({ initial, onOk, onCancel }) {
  const [cfg, setCfg] = useState(initial);
  const set = (k, v) => setCfg(c => ({ ...c, [k]: v }));

  const S = {
    overlay:  { position:'fixed', inset:0, background:'rgba(0,0,0,.45)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1100 },
    box:      { background:'#fff', borderRadius:6, width:660, maxWidth:'96vw', boxShadow:'0 8px 32px rgba(0,0,0,.22)', overflow:'hidden' },
    header:   { background:'#6b7280', color:'#fff', padding:'9px 16px', fontSize:13, fontWeight:700 },
    body:     { background:'#ffffff', padding:'16px 18px 12px', display:'flex', gap:20 },
    footer:   { background:'#ffffff', padding:'8px 18px 12px', display:'flex', justifyContent:'flex-end', gap:8, borderTop:'1px solid #e5e7eb' },
    // left grid: label col fixed 110px, input col fixed 140px, checkbox col auto
    grid:     { display:'grid', gridTemplateColumns:'110px 140px auto', alignItems:'center', columnGap:8, rowGap:7 },
    gridDate: { display:'grid', gridTemplateColumns:'110px 140px auto', alignItems:'center', columnGap:8, rowGap:7 },
    lbl:      { fontSize:12, fontWeight:600, color:'#374151', textAlign:'right', whiteSpace:'nowrap' },
    inp:      { padding:'3px 7px', border:'1px solid #d1d5db', borderRadius:3, fontSize:13, background:'#fff', width:'100%', boxSizing:'border-box' },
    chkLbl:   { fontSize:12, color:'#374151', display:'flex', alignItems:'center', gap:4, cursor:'pointer', whiteSpace:'nowrap' },
    secTitle: { fontSize:10, fontWeight:700, textTransform:'uppercase', letterSpacing:.7, color:'#6b7280', marginBottom:5, marginTop:10, borderBottom:'1px solid #e5e7eb', paddingBottom:2 },
    radioLbl: { fontSize:13, color:'#374151', display:'grid', gridTemplateColumns:'16px 1fr', alignItems:'center', gap:6, cursor:'pointer', marginBottom:6, whiteSpace:'nowrap' },
    secTitleR:{ fontSize:10, fontWeight:700, textTransform:'uppercase', letterSpacing:.7, color:'#6b7280', marginBottom:5, marginTop:10, borderBottom:'1px solid #e5e7eb', paddingBottom:2 },
    btnOk:    { padding:'5px 16px', fontSize:13, background:'#16a34a', color:'#fff', border:'none', borderRadius:5, cursor:'pointer', fontWeight:600 },
    btnCancel:{ padding:'5px 16px', fontSize:13, background:'#dc2626', color:'#fff', border:'none', borderRadius:5, cursor:'pointer', fontWeight:600 },
  };

  return (
    <div style={S.overlay}>
      <div style={S.box}>
        <div style={S.header}>Report : P&amp;L Account &amp; Balance Sheet</div>

        <div style={S.body}>
          {/* ── Left column ── */}
          <div style={{ flex:1, minWidth:0 }}>

            <div style={{ ...S.secTitle, marginTop:0 }}>Company &amp; Branch</div>
            <div style={S.grid}>
              <span style={S.lbl}>Company</span>
              <input style={S.inp} value={cfg.company} onChange={e => set('company', e.target.value)} />
              <label style={S.chkLbl}><input type="checkbox" checked={cfg.group} onChange={e => set('group', e.target.checked)} /> Group</label>

              <span style={S.lbl}>Branch</span>
              <input style={S.inp} value={cfg.branch} onChange={e => set('branch', e.target.value)} />
              <label style={S.chkLbl}><input type="checkbox" checked={cfg.allBranches} onChange={e => set('allBranches', e.target.checked)} /> All</label>

              <span style={S.lbl}>Ledger</span>
              <input style={S.inp} value={cfg.ledger} onChange={e => set('ledger', e.target.value)} />
              <span />
            </div>

            <div style={S.secTitle}>Date Selection</div>
            <div style={S.gridDate}>
              <span style={S.lbl}>Date From</span>
              <input type="date" style={S.inp} value={cfg.dateFrom} onChange={e => set('dateFrom', e.target.value)} />
              <span style={{ fontSize:11, color:'#9ca3af' }}>{isoToDmy(cfg.dateFrom)}</span>

              <span style={S.lbl}>Date To</span>
              <input type="date" style={S.inp} value={cfg.dateTo} onChange={e => set('dateTo', e.target.value)} />
              <span style={{ fontSize:11, color:'#9ca3af' }}>{isoToDmy(cfg.dateTo)}</span>
            </div>

            <div style={S.secTitle}>Account Groups</div>
            <div style={S.grid}>
              {[['pnlIncome','P&L Income'],['pnlExpenses','P&L Expenses'],['liabilities','Liabilities'],['assets','Assets']].map(([key, label]) => (
                <React.Fragment key={key}>
                  <span style={S.lbl}>{label}</span>
                  <input style={S.inp} value={cfg[key]} onChange={e => set(key, e.target.value)} />
                  <span />
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* ── Right column ── */}
          <div style={{ width:148, flexShrink:0 }}>
            <div style={{ ...S.secTitleR, marginTop:0 }}>Opening / Closing</div>
            {['Opening','Closing'].map(v => (
              <label key={v} style={S.radioLbl}>
                <input type="radio" name="openClose" value={v} checked={cfg.openClose === v} onChange={() => set('openClose', v)} /> {v}
              </label>
            ))}

            <div style={S.secTitleR}>Report Format</div>
            {['Detail','Summary'].map(v => (
              <label key={v} style={S.radioLbl}>
                <input type="radio" name="format" value={v} checked={cfg.format === v} onChange={() => set('format', v)} /> {v}
              </label>
            ))}

            <div style={S.secTitleR}>Report Type</div>
            {['Profit & Loss Account','Balance Sheet'].map(v => (
              <label key={v} style={S.radioLbl}>
                <input type="radio" name="reportType" value={v} checked={cfg.reportType === v} onChange={() => set('reportType', v)} /> {v}
              </label>
            ))}
          </div>
        </div>

        <div style={S.footer}>
          <button style={S.btnOk} onClick={() => onOk(cfg)}>✔ OK</button>
          <button style={S.btnCancel} onClick={onCancel}>✖ Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ── Balance Sheet sub-components (reused inline) ──────────────────────────────
const BSRow = ({ label, value, bold, color, indent }) => (
  <tr style={bold ? { fontWeight:700 } : {}}>
    <td style={indent ? { paddingLeft:28, color:'#718096', fontSize:13 } : {}}>{label}</td>
    <td className="num" style={{ color }}>{inr(value)}</td>
  </tr>
);

export default function PnL() {
  const [fy, setFy] = useState(FY_OPTIONS[0].label);
  const [from, setFrom] = useState(FY_OPTIONS[0].from);
  const [to, setTo] = useState(today());
  const [d, setD] = useState(null);
  const [bsData, setBsData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showConfig, setShowConfig] = useState(true);
  const [reportType, setReportType] = useState('Profit & Loss Account');

  const defaultCfg = () => ({
    company: '01', group: false,
    branch: 'AH', allBranches: false,
    ledger: 'GE',
    dateFrom: FY_OPTIONS[0].from,
    dateTo: today(),
    pnlIncome: '1Z', pnlExpenses: '2Z', liabilities: '3Z', assets: '4Z',
    openClose: 'Closing',
    format: 'Detail',
    reportType: 'Profit & Loss Account',
  });

  const [pendingCfg, setPendingCfg] = useState(defaultCfg);

  const loadPnl = (f, t) => {
    setLoading(true); setErr('');
    api.get('/reports/pnl', { params: { from: f, to: t } })
      .then((r) => setD(r.data))
      .catch((e) => setErr(errMsg(e)))
      .finally(() => setLoading(false));
  };

  const loadBs = (t) => {
    setLoading(true); setErr('');
    api.get('/reports/balance-sheet', { params: { to: t } })
      .then((r) => setBsData(r.data))
      .catch((e) => setErr(errMsg(e)))
      .finally(() => setLoading(false));
  };

  const load = () => {
    if (reportType === 'Balance Sheet') loadBs(to);
    else loadPnl(from, to);
  };

  const handleFyChange = (label) => {
    setFy(label);
    const opt = FY_OPTIONS.find(o => o.label === label);
    if (opt) { setFrom(opt.from); setTo(opt.to); }
  };

  const handleConfigOk = (cfg) => {
    setFrom(cfg.dateFrom); setTo(cfg.dateTo);
    setReportType(cfg.reportType);
    setFy('custom');
    setShowConfig(false);
    if (cfg.reportType === 'Balance Sheet') loadBs(cfg.dateTo);
    else loadPnl(cfg.dateFrom, cfg.dateTo);
  };

  useEffect(() => { loadPnl(from, to); }, []);

  return (
    <>
      <style>{PRINT_STYLE}</style>
      <div className="page-header">
        <h2>{reportType === 'Balance Sheet' ? 'Balance Sheet' : 'Profit & Loss Statement'}</h2>
        <div style={{ display:'flex', gap:8 }}>
          <button className="secondary" onClick={() => { setPendingCfg(defaultCfg()); setShowConfig(true); }}>⚙ Configure</button>
          <button onClick={() => setShowAdd(true)}>+ Add Expense</button>
          {(d || bsData) && (
            <button className="secondary" onClick={() => {
              const el = document.querySelector('.pnl-print-root');
              if (el) { el.style.display = 'block'; window.print(); el.style.display = 'none'; }
            }}>🖨 Print</button>
          )}
        </div>
      </div>

      {showConfig && (
        <ConfigPopup
          initial={pendingCfg}
          onOk={handleConfigOk}
          onCancel={() => setShowConfig(false)}
        />
      )}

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
        <div>
          <label style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>Report Type</label>
          <select value={reportType} onChange={e => setReportType(e.target.value)} style={{ minWidth: 160 }}>
            <option>Profit &amp; Loss Account</option>
            <option>Balance Sheet</option>
          </select>
        </div>
        <button onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Apply'}</button>
      </div>

      {err && <div className="err">{err}</div>}

      {/* ── P&L Report ── */}
      {reportType === 'Profit & Loss Account' && d && (
        <>
          <LedgerReport d={d} from={from} to={to} />
          {/* Memo card unchanged */}
          <div className="card" style={{ marginTop: 16, padding: 0 }}>
            <div style={{ padding: '10px 20px', borderBottom: '1px solid var(--line,#e5e7eb)', fontWeight: 700, fontSize: 13 }}>Memo</div>
            <table><tbody>
              <Row label="Principal Disbursed" value={d.memo.totalDisbursed} />
              <Row label="Principal Collected" value={d.memo.principalCollected} />
              <Row label="Receipts Count" value={d.memo.paymentsCount} isCount />
            </tbody></table>
          </div>
          {/* Hidden print clone */}
          <div className="pnl-print-root" style={{ display: 'none' }}>
            <LedgerReport d={d} from={from} to={to} />
          </div>
        </>
      )}

      {/* ── Balance Sheet Report ── */}
      {reportType === 'Balance Sheet' && bsData && (
        <>
          <BSLedgerReport bsData={bsData} to={to} />
          <div className="card" style={{ marginTop: 16, padding: 0 }}>
            <div style={{ padding: '10px 20px', borderBottom: '1px solid var(--line,#e5e7eb)', fontWeight: 700, fontSize: 13 }}>Memo</div>
            <table><tbody>
              <BSRow label="Active Loans" value={bsData.memo.activeLoans} />
              <BSRow label="Closed Loans" value={bsData.memo.closedLoans} />
              <BSRow label="Foreclosed Loans" value={bsData.memo.foreclosedLoans} />
              <BSRow label="Total Ever Disbursed" value={bsData.memo.totalDisbursed} />
            </tbody></table>
          </div>
          <div className="pnl-print-root" style={{ display: 'none' }}>
            <BSLedgerReport bsData={bsData} to={to} />
          </div>
        </>
      )}
    </>
  );
}
