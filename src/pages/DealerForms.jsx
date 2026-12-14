import React, { useState } from 'react';
import api, { errMsg, inr, fmtDate } from '../api.js';

const VEHICLE_BRANDS = ['Hero', 'Honda', 'TVS', 'Bajaj', 'Yamaha', 'Suzuki', 'Royal Enfield', 'KTM', 'Other'];
const FINANCE_COS = ['Bajaj Finance', 'TVS Credit', 'HDFC Bank', 'IDFC FIRST Bank', 'L&T Finance', 'Other'];

// ── Status badge helper ────────────────────────────────────────────────────────
export function StatusBadge({ status }) {
  const map = {
    PAID: 'ok', PARTIALLY_PAID: 'warn', PENDING: '', OVERDUE: 'bad', CANCELLED: 'bad',
  };
  return <span className={`badge ${map[status] || ''}`}>{status?.replace('_', ' ')}</span>;
}

// ── Add/Edit Dealer Form ───────────────────────────────────────────────────────
const emptyDealer = {
  name: '', ownerName: '', contactPerson: '', phone: '', altPhone: '', email: '',
  address: '', city: '', state: '', pinCode: '', gstin: '', pan: '',
  vehicleBrands: [], openingBalance: 0, creditLimit: 0,
  bank: { holder: '', accountNo: '', ifsc: '', bankName: '' },
  commissionPercent: 0, active: true,
};

