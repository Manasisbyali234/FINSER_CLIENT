import React, { useState, useEffect, useCallback } from 'react';
import api, { errMsg, inr, fmtDate } from '../api.js';

const MY_GST = '29AGPPH9415D1Z6';
const MY_STATE = 'KARNATAKA'; // derived from MY_GST prefix 29 = Karnataka

const CONTACTS = [
  { name: 'VAIBHAV ENTERPRISES', gst: '' },
  { name: 'FORTUNE AGRITECH', gst: '' },
  { name: 'BHARAT CROP SCIENCE', gst: '' },
  { name: 'ASNL INDIA PRIVATE LIMITED', gst: '' },
  { name: 'KISSAN AGRO INDUSRIES', gst: '' },
  { name: 'SHRI LAXMINARAYAN CHEMICALS & FERTILIZERS PVT LTD', gst: '' },
  { name: 'INNOVATIVE INDIA AGRIFY PRIVATE LIMITED', gst: '' },
  { name: 'YARANA FEEDS & FARMS PVT LTD', gst: '' },
  { name: 'SHREY LAB SOLUTION', gst: '' },
  { name: 'CHETANA MINERALS&ORGANICS', gst: '' },
  { name: 'SHREE N S SARODE', gst: '' },
  { name: 'ZAUCA ENTERPRISES PRIVATE LIMITED', gst: '' },
  { name: 'S N F TECHONOLOGY', gst: '' },
  { name: 'INDOGROUP', gst: '' },
  { name: 'PANCHAMRUTHA INDUSTRIES PRAVITE LIMITED', gst: '' },
  { name: 'SHREY AGRITECH', gst: '' },
  { name: 'SAVIK ORGANICS', gst: '' },
  { name: 'AARJAVAM TECHFAB PVT LTD', gst: '' },
  { name: 'SIRI AGROTECH', gst: '' },
  { name: 'S L N AGRO INDUSTRIES', gst: '' },
  { name: 'GANGA ORGANICS & NUTRIENTS', gst: '' },
  { name: 'DAWALMALIK AGENCIES', gst: '' },
  { name: 'SHRI SAI INDUSTRIES', gst: '' },
  { name: 'SAI LIME PRODUCTS', gst: '' },
];

const STATES = ['KARNATAKA', 'TELANGANA', 'ANDHRA PRADESH', 'TAMIL NADU', 'MAHARASHTRA', 'GOA', 'KERALA', 'OTHER'];

const GST_RATES = [0, 5, 12, 18, 28];

const today = () => new Date().toISOString().slice(0, 10);

function isIntraState(placeOfSupply) {
  return placeOfSupply === MY_STATE;
}

function calcItem(item, placeOfSupply) {
  const qty = parseFloat(item.qty) || 0;
  const bup = parseFloat(item.bup) || 0;
  const gstPct = parseFloat(item.gstPct) || 0;
  const dAmt = parseFloat(item.dAmt) || 0;

  const tAmt = parseFloat((qty * bup).toFixed(2));
  const taxableValue = parseFloat(Math.max(0, tAmt - dAmt).toFixed(2));

  const intra = isIntraState(placeOfSupply);
  const igstPct = intra ? 0 : gstPct;
  const cgstPct = intra ? gstPct / 2 : 0;
  const sgstPct = intra ? gstPct / 2 : 0;

  const igstAmt = parseFloat((taxableValue * igstPct / 100).toFixed(2));
  const cgstAmt = parseFloat((taxableValue * cgstPct / 100).toFixed(2));
  const sgstAmt = parseFloat((taxableValue * sgstPct / 100).toFixed(2));
  const totalGst = parseFloat((igstAmt + cgstAmt + sgstAmt).toFixed(2));

  // ITC: eligible credit amounts (separate from actual invoice GST)
  const itcIgst = item.itc ? igstAmt : 0;
  const itcCgst = item.itc ? cgstAmt : 0;
  const itcSgst = item.itc ? sgstAmt : 0;
  const itcTotal = item.itc ? totalGst : 0;

  return { ...item, tAmt, taxableValue, igstPct, cgstPct, sgstPct, igstAmt, cgstAmt, sgstAmt, totalGst, itcIgst, itcCgst, itcSgst, itcTotal };
}