export function DealerForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(initial || emptyDealer);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setBank = (k) => (e) => setF({ ...f, bank: { ...f.bank, [k]: e.target.value } });
  const toggleBrand = (b) => {
    const brands = f.vehicleBrands.includes(b)
      ? f.vehicleBrands.filter((x) => x !== b)
      : [...f.vehicleBrands, b];
    setF({ ...f, vehicleBrands: brands });
  };

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setSaving(true);
    try { await onSave(f); } catch (x) { setErr(errMsg(x)); }
    setSaving(false);
  };

  return (
    <form onSubmit={submit}>
      {err && <div className="err">{err}</div>}
      <div className="section-title">Dealer Information</div>
      <div className="form" style={{ marginBottom: 14 }}>
        <div><label>Dealer / Showroom Name *</label><input value={f.name} onChange={set('name')} required /></div>
        <div><label>Owner Name</label><input value={f.ownerName} onChange={set('ownerName')} /></div>
        <div><label>Contact Person</label><input value={f.contactPerson} onChange={set('contactPerson')} /></div>
        <div><label>Mobile Number</label><input value={f.phone} onChange={set('phone')} /></div>
        <div><label>Alternate Mobile</label><input value={f.altPhone} onChange={set('altPhone')} /></div>
        <div><label>Email</label><input type="email" value={f.email} onChange={set('email')} /></div>
        <div><label>GST Number</label><input value={f.gstin} onChange={set('gstin')} /></div>
        <div><label>PAN Number</label><input value={f.pan} onChange={set('pan')} /></div>
        <div><label>City</label><input value={f.city} onChange={set('city')} /></div>
        <div><label>State</label><input value={f.state} onChange={set('state')} /></div>
        <div><label>PIN Code</label><input value={f.pinCode} onChange={set('pinCode')} /></div>
        <div><label>Opening Balance (₹)</label><input type="number" value={f.openingBalance} onChange={set('openingBalance')} /></div>
        <div><label>Credit Limit (₹)</label><input type="number" value={f.creditLimit} onChange={set('creditLimit')} /></div>
        <div><label>Commission %</label><input type="number" step="0.01" value={f.commissionPercent} onChange={set('commissionPercent')} /></div>
      </div>
      <div style={{ marginBottom: 14 }}>
        <label>Address</label>
        <textarea rows={2} value={f.address} onChange={set('address')} style={{ resize: 'vertical' }} />
      </div>
      <div className="section-title">Vehicle Brands</div>
      <div className="row" style={{ marginBottom: 14, flexWrap: 'wrap' }}>
        {VEHICLE_BRANDS.map((b) => (
          <label key={b} style={{ display: 'flex', alignItems: 'center', gap: 4, fontWeight: 400, cursor: 'pointer' }}>
            <input type="checkbox" checked={f.vehicleBrands.includes(b)} onChange={() => toggleBrand(b)} style={{ width: 'auto' }} />
            {b}
          </label>
        ))}
      </div>
      <div className="section-title">Bank Details</div>
      <div className="form" style={{ marginBottom: 20 }}>
        <div><label>Account Holder</label><input value={f.bank.holder} onChange={setBank('holder')} /></div>
        <div><label>Bank Name</label><input value={f.bank.bankName} onChange={setBank('bankName')} /></div>
        <div><label>Account Number</label><input value={f.bank.accountNo} onChange={setBank('accountNo')} /></div>
        <div><label>IFSC Code</label><input value={f.bank.ifsc} onChange={setBank('ifsc')} /></div>
      </div>
      <div className="row">
        <button type="submit" disabled={saving}>{saving ? 'Saving…' : (initial ? 'Save Changes' : 'Add Dealer')}</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

// ── Finance Company Form ───────────────────────────────────────────────────────
const emptyFC = { name: '', contactPerson: '', phone: '', email: '', address: '', gstin: '', pan: '', bank: { holder: '', accountNo: '', ifsc: '', bankName: '' }, active: true };

export function FinanceCompanyForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(initial || emptyFC);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setBank = (k) => (e) => setF({ ...f, bank: { ...f.bank, [k]: e.target.value } });

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setSaving(true);
    try { await onSave(f); } catch (x) { setErr(errMsg(x)); }
    setSaving(false);
  };

  return (
    <form onSubmit={submit}>
      {err && <div className="err">{err}</div>}
      <div className="form" style={{ marginBottom: 14 }}>
        <div><label>Company Name *</label>
          <input list="fc-names" value={f.name} onChange={set('name')} required />
          <datalist id="fc-names">{FINANCE_COS.map((n) => <option key={n} value={n} />)}</datalist>
        </div>
        <div><label>Contact Person</label><input value={f.contactPerson} onChange={set('contactPerson')} /></div>
        <div><label>Mobile</label><input value={f.phone} onChange={set('phone')} /></div>
        <div><label>Email</label><input type="email" value={f.email} onChange={set('email')} /></div>
        <div><label>GST Number</label><input value={f.gstin} onChange={set('gstin')} /></div>
        <div><label>PAN Number</label><input value={f.pan} onChange={set('pan')} /></div>
        <div><label>Account Holder</label><input value={f.bank.holder} onChange={setBank('holder')} /></div>
        <div><label>Bank Name</label><input value={f.bank.bankName} onChange={setBank('bankName')} /></div>
        <div><label>Account Number</label><input value={f.bank.accountNo} onChange={setBank('accountNo')} /></div>
        <div><label>IFSC Code</label><input value={f.bank.ifsc} onChange={setBank('ifsc')} /></div>
      </div>
      <div style={{ marginBottom: 20 }}>
        <label>Address</label>
        <textarea rows={2} value={f.address} onChange={set('address')} style={{ resize: 'vertical' }} />
      </div>
      <div className="row">
        <button type="submit" disabled={saving}>{saving ? 'Saving…' : (initial ? 'Save Changes' : 'Add Finance Company')}</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

// ── Vehicle Sale Form ──────────────────────────────────────────────────────────
const emptySale = {
  dealer: '', customerName: '', customerPhone: '', customerAddress: '', customerPan: '',
  vehicleType: 'BIKE', brand: '', model: '', variant: '', colour: '', regNo: '', chassisNo: '', engineNo: '',
  invoiceNo: '', invoiceDate: new Date().toISOString().slice(0, 10),
  vehiclePrice: '', gstAmount: '', discount: 0, totalInvoiceAmount: '',
  downPayment: '', financeCompany: '', financeAppNo: '', loanAccountNo: '',
  financeApprovedAmount: '', expectedFinanceAmount: '',
};

export function VehicleSaleForm({ dealers, financeCompanies, initial, onSave, onCancel }) {
  const [f, setF] = useState(initial ? {
    ...initial,
    invoiceDate: initial.invoiceDate ? new Date(initial.invoiceDate).toISOString().slice(0, 10) : '',
    dealer: initial.dealer?._id || initial.dealer || '',
    financeCompany: initial.financeCompany?._id || initial.financeCompany || '',
  } : emptySale);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => {
    const val = e.target.value;
    const updated = { ...f, [k]: val };
    // Auto-compute total invoice amount
    if (['vehiclePrice', 'gstAmount', 'discount'].includes(k)) {
      const price = parseFloat(k === 'vehiclePrice' ? val : updated.vehiclePrice) || 0;
      const gst = parseFloat(k === 'gstAmount' ? val : updated.gstAmount) || 0;
      const disc = parseFloat(k === 'discount' ? val : updated.discount) || 0;
      updated.totalInvoiceAmount = price + gst - disc;
    }
    setF(updated);
  };

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setSaving(true);
    try { await onSave(f); } catch (x) { setErr(errMsg(x)); }
    setSaving(false);
  };

  return (
    <form onSubmit={submit}>
      {err && <div className="err">{err}</div>}
      <div className="section-title">Dealer</div>
      <div className="form" style={{ marginBottom: 14 }}>
        <div><label>Dealer *</label>
          <select value={f.dealer} onChange={set('dealer')} required>
            <option value="">— Select Dealer —</option>
            {dealers.map((d) => <option key={d._id} value={d._id}>{d.name} ({d.code})</option>)}
          </select>
        </div>
      </div>
      <div className="section-title">Customer Information</div>
      <div className="form" style={{ marginBottom: 14 }}>
        <div><label>Customer Name *</label><input value={f.customerName} onChange={set('customerName')} required /></div>
        <div><label>Mobile Number</label><input value={f.customerPhone} onChange={set('customerPhone')} /></div>
        <div><label>PAN Number</label><input value={f.customerPan} onChange={set('customerPan')} /></div>
        <div><label>Address</label><input value={f.customerAddress} onChange={set('customerAddress')} /></div>
      </div>
      <div className="section-title">Vehicle Information</div>
      <div className="form" style={{ marginBottom: 14 }}>
        <div><label>Vehicle Type</label>
          <select value={f.vehicleType} onChange={set('vehicleType')}>
            {['SCOOTER','BIKE','CAR','OTHER'].map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div><label>Brand</label><input value={f.brand} onChange={set('brand')} /></div>
        <div><label>Model</label><input value={f.model} onChange={set('model')} /></div>
        <div><label>Variant</label><input value={f.variant} onChange={set('variant')} /></div>
        <div><label>Colour</label><input value={f.colour} onChange={set('colour')} /></div>
        <div><label>Registration Number</label><input value={f.regNo} onChange={set('regNo')} /></div>
        <div><label>Chassis Number</label><input value={f.chassisNo} onChange={set('chassisNo')} /></div>
        <div><label>Engine Number</label><input value={f.engineNo} onChange={set('engineNo')} /></div>
      </div>
      <div className="section-title">Invoice Information</div>
      <div className="form" style={{ marginBottom: 14 }}>
        <div><label>Invoice Number</label><input value={f.invoiceNo} onChange={set('invoiceNo')} /></div>
        <div><label>Invoice Date *</label><input type="date" value={f.invoiceDate} onChange={set('invoiceDate')} required /></div>
        <div><label>Vehicle Price (₹) *</label><input type="number" value={f.vehiclePrice} onChange={set('vehiclePrice')} required /></div>
        <div><label>GST Amount (₹)</label><input type="number" value={f.gstAmount} onChange={set('gstAmount')} /></div>
        <div><label>Discount (₹)</label><input type="number" value={f.discount} onChange={set('discount')} /></div>
        <div><label>Total Invoice Amount (₹)</label><input type="number" value={f.totalInvoiceAmount} onChange={set('totalInvoiceAmount')} required /></div>
      </div>
      <div className="section-title">Payment & Finance</div>
      <div className="form" style={{ marginBottom: 20 }}>
        <div><label>Customer Down Payment (₹)</label><input type="number" value={f.downPayment} onChange={set('downPayment')} /></div>
        <div><label>Finance Company</label>
          <select value={f.financeCompany} onChange={set('financeCompany')}>
            <option value="">— None —</option>
            {financeCompanies.map((fc) => <option key={fc._id} value={fc._id}>{fc.name}</option>)}
          </select>
        </div>
        <div><label>Finance Application No.</label><input value={f.financeAppNo} onChange={set('financeAppNo')} /></div>
        <div><label>Loan Account No.</label><input value={f.loanAccountNo} onChange={set('loanAccountNo')} /></div>
        <div><label>Finance Approved Amount (₹)</label><input type="number" value={f.financeApprovedAmount} onChange={set('financeApprovedAmount')} /></div>
        <div><label>Expected Finance Amount (₹)</label><input type="number" value={f.expectedFinanceAmount} onChange={set('expectedFinanceAmount')} /></div>
      </div>
      <div className="row">
        <button type="submit" disabled={saving}>{saving ? 'Saving…' : (initial ? 'Save Changes' : 'Record Sale')}</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

// ── Finance Payment Form ───────────────────────────────────────────────────────
const emptyPayment = {
  paymentDate: new Date().toISOString().slice(0, 10),
  amount: '', mode: 'NEFT', reference: '', bankName: '', remarks: '',
};

export function FinancePaymentForm({ sale, onSave, onCancel }) {
  const [f, setF] = useState(emptyPayment);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const pending = Math.max(0, (sale.financeApprovedAmount || 0) - (sale.financeReceivedTotal || 0));

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setSaving(true);
    try { await onSave(f); } catch (x) { setErr(errMsg(x)); }
    setSaving(false);
  };

  return (
    <form onSubmit={submit}>
      {err && <div className="err">{err}</div>}
      <div style={{ background: 'var(--warn-bg)', border: '1px solid var(--warn)', borderRadius: 7, padding: '10px 14px', marginBottom: 14, fontSize: 13 }}>
        <strong>Invoice:</strong> {sale.invoiceNo || sale.saleNo} &nbsp;|&nbsp;
        <strong>Customer:</strong> {sale.customerName} &nbsp;|&nbsp;
        <strong>Approved:</strong> {inr(sale.financeApprovedAmount)} &nbsp;|&nbsp;
        <strong>Received:</strong> {inr(sale.financeReceivedTotal)} &nbsp;|&nbsp;
        <strong>Pending:</strong> <span style={{ color: 'var(--bad)', fontWeight: 700 }}>{inr(pending)}</span>
      </div>
      <div className="form" style={{ marginBottom: 20 }}>
        <div><label>Payment Date *</label><input type="date" value={f.paymentDate} onChange={set('paymentDate')} required /></div>
        <div><label>Payment Amount (₹) *</label><input type="number" value={f.amount} onChange={set('amount')} required /></div>
        <div><label>Payment Mode</label>
          <select value={f.mode} onChange={set('mode')}>
            {['NEFT','RTGS','IMPS','CHEQUE','OTHER'].map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div><label>Transaction Reference</label><input value={f.reference} onChange={set('reference')} /></div>
        <div><label>Bank Name</label><input value={f.bankName} onChange={set('bankName')} /></div>
        <div><label>Remarks</label><input value={f.remarks} onChange={set('remarks')} /></div>
      </div>
      <div className="row">
        <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Record Payment'}</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