function calcTotals(items, roundOff) {
  const ro = parseFloat(roundOff) || 0;
  let totalItemAmt = 0, totalDiscount = 0, totalTaxable = 0;
  let totalIgst = 0, totalCgst = 0, totalSgst = 0, totalGst = 0, eligibleItc = 0;
  for (const it of items) {
    const itc = it.itc;
    totalItemAmt += itc ? 0 : (it.tAmt || 0);
    totalDiscount += itc ? 0 : (parseFloat(it.dAmt) || 0);
    totalTaxable += itc ? 0 : (it.taxableValue || 0);
    totalIgst += itc ? 0 : (it.igstAmt || 0);
    totalCgst += itc ? 0 : (it.cgstAmt || 0);
    totalSgst += itc ? 0 : (it.sgstAmt || 0);
    totalGst += itc ? 0 : (it.totalGst || 0);
    eligibleItc += it.itcTotal || 0;
  }
  const totalPayable = parseFloat((totalTaxable + totalGst + ro).toFixed(2));
  return {
    totalItemAmt: parseFloat(totalItemAmt.toFixed(2)),
    totalDiscount: parseFloat(totalDiscount.toFixed(2)),
    totalTaxable: parseFloat(totalTaxable.toFixed(2)),
    totalIgst: parseFloat(totalIgst.toFixed(2)),
    totalCgst: parseFloat(totalCgst.toFixed(2)),
    totalSgst: parseFloat(totalSgst.toFixed(2)),
    totalGst: parseFloat(totalGst.toFixed(2)),
    eligibleItc: parseFloat(eligibleItc.toFixed(2)),
    totalPayable,
  };
}

function newItem() {
  return { itemName: '', gstPct: 18, qty: 1, bup: 0, tAmt: 0, itc: false, dAmt: 0, taxableValue: 0, igstPct: 0, cgstPct: 0, sgstPct: 0, igstAmt: 0, cgstAmt: 0, sgstAmt: 0, totalGst: 0, itcIgst: 0, itcCgst: 0, itcSgst: 0, itcTotal: 0 };
}

function emptyForm() {
  return {
    billDate: today(), invoiceNo: '', myGst: MY_GST, contactName: '', contactGst: '',
    placeOfSupply: 'KARNATAKA', rcm: false, active: true, roundOff: 0,
    items: [newItem()],
  };
}

// ── Item Row ──────────────────────────────────────────────────────────────────
function ItemRow({ item, idx, placeOfSupply, onChange, onRemove }) {
  const set = (k, v) => {
    const updated = calcItem({ ...item, [k]: v }, placeOfSupply);
    onChange(idx, updated);
  };

  const inp = (k, type = 'text') => (
    <input
      type={type}
      value={item[k]}
      onChange={e => set(k, type === 'number' ? e.target.value : e.target.value)}
      style={{ width: '100%', minWidth: type === 'number' ? 80 : 140, padding: '6px 8px', fontSize: 12 }}
    />
  );

  const z = item.itc;
  const box = (val, bold) => (
    <div style={{
      padding: '5px 8px', fontSize: 12, textAlign: 'right', background: '#f8f9fb',
      border: '1px solid #dde1ea', borderRadius: 4, minWidth: 72,
      fontWeight: bold ? 700 : 400, color: z ? 'var(--muted)' : 'inherit',
    }}>{val}</div>
  );

  return (
    <tr>
      <td style={{ minWidth: 160 }}>
        <input
          type="text"
          value={item.itemName}
          onChange={e => set('itemName', e.target.value)}
          placeholder="Item name"
          style={{ width: '100%', minWidth: 140, padding: '6px 8px', fontSize: 12 }}
        />
      </td>
      <td style={{ minWidth: 80 }}>
        <select value={item.gstPct} onChange={e => set('gstPct', Number(e.target.value))}
          style={{ width: '100%', padding: '6px 8px', fontSize: 12 }}>
          {GST_RATES.map(r => <option key={r} value={r}>{r}%</option>)}
        </select>
      </td>
      <td>{inp('qty', 'number')}</td>
      <td>{inp('bup', 'number')}</td>
      <td style={{ minWidth: 90 }}>{box(z ? '0.00' : item.tAmt.toFixed(2), true)}</td>
      <td style={{ textAlign: 'center' }}>
        <input type="checkbox" checked={item.itc} onChange={e => set('itc', e.target.checked)} />
      </td>
      <td>{inp('dAmt', 'number')}</td>
      <td style={{ minWidth: 90 }}>{box(z ? '0.00' : item.taxableValue.toFixed(2))}</td>
      <td style={{ minWidth: 64 }}>{box(z ? '0.00' : (item.igstPct > 0 ? item.igstPct + '%' : '0.00'))}</td>
      <td style={{ minWidth: 64 }}>{box(z ? '-' : (item.cgstPct > 0 ? item.cgstPct + '%' : '-'))}</td>
      <td style={{ minWidth: 64 }}>{box(z ? '-' : (item.sgstPct > 0 ? item.sgstPct + '%' : '-'))}</td>
      <td style={{ minWidth: 80 }}>{box(z ? '0.00' : item.igstAmt.toFixed(2))}</td>
      <td style={{ minWidth: 80 }}>{box(z ? '0.00' : item.cgstAmt.toFixed(2))}</td>
      <td style={{ minWidth: 80 }}>{box(z ? '0.00' : item.sgstAmt.toFixed(2))}</td>
      <td style={{ minWidth: 80 }}>{box(z ? '0.00' : item.totalGst.toFixed(2), true)}</td>
      <td>
        <button className="danger" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => onRemove(idx)}>✕</button>
      </td>
    </tr>
  );
}

// ── Invoice Form ──────────────────────────────────────────────────────────────
function InvoiceForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState(() => {
    if (initial) {
      return {
        ...initial,
        billDate: initial.billDate ? initial.billDate.slice(0, 10) : today(),
        items: initial.items && initial.items.length ? initial.items : [newItem()],
      };
    }
    return emptyForm();
  });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [contactSearch, setContactSearch] = useState(initial?.contactName || '');
  const [showContactDrop, setShowContactDrop] = useState(false);

  const totals = calcTotals(
    form.items.map(it => calcItem(it, form.placeOfSupply)),
    form.roundOff
  );

  const setF = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const updateItem = (idx, updated) => {
    setForm(p => { const items = [...p.items]; items[idx] = updated; return { ...p, items }; });
  };

  const removeItem = (idx) => {
    setForm(p => ({ ...p, items: p.items.filter((_, i) => i !== idx) }));
  };

  const addItem = () => setForm(p => ({ ...p, items: [...p.items, newItem()] }));

  const selectContact = (c) => {
    setF('contactName', c.name);
    setF('contactGst', c.gst);
    setContactSearch(c.name);
    setShowContactDrop(false);
  };

  const filteredContacts = CONTACTS.filter(c =>
    c.name.toLowerCase().includes(contactSearch.toLowerCase())
  );

  const save = async (status) => {
    setErr('');
    if (!form.invoiceNo.trim()) { setErr('Invoice number is required'); return; }
    if (!form.contactName) { setErr('Please select a contact'); return; }
    if (!form.items.length || !form.items[0].itemName) { setErr('Add at least one item'); return; }
    setSaving(true);
    try {
      const recalcItems = form.items.map(it => calcItem(it, form.placeOfSupply));
      const t = calcTotals(recalcItems, form.roundOff);
      const payload = { ...form, ...t, items: recalcItems, status };
      if (initial?._id) {
        await api.patch('/purchase-invoices/' + initial._id, payload);
      } else {
        await api.post('/purchase-invoices', payload);
      }
      onSaved();
    } catch (e) { setErr(errMsg(e)); }
    setSaving(false);
  };

  const intra = isIntraState(form.placeOfSupply);

  return (
    <div className="card">
      <h3 style={{ marginBottom: 20 }}>{initial?._id ? 'Edit Purchase Invoice' : 'New Purchase Invoice'}</h3>
      {err && <div className="err">{err}</div>}

      {/* Header */}
      <div className="form" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginBottom: 20 }}>
        <div>
          <label>Bill Date *</label>
          <input type="date" value={form.billDate} onChange={e => setF('billDate', e.target.value)} />
        </div>
        <div>
          <label>Invoice Number *</label>
          <input value={form.invoiceNo} onChange={e => setF('invoiceNo', e.target.value)} placeholder="e.g. INV-001" />
        </div>
        <div>
          <label>My GST Number</label>
          <input value={form.myGst} onChange={e => setF('myGst', e.target.value)} />
        </div>
        <div style={{ position: 'relative' }}>
          <label>Select Contact *</label>
          <input
            value={contactSearch}
            onChange={e => { setContactSearch(e.target.value); setF('contactName', e.target.value); setShowContactDrop(true); }}
            onFocus={() => setShowContactDrop(true)}
            onBlur={() => setTimeout(() => setShowContactDrop(false), 180)}
            placeholder="Search contact..."
          />
          {showContactDrop && filteredContacts.length > 0 && (
            <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#fff', border: '1.5px solid var(--brand-2)', borderRadius: 7, zIndex: 100, maxHeight: 220, overflowY: 'auto', boxShadow: 'var(--shadow-md)' }}>
              {filteredContacts.map(c => (
                <div key={c.name} onMouseDown={() => selectContact(c)}
                  style={{ padding: '8px 12px', cursor: 'pointer', fontSize: 13, borderBottom: '1px solid var(--line)' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f0f4ff'}
                  onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                  {c.name}
                </div>
              ))}
            </div>
          )}
        </div>
        <div>
          <label>Contact GST Number</label>
          <input value={form.contactGst} onChange={e => setF('contactGst', e.target.value)} placeholder="GST number" />
        </div>
        <div>
          <label>Place of Supply</label>
          <select value={form.placeOfSupply} onChange={e => setF('placeOfSupply', e.target.value)}>
            {STATES.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label>RCM</label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 400, marginBottom: 0 }}>
            <input type="checkbox" checked={form.rcm} onChange={e => setF('rcm', e.target.checked)} style={{ width: 'auto' }} />
            Reverse Charge
          </label>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label>Active</label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 400, marginBottom: 0 }}>
            <input type="checkbox" checked={form.active} onChange={e => setF('active', e.target.checked)} style={{ width: 'auto' }} />
            Active
          </label>
        </div>
      </div>

      {/* GST type indicator */}
      <div style={{ marginBottom: 12, padding: '6px 12px', background: intra ? 'var(--ok-bg)' : 'var(--warn-bg)', borderRadius: 6, fontSize: 12, fontWeight: 600, color: intra ? 'var(--ok-text)' : 'var(--warn-text)', display: 'inline-block' }}>
        {intra ? '🏠 Intra-state: CGST + SGST applies' : '🚚 Inter-state: IGST applies'}
      </div>

      {/* Items table */}
      <div className="scroll" style={{ marginBottom: 16 }}>
        <table style={{ minWidth: 1200 }}>
          <thead>
            <tr>
              <th>Item</th><th>GST%</th><th>Qty</th><th>B.U.P.</th>
              <th className="num">T.AMT</th><th style={{ textAlign: 'center' }}>ITC</th>
              <th className="num">D.AMT</th><th className="num">Tax. Value</th>
              <th className="num">IGST%</th><th className="num">CGST%</th><th className="num">SGST%</th>
              <th className="num">IGST AMT</th><th className="num">CGST AMT</th><th className="num">SGST AMT</th>
              <th className="num">Total GST</th><th></th>
            </tr>
          </thead>
          <tbody>
            {form.items.map((item, idx) => (
              <ItemRow
                key={idx}
                item={calcItem(item, form.placeOfSupply)}
                idx={idx}
                placeOfSupply={form.placeOfSupply}
                onChange={updateItem}
                onRemove={removeItem}
              />
            ))}
          </tbody>
        </table>
      </div>

      <button className="secondary" onClick={addItem} style={{ marginBottom: 24 }}>+ Add Item</button>

      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 20, background: 'var(--bg)', borderRadius: 8, padding: 16 }}>
        {[
          { l: 'Total Item Amount', v: totals.totalItemAmt },
          { l: 'Total Discount', v: totals.totalDiscount },
          { l: 'Total Taxable Value', v: totals.totalTaxable },
          { l: 'Total IGST', v: totals.totalIgst },
          { l: 'Total CGST', v: totals.totalCgst },
          { l: 'Total SGST', v: totals.totalSgst },
          { l: 'Total GST', v: totals.totalGst },
          { l: 'Eligible ITC', v: totals.eligibleItc },
        ].map(s => (
          <div key={s.l} style={{ background: '#fff', borderRadius: 6, padding: '10px 14px', border: '1px solid var(--line)' }}>
            <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 4 }}>{s.l}</div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>₹{s.v.toFixed(2)}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label style={{ marginBottom: 0, whiteSpace: 'nowrap' }}>Round Off:</label>
          <input type="number" value={form.roundOff} onChange={e => setF('roundOff', e.target.value)}
            style={{ width: 100 }} step="0.01" />
        </div>
        <div style={{ background: 'var(--brand)', color: '#fff', borderRadius: 8, padding: '12px 24px', fontSize: 18, fontWeight: 700 }}>
          Total Payable: ₹{totals.totalPayable.toFixed(2)}
        </div>
      </div>

      {/* Buttons */}
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button onClick={() => save('SAVED')} disabled={saving}>
          {initial?._id ? 'Update Invoice' : 'Save Purchase Invoice'}
        </button>
        <button className="secondary" onClick={() => save('DRAFT')} disabled={saving}>Save as Draft</button>
        <button className="secondary" onClick={() => { setForm(emptyForm()); setContactSearch(''); setErr(''); }}>Reset</button>
        <button className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

// ── Print ─────────────────────────────────────────────────────────────────────
function printInvoice(inv) {
  const intra = isIntraState(inv.placeOfSupply);
  const rows = (inv.items || []).map(it => `
    <tr>
      <td>${it.itemName}</td><td>${it.gstPct}%</td><td>${it.qty}</td><td>${it.bup.toFixed(2)}</td>
      <td>${it.tAmt.toFixed(2)}</td><td>${it.itc ? 'Yes' : 'No'}</td><td>${it.dAmt.toFixed(2)}</td>
      <td>${it.taxableValue.toFixed(2)}</td>
      ${intra
        ? `<td>${it.cgstAmt.toFixed(2)}</td><td>${it.sgstAmt.toFixed(2)}</td>`
        : `<td colspan="2">${it.igstAmt.toFixed(2)}</td>`}
      <td>${it.totalGst.toFixed(2)}</td>
    </tr>`).join('');

  const w = window.open('', '_blank');
  w.document.write(`<!DOCTYPE html><html><head><title>Purchase Invoice</title>
  <style>body{font-family:Arial,sans-serif;font-size:12px;padding:20px}
  table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:6px 8px;text-align:left}
  th{background:#f0f0f0;font-weight:600}.num{text-align:right}.total{font-weight:700;font-size:14px}
  .header{display:flex;justify-content:space-between;margin-bottom:16px}
  h2{margin:0 0 4px}p{margin:2px 0}</style></head><body>
  <div class="header">
    <div><h2>PURCHASE INVOICE</h2><p>Invoice No: <strong>${inv.invoiceNo}</strong></p>
    <p>Date: ${fmtDate(inv.billDate)}</p><p>My GST: ${inv.myGst}</p></div>
    <div><p><strong>${inv.contactName}</strong></p><p>GST: ${inv.contactGst || '-'}</p>
    <p>Place of Supply: ${inv.placeOfSupply}</p></div>
  </div>
  <table><thead><tr><th>Item</th><th>GST%</th><th>Qty</th><th>B.U.P.</th><th>T.AMT</th><th>ITC</th>
  <th>D.AMT</th><th>Tax.Value</th>
  ${intra ? '<th>CGST</th><th>SGST</th>' : '<th colspan="2">IGST</th>'}
  <th>Total GST</th></tr></thead><tbody>${rows}</tbody></table>
  <br/><table style="width:300px;margin-left:auto">
  <tr><td>Total Taxable</td><td class="num">₹${inv.totalTaxable?.toFixed(2)}</td></tr>
  <tr><td>Total GST</td><td class="num">₹${inv.totalGst?.toFixed(2)}</td></tr>
  <tr><td>Eligible ITC</td><td class="num">₹${inv.eligibleItc?.toFixed(2)}</td></tr>
  <tr><td>Round Off</td><td class="num">₹${(inv.roundOff||0).toFixed(2)}</td></tr>
  <tr class="total"><td>Total Payable</td><td class="num">₹${inv.totalPayable?.toFixed(2)}</td></tr>
  </table></body></html>`);
  w.document.close();
  w.print();
}

// ── Invoice Detail View ───────────────────────────────────────────────────────
function InvoiceDetail({ inv, onClose, onEdit, onDelete }) {
  const intra = isIntraState(inv.placeOfSupply);
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 style={{ margin: 0 }}>Invoice — {inv.invoiceNo}</h3>
        <div className="row" style={{ gap: 6 }}>
          <button onClick={() => printInvoice(inv)} className="secondary" style={{ padding: '5px 10px', fontSize: 12 }}>🖨 Print</button>
          <button onClick={onEdit} className="secondary" style={{ padding: '5px 10px', fontSize: 12 }}>Edit</button>
          <button onClick={onDelete} className="danger" style={{ padding: '5px 10px', fontSize: 12 }}>Delete</button>
          <button onClick={onClose} className="secondary" style={{ padding: '5px 10px', fontSize: 12 }}>✕ Close</button>
        </div>
      </div>
      <div className="form" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px,1fr))', marginBottom: 16 }}>
        {[
          { l: 'Bill Date', v: fmtDate(inv.billDate) },
          { l: 'Invoice No', v: inv.invoiceNo },
          { l: 'My GST', v: inv.myGst },
          { l: 'Contact', v: inv.contactName },
          { l: 'Contact GST', v: inv.contactGst || '-' },
          { l: 'Place of Supply', v: inv.placeOfSupply },
          { l: 'RCM', v: inv.rcm ? 'Yes' : 'No' },
          { l: 'Status', v: <span className={'badge ' + (inv.status === 'SAVED' ? 'ok' : 'warn')}>{inv.status}</span> },
        ].map(s => (
          <div key={s.l}>
            <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', marginBottom: 2 }}>{s.l}</div>
            <div style={{ fontWeight: 600 }}>{s.v}</div>
          </div>
        ))}
      </div>
      <div className="scroll" style={{ marginBottom: 16 }}>
        <table style={{ minWidth: 900 }}>
          <thead>
            <tr>
              <th>Item</th><th>GST%</th><th>Qty</th><th>B.U.P.</th>
              <th className="num">T.AMT</th><th style={{ textAlign: 'center' }}>ITC</th>
              <th className="num">D.AMT</th><th className="num">Tax.Value</th>
              {intra ? <><th className="num">CGST</th><th className="num">SGST</th></> : <th className="num" colSpan={2}>IGST</th>}
              <th className="num">Total GST</th>
            </tr>
          </thead>
          <tbody>
            {(inv.items || []).map((it, i) => (
              <tr key={i}>
                <td>{it.itemName}</td>
                <td>{it.gstPct}%</td>
                <td>{it.qty}</td>
                <td className="num">{it.bup?.toFixed(2)}</td>
                <td className="num">{it.tAmt?.toFixed(2)}</td>
                <td style={{ textAlign: 'center' }}>{it.itc ? '✓' : '-'}</td>
                <td className="num">{it.dAmt?.toFixed(2)}</td>
                <td className="num">{it.taxableValue?.toFixed(2)}</td>
                {intra
                  ? <><td className="num">{it.cgstAmt?.toFixed(2)}</td><td className="num">{it.sgstAmt?.toFixed(2)}</td></>
                  : <td className="num" colSpan={2}>{it.igstAmt?.toFixed(2)}</td>}
                <td className="num"><strong>{it.totalGst?.toFixed(2)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <table style={{ width: 320, borderCollapse: 'collapse' }}>
          <tbody>
            {[
              { l: 'Total Item Amount', v: inv.totalItemAmt },
              { l: 'Total Discount', v: inv.totalDiscount },
              { l: 'Total Taxable Value', v: inv.totalTaxable },
              { l: 'Total IGST', v: inv.totalIgst },
              { l: 'Total CGST', v: inv.totalCgst },
              { l: 'Total SGST', v: inv.totalSgst },
              { l: 'Total GST', v: inv.totalGst },
              { l: 'Eligible ITC', v: inv.eligibleItc },
              { l: 'Round Off', v: inv.roundOff || 0 },
            ].map(s => (
              <tr key={s.l} style={{ borderBottom: '1px solid var(--line)' }}>
                <td style={{ padding: '6px 10px', color: 'var(--muted)', fontSize: 12 }}>{s.l}</td>
                <td style={{ padding: '6px 10px', textAlign: 'right', fontSize: 13 }}>₹{(s.v || 0).toFixed(2)}</td>
              </tr>
            ))}
            <tr style={{ background: 'var(--brand)', color: '#fff' }}>
              <td style={{ padding: '10px', fontWeight: 700, fontSize: 14 }}>Total Payable</td>
              <td style={{ padding: '10px', textAlign: 'right', fontWeight: 700, fontSize: 16 }}>₹{(inv.totalPayable || 0).toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Bill status helpers ───────────────────────────────────────────────────────
function billStatus(inv) {
  if (!inv.active) return 'CANCELLED';
  if (inv.status === 'DRAFT') return 'DRAFT';
  const paid = inv.paidAmount || 0;
  const total = inv.totalPayable || 0;
  if (paid <= 0) return 'UNPAID';
  if (paid >= total) return 'PAID';
  return 'PARTIALLY_PAID';
}

const STATUS_BADGE = {
  PAID:           { cls: 'ok',   label: 'Paid' },
  PARTIALLY_PAID: { cls: 'warn', label: 'Partially Paid' },
  UNPAID:         { cls: 'bad',  label: 'Unpaid' },
  DRAFT:          { cls: '',     label: 'Draft' },
  CANCELLED:      { cls: 'bad',  label: 'Cancelled' },
  SAVED:          { cls: 'ok',   label: 'Saved' },
};

function StatusPill({ inv }) {
  const s = STATUS_BADGE[billStatus(inv)] || STATUS_BADGE.UNPAID;
  return <span className={'badge ' + s.cls}>{s.label}</span>;
}

// ── Invoice List (used inside Purchase Invoice tab) ───────────────────────────
function InvoiceList({ onNew }) {
  const [rows, setRows] = useState([]);
  const [filters, setFilters] = useState({ from: '', to: '', contact: '', status: '' });
  const [detail, setDetail] = useState(null);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get('/purchase-invoices', { params: filters });
      setRows(r.data);
    } catch (e) { setErr(errMsg(e)); }
    setLoading(false);
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const del = async (id) => {
    if (!confirm('Delete this invoice?')) return;
    try { await api.delete('/purchase-invoices/' + id); setDetail(null); load(); }
    catch (e) { setErr(errMsg(e)); }
  };

  const sf = k => e => setFilters(p => ({ ...p, [k]: e.target.value }));

  if (editing) return <InvoiceForm initial={editing} onSaved={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />;

  return (
    <>
      {err && <div className="err">{err}</div>}
      <div className="filter-bar">
        <div><label>From</label><input type="date" value={filters.from} onChange={sf('from')} /></div>
        <div><label>To</label><input type="date" value={filters.to} onChange={sf('to')} /></div>
        <div><label>Contact</label><input placeholder="Search contact..." value={filters.contact} onChange={sf('contact')} /></div>
        <div><label>Status</label>
          <select value={filters.status} onChange={sf('status')}>
            <option value="">All</option>
            <option value="SAVED">Saved</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>
        <button onClick={onNew} style={{ alignSelf: 'flex-end' }}>+ New Invoice</button>
      </div>

      {detail && (
        <InvoiceDetail
          inv={detail}
          onClose={() => setDetail(null)}
          onEdit={() => { setEditing(detail); setDetail(null); }}
          onDelete={() => del(detail._id)}
        />
      )}

      <div className="card" style={{ padding: 0 }}>
        {loading ? <div className="loading"><div className="spinner" />Loading...</div> : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Invoice No</th><th>Bill Date</th><th>Contact</th><th>Contact GST</th>
                  <th>Place of Supply</th><th className="num">Taxable</th>
                  <th className="num">GST</th><th className="num">ITC</th>
                  <th className="num">Total Payable</th><th>Status</th><th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r._id} className="click" onClick={() => setDetail(r)}>
                    <td><strong>{r.invoiceNo}</strong></td>
                    <td>{fmtDate(r.billDate)}</td>
                    <td>{r.contactName}</td>
                    <td className="muted" style={{ fontSize: 12 }}>{r.contactGst || '-'}</td>
                    <td>{r.placeOfSupply}</td>
                    <td className="num">{inr(r.totalTaxable)}</td>
                    <td className="num">{inr(r.totalGst)}</td>
                    <td className="num" style={{ color: 'var(--ok)' }}>{inr(r.eligibleItc)}</td>
                    <td className="num"><strong>{inr(r.totalPayable)}</strong></td>
                    <td><span className={'badge ' + (r.status === 'SAVED' ? 'ok' : 'warn')}>{r.status}</span></td>
                    <td onClick={e => e.stopPropagation()}>
                      <div className="row" style={{ gap: 4, justifyContent: 'flex-end' }}>
                        <button className="secondary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => printInvoice(r)}>🖨</button>
                        <button className="secondary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => setEditing(r)}>Edit</button>
                        <button className="danger" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => del(r._id)}>Del</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr><td colSpan={11}><div className="empty"><div className="empty-icon">🧾</div><p>No purchase invoices found</p></div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

// ── List Purchase Bills (exported, used in Dealers tab 7) ─────────────────────
export function ListPurchaseBills() {
  const [allRows, setAllRows] = useState([]);
  const [filters, setFilters] = useState({ invoiceNo: '', contact: '', from: '', to: '', billStatus: '' });
  const [applied, setApplied] = useState({ invoiceNo: '', contact: '', from: '', to: '', billStatus: '' });
  const [detail, setDetail] = useState(null);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get('/purchase-invoices', { params: { limit: 1000 } });
      setAllRows(r.data);
    } catch (e) { setErr(errMsg(e)); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  // unique company names for dropdown
  const companies = [...new Set(allRows.map(r => r.contactName).filter(Boolean))].sort();

  const filtered = allRows.filter(r => {
    const bs = billStatus(r);
    if (applied.invoiceNo && !r.invoiceNo.toLowerCase().includes(applied.invoiceNo.toLowerCase())) return false;
    if (applied.contact && r.contactName !== applied.contact) return false;
    if (applied.from && new Date(r.billDate) < new Date(applied.from)) return false;
    if (applied.to) { const t = new Date(applied.to); t.setHours(23,59,59,999); if (new Date(r.billDate) > t) return false; }
    if (applied.billStatus) {
      if (applied.billStatus === 'ACTIVE' && !r.active) return false;
      if (applied.billStatus === 'CANCELLED' && r.active) return false;
      if (applied.billStatus === 'DRAFT' && bs !== 'DRAFT') return false;
      if (applied.billStatus === 'PAID' && bs !== 'PAID') return false;
      if (applied.billStatus === 'PARTIALLY_PAID' && bs !== 'PARTIALLY_PAID') return false;
      if (applied.billStatus === 'UNPAID' && bs !== 'UNPAID') return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const pageRows = filtered.slice((page - 1) * perPage, page * perPage);

  const sf = k => e => setFilters(p => ({ ...p, [k]: e.target.value }));
  const search = () => { setApplied({ ...filters }); setPage(1); };
  const reset = () => { const z = { invoiceNo: '', contact: '', from: '', to: '', billStatus: '' }; setFilters(z); setApplied(z); setPage(1); };

  const del = async (id) => {
    if (!confirm('Delete this purchase bill? This action cannot be undone.')) return;
    try { await api.delete('/purchase-invoices/' + id); setDetail(null); load(); }
    catch (e) { setErr(errMsg(e)); }
  };

  if (editing) return <InvoiceForm initial={editing} onSaved={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />;

  return (
    <>
      <div className="page-header" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 18 }}>List Purchase Bills</h2>
      </div>

      {err && <div className="err">{err}</div>}

      {/* Filter panel */}
      <div className="card" style={{ marginBottom: 16, padding: '16px 20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 12 }}>
          <div>
            <label>Invoice Number</label>
            <input value={filters.invoiceNo} onChange={sf('invoiceNo')} placeholder="e.g. INV-001" />
          </div>
          <div>
            <label>Company Name</label>
            <select value={filters.contact} onChange={sf('contact')}>
              <option value="">All Companies</option>
              {companies.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label>From Date</label>
            <input type="date" value={filters.from} onChange={sf('from')} />
          </div>
          <div>
            <label>To Date</label>
            <input type="date" value={filters.to} onChange={sf('to')} />
          </div>
          <div>
            <label>Status</label>
            <select value={filters.billStatus} onChange={sf('billStatus')}>
              <option value="">All</option>
              <option value="ACTIVE">Active</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="DRAFT">Draft</option>
              <option value="PAID">Paid</option>
              <option value="PARTIALLY_PAID">Partially Paid</option>
              <option value="UNPAID">Unpaid</option>
            </select>
          </div>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button onClick={search}>Search</button>
          <button className="secondary" onClick={reset}>Reset</button>
        </div>
      </div>

      {/* Detail view */}
      {detail && (
        <InvoiceDetail
          inv={detail}
          onClose={() => setDetail(null)}
          onEdit={() => { setEditing(detail); setDetail(null); }}
          onDelete={() => del(detail._id)}
        />
      )}

      {/* Table */}
      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div className="loading"><div className="spinner" />Loading...</div>
        ) : (
          <>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 48 }}>Sl.</th>
                    <th>Bill Date</th>
                    <th>Invoice No</th>
                    <th>Company Name</th>
                    <th>Product Names</th>
                    <th className="num">Total Amount</th>
                    <th className="num">GST Amount</th>
                    <th className="num">Paid Amount</th>
                    <th className="num">Balance</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((r, i) => {
                    const paidAmt = r.paidAmount || 0;
                    const balance = Math.max(0, (r.totalPayable || 0) - paidAmt);
                    const products = (r.items || []).map(it => it.itemName).filter(Boolean).join(', ') || '-';
                    return (
                      <tr key={r._id} className="click" onClick={() => setDetail(r)}>
                        <td className="muted" style={{ fontSize: 12 }}>{(page - 1) * perPage + i + 1}</td>
                        <td>{fmtDate(r.billDate)}</td>
                        <td><strong>{r.invoiceNo}</strong></td>
                        <td>{r.contactName}</td>
                        <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={products}>{products}</td>
                        <td className="num"><strong>{inr(r.totalPayable)}</strong></td>
                        <td className="num">{inr(r.totalGst)}</td>
                        <td className="num" style={{ color: 'var(--ok)' }}>{inr(paidAmt)}</td>
                        <td className="num" style={{ color: balance > 0 ? 'var(--bad)' : 'var(--ok)', fontWeight: 700 }}>{inr(balance)}</td>
                        <td><StatusPill inv={r} /></td>
                        <td onClick={e => e.stopPropagation()}>
                          <div className="row" style={{ gap: 4, justifyContent: 'center', flexWrap: 'nowrap' }}>
                            <button className="secondary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => setDetail(r)}>View</button>
                            <button className="secondary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => setEditing(r)}>Edit</button>
                            <button className="danger" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => del(r._id)}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!filtered.length && (
                    <tr><td colSpan={11}>
                      <div className="empty">
                        <div className="empty-icon">🧾</div>
                        <p>No purchase bills found. Create a Purchase Invoice to see it here.</p>
                      </div>
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {filtered.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: '1px solid var(--line)', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--muted)' }}>
                  <span>Rows per page:</span>
                  <select value={perPage} onChange={e => { setPerPage(Number(e.target.value)); setPage(1); }}
                    style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}>
                    {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                  <span>Showing {filtered.length === 0 ? 0 : (page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)} of {filtered.length}</span>
                </div>
                <div className="row" style={{ gap: 4 }}>
                  <button className="secondary" style={{ padding: '4px 10px', fontSize: 12 }} disabled={page === 1} onClick={() => setPage(1)}>«</button>
                  <button className="secondary" style={{ padding: '4px 10px', fontSize: 12 }} disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹</button>
                  <span style={{ fontSize: 13, padding: '0 8px', color: 'var(--ink-2)' }}>Page {page} / {totalPages}</span>
                  <button className="secondary" style={{ padding: '4px 10px', fontSize: 12 }} disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>›</button>
                  <button className="secondary" style={{ padding: '4px 10px', fontSize: 12 }} disabled={page === totalPages} onClick={() => setPage(totalPages)}>»</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

// ── Main Export ───────────────────────────────────────────────────────────────
export default function PurchaseInvoicePage() {
  const [view, setView] = useState('list'); // 'list' | 'new'

  return (
    <>
      {view === 'new' ? (
        <InvoiceForm onSaved={() => setView('list')} onCancel={() => setView('list')} />
      ) : (
        <InvoiceList onNew={() => setView('new')} />
      )}
    </>
  );
}
