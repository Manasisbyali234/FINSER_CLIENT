import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api, { errMsg, inr, fmtDate } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

// ── helpers ──────────────────────────────────────────────────────────────────
const num = (v) => (v === '' || v == null ? undefined : Number(v));
const maskAadhaar = (v) => v ? v.replace(/\d(?=\d{4})/g, '*') : '';
const maskPan = (v) => v ? v.slice(0, 2) + '***' + v.slice(5) : '';

const STEPS = [
  'Customer Info',
  'Aadhaar',
  'Photograph',
  'PAN Card',
  'Address',
  'Documents',
  'Vehicle & Loan',
  'Review & Submit',
];

const FILE_ACCEPT_IMG = '.jpg,.jpeg,.png';
const FILE_ACCEPT_DOC = '.jpg,.jpeg,.png,.pdf';
const MAX_SIZE_MB = 5;

function validateFile(file) {
  if (!file) return null;
  const ext = file.name.split('.').pop().toLowerCase();
  if (!['jpg', 'jpeg', 'png', 'pdf'].includes(ext)) return 'Only JPG, PNG or PDF allowed';
  if (file.size > MAX_SIZE_MB * 1024 * 1024) return `File must be under ${MAX_SIZE_MB}MB`;
  return null;
}

function toDataUrl(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

// ── reusable sub-components ───────────────────────────────────────────────────
function UploadBox({ label, value, accept, onChange, onRemove, required }) {
  const [err, setErr] = useState('');
  const ref = useRef();
  const handle = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ferr = validateFile(file);
    if (ferr) { setErr(ferr); return; }
    setErr('');
    const url = await toDataUrl(file);
    onChange(url, file.name);
    e.target.value = '';
  };
  return (
    <div>
      <label>{label}{required && <span style={{ color: 'var(--bad)' }}> *</span>}</label>
      {value ? (
        <div style={{ border: '1.5px solid var(--line)', borderRadius: 7, padding: 8, background: '#f9fafb' }}>
          {value.startsWith('data:image') || value.match(/\.(jpg|jpeg|png)/i) ? (
            <img src={value} alt={label} style={{ maxHeight: 120, maxWidth: '100%', borderRadius: 4, display: 'block', marginBottom: 6 }} />
          ) : (
            <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 6 }}>📄 PDF uploaded</div>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="secondary" style={{ fontSize: 12, padding: '4px 10px' }} onClick={() => ref.current.click()}>Replace</button>
            <button type="button" className="danger" style={{ fontSize: 12, padding: '4px 10px' }} onClick={onRemove}>Remove</button>
          </div>
        </div>
      ) : (
        <div
          style={{ border: '1.5px dashed var(--line)', borderRadius: 7, padding: '18px 12px', textAlign: 'center', cursor: 'pointer', background: '#f9fafb' }}
          onClick={() => ref.current.click()}
        >
          <div style={{ fontSize: 22, marginBottom: 4 }}>📁</div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>Click to upload · {accept.replace(/\./g, '').toUpperCase()}</div>
        </div>
      )}
      <input ref={ref} type="file" accept={accept} style={{ display: 'none' }} onChange={handle} />
      {err && <div style={{ color: 'var(--bad)', fontSize: 12, marginTop: 4 }}>{err}</div>}
    </div>
  );
}

function VerifyBadge({ status }) {
  const map = { PENDING: ['warn', '⏳ Pending'], VERIFIED: ['ok', '✓ Verified'], FAILED: ['bad', '✗ Failed'] };
  const [cls, label] = map[status] || map.PENDING;
  return <span className={`badge ${cls}`}>{label}</span>;
}

function StepNav({ step, total, onBack, onNext, onDraft, submitting, isLast }) {
  return (
    <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', marginTop: 24, flexWrap: 'wrap' }}>
      <div style={{ display: 'flex', gap: 8 }}>
        {step > 0 && <button type="button" className="secondary" onClick={onBack}>← Previous</button>}
        <button type="button" className="secondary" onClick={onDraft}>💾 Save Draft</button>
      </div>
      {isLast
        ? <button type="submit" disabled={submitting}>{submitting ? 'Submitting…' : '✔ Submit Application'}</button>
        : <button type="button" onClick={onNext}>Next →</button>
      }
    </div>
  );
}

// ── address block ─────────────────────────────────────────────────────────────
function AddressFields({ prefix, value, onChange }) {
  const f = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="form">
      <div><label>House / Door No.</label><input value={value.houseNo || ''} onChange={f('houseNo')} placeholder="e.g. 12/A" /></div>
      <div><label>Street</label><input value={value.street || ''} onChange={f('street')} /></div>
      <div><label>Area / Locality</label><input value={value.area || ''} onChange={f('area')} /></div>
      <div><label>Village / City</label><input value={value.city || ''} onChange={f('city')} /></div>
      <div><label>Taluk</label><input value={value.taluk || ''} onChange={f('taluk')} /></div>
      <div><label>District</label><input value={value.district || ''} onChange={f('district')} /></div>
      <div><label>State</label><input value={value.state || ''} onChange={f('state')} /></div>
      <div><label>PIN Code</label><input value={value.pincode || ''} onChange={f('pincode')} maxLength={6} pattern="\d{6}" /></div>
    </div>
  );
}

// ── initial state ─────────────────────────────────────────────────────────────
const initVehicle = { category: 'MOTORCYCLE', condition: 'NEW', make: '', model: '', variant: '', exShowroom: '', insurance: '', rto: '', accessories: '', onRoad: '', valuation: '', manufactureYear: '', chassisNo: '', engineNo: '', regNo: '', dealerInvoiceNo: '' };
const initLoan = { amount: '', downPayment: '', tenure: 24, rate: 14, method: 'REDUCING', processingFee: '' };
const initAddr = { houseNo: '', street: '', area: '', city: '', taluk: '', district: '', state: '', pincode: '' };
const initOnboarding = {
  fullName: '', fatherOrHusbandName: '', dob: '', gender: '', mobile: '', alternateMobile: '',
  email: '', maritalStatus: '', occupation: '', annualIncome: '', education: '', nationality: 'Indian',
  aadhaarNumber: '', aadhaarFrontUrl: '', aadhaarBackUrl: '', aadhaarVerificationStatus: 'PENDING',
  panNumber: '', panFrontUrl: '', panVerificationStatus: 'PENDING', panNameAsPerCard: '', panDob: '',
  customerPhotoUrl: '',
  presentAddress: { ...initAddr }, permanentAddress: { ...initAddr }, sameAddress: false,
  additionalDocs: [],
};

// ── main component ────────────────────────────────────────────────────────────
export default function NewApplication() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [sp] = useSearchParams();

  const [step, setStep] = useState(0);
  const [customers, setCustomers] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [customerId, setCustomerId] = useState(sp.get('customer') || '');
  const [dealerId, setDealerId] = useState('');
  const [ob, setOb] = useState({ ...initOnboarding });
  const [vehicle, setVehicle] = useState({ ...initVehicle });
  const [loan, setLoan] = useState({ ...initLoan });
  const [preview, setPreview] = useState(null);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedAppNo, setSubmittedAppNo] = useState('');

  // camera
  const videoRef = useRef();
  const canvasRef = useRef();
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraErr, setCameraErr] = useState('');
  const streamRef = useRef(null);

  useEffect(() => {
    api.get('/customers').then((r) => setCustomers(r.data)).catch(() => {});
    if (user.role !== 'DEALER') api.get('/dealers').then((r) => setDealers(r.data)).catch(() => {});
  }, []);

  // stop camera when leaving photo step
  useEffect(() => {
    if (step !== 2) stopCamera();
  }, [step]);

  const setV = (k) => (e) => setVehicle((v) => ({ ...v, [k]: e.target.value }));
  const setL = (k) => (e) => setLoan((l) => ({ ...l, [k]: e.target.value }));
  const setO = (k) => (val) => setOb((o) => ({ ...o, [k]: val }));
  const setOE = (k) => (e) => setOb((o) => ({ ...o, [k]: e.target.value }));

  const onRoadCalc = useMemo(() =>
    (num(vehicle.exShowroom) || 0) + (num(vehicle.insurance) || 0) + (num(vehicle.rto) || 0) + (num(vehicle.accessories) || 0),
    [vehicle.exShowroom, vehicle.insurance, vehicle.rto, vehicle.accessories]
  );

  // ── camera ──
  const startCamera = async () => {
    setCameraErr('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraOn(true);
    } catch (e) {
      setCameraErr(e.name === 'NotAllowedError' ? 'Camera permission denied. Please allow camera access.' : 'Camera not available on this device.');
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const url = canvas.toDataURL('image/jpeg', 0.85);
    setO('customerPhotoUrl')(url);
    stopCamera();
  };

  // ── validation per step ──
  const validateStep = () => {
    if (step === 0 && !customerId) { setErr('Please select a customer'); return false; }
    if (step === 1) {
      if (ob.aadhaarNumber && !/^\d{12}$/.test(ob.aadhaarNumber)) { setErr('Aadhaar number must be exactly 12 digits'); return false; }
    }
    if (step === 3) {
      if (ob.panNumber && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(ob.panNumber.toUpperCase())) { setErr('Invalid PAN format (e.g. ABCDE1234F)'); return false; }
    }
    return true;
  };

  const next = () => { setErr(''); if (validateStep()) setStep((s) => s + 1); };
  const back = () => { setErr(''); setStep((s) => s - 1); };

  // ── save draft ──
  const saveDraft = async () => {
    setErr(''); setOk('');
    try {
      const payload = buildPayload();
      await api.post('/applications', payload);
      setOk('Draft saved successfully');
    } catch (e) { setErr(errMsg(e)); }
  };

  // ── eligibility preview ──
  const runPreview = async () => {
    setErr('');
    try {
      const p = buildPayload();
      const { data } = await api.post('/applications/preview', { customerId: p.customer, vehicle: p.vehicle, loan: p.loan });
      setPreview(data);
    } catch (e) { setErr(errMsg(e)); }
  };

  const buildPayload = () => {
    const v = vehicle;
    const safeOb = { ...ob };
    // never send full aadhaar in payload key that gets logged; backend strips it
    return {
      customer: customerId,
      dealer: dealerId || undefined,
      vehicle: {
        ...v,
        exShowroom: num(v.exShowroom), insurance: num(v.insurance), rto: num(v.rto),
        accessories: num(v.accessories), onRoad: num(v.onRoad) ?? (onRoadCalc || undefined),
        valuation: num(v.valuation), manufactureYear: num(v.manufactureYear),
      },
      loan: {
        ...loan,
        amount: num(loan.amount), downPayment: num(loan.downPayment),
        tenure: num(loan.tenure), rate: num(loan.rate), processingFee: num(loan.processingFee),
      },
      onboarding: safeOb,
    };
  };

  // ── submit ──
  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setSubmitting(true);
    try {
      const { data } = await api.post('/applications', buildPayload());
      setSubmittedAppNo(data.appNo || data._id);
      setStep(STEPS.length); // success screen
    } catch (x) { setErr(errMsg(x)); }
    finally { setSubmitting(false); }
  };

  // ── success screen ──
  if (submittedAppNo) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 48 }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🎉</div>
        <h2 style={{ marginBottom: 8 }}>Application Submitted!</h2>
        <p style={{ color: 'var(--muted)', marginBottom: 20 }}>Your application has been registered successfully.</p>
        <div style={{ background: 'var(--ok-bg)', color: 'var(--ok-text)', borderRadius: 10, padding: '16px 32px', display: 'inline-block', fontSize: 20, fontWeight: 700, marginBottom: 24 }}>
          Application ID: {submittedAppNo}
        </div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          <button type="button" onClick={() => nav('/applications')}>View All Applications</button>
          <button type="button" className="secondary" onClick={() => { setSubmittedAppNo(''); setStep(0); setOb({ ...initOnboarding }); setVehicle({ ...initVehicle }); setLoan({ ...initLoan }); }}>New Application</button>
        </div>
      </div>
    );
  }

  const stepProps = { step, total: STEPS.length, onBack: back, onNext: next, onDraft: saveDraft, submitting, isLast: step === STEPS.length - 1 };

  return (
    <form onSubmit={submit}>
      <div className="page-header">
        <h2>New Loan Application</h2>
        <div className="row">
          <span className="muted" style={{ fontSize: 13 }}>Step {step + 1} of {STEPS.length}: <strong>{STEPS[step]}</strong></span>
        </div>
      </div>

      {/* Step progress */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 24, overflowX: 'auto' }}>
        {STEPS.map((s, i) => (
          <div key={s} style={{ flex: 1, minWidth: 80, textAlign: 'center', padding: '8px 4px', fontSize: 11, fontWeight: 600, borderBottom: `3px solid ${i === step ? 'var(--brand-2)' : i < step ? 'var(--ok)' : 'var(--line)'}`, color: i === step ? 'var(--brand-2)' : i < step ? 'var(--ok)' : 'var(--muted)', cursor: i < step ? 'pointer' : 'default', whiteSpace: 'nowrap' }}
            onClick={() => i < step && setStep(i)}
          >
            {i < step ? '✓ ' : ''}{s}
          </div>
        ))}
      </div>

      {err && <div className="err">⚠ {err}</div>}
      {ok && <div className="okmsg">✓ {ok}</div>}

      {/* ── STEP 0: Customer Info ── */}
      {step === 0 && <StepCustomerInfo customerId={customerId} setCustomerId={setCustomerId} customers={customers} dealerId={dealerId} setDealerId={setDealerId} dealers={dealers} userRole={user.role} ob={ob} setOE={setOE} stepProps={stepProps} />}

      {/* ── STEP 1: Aadhaar ── */}
      {step === 1 && <StepAadhaar ob={ob} setO={setO} setOE={setOE} stepProps={stepProps} />}

      {/* ── STEP 2: Photograph ── */}
      {step === 2 && <StepPhoto ob={ob} setO={setO} cameraOn={cameraOn} cameraErr={cameraErr} videoRef={videoRef} canvasRef={canvasRef} startCamera={startCamera} stopCamera={stopCamera} capturePhoto={capturePhoto} stepProps={stepProps} />}

      {/* ── STEP 3: PAN ── */}
      {step === 3 && <StepPan ob={ob} setO={setO} setOE={setOE} stepProps={stepProps} />}

      {/* ── STEP 4: Address ── */}
      {step === 4 && <StepAddress ob={ob} setOb={setOb} stepProps={stepProps} />}

      {/* ── STEP 5: Additional Docs ── */}
      {step === 5 && <StepDocs ob={ob} setOb={setOb} stepProps={stepProps} />}

      {/* ── STEP 6: Vehicle & Loan ── */}
      {step === 6 && <StepVehicleLoan vehicle={vehicle} setV={setV} loan={loan} setL={setL} onRoadCalc={onRoadCalc} preview={preview} runPreview={runPreview} stepProps={stepProps} />}

      {/* ── STEP 7: Review & Submit ── */}
      {step === 7 && <StepReview ob={ob} vehicle={vehicle} loan={loan} customerId={customerId} customers={customers} preview={preview} stepProps={stepProps} />}
    </form>
  );
}

// ── Step 0: Customer Basic Information ───────────────────────────────────────
function StepCustomerInfo({ customerId, setCustomerId, customers, dealerId, setDealerId, dealers, userRole, ob, setOE, stepProps }) {
  return (
    <div>
      <div className="card">
        <h3>Applicant Selection</h3>
        <div className="form">
          <div>
            <label>Customer <span style={{ color: 'var(--bad)' }}>*</span></label>
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
              <option value="">Select customer…</option>
              {customers.map((c) => <option key={c._id} value={c._id}>{c.customerNo} · {c.name}</option>)}
            </select>
          </div>
          {userRole !== 'DEALER' && (
            <div>
              <label>Dealer</label>
              <select value={dealerId} onChange={(e) => setDealerId(e.target.value)}>
                <option value="">None</option>
                {dealers.map((d) => <option key={d._id} value={d._id}>{d.code} · {d.name}</option>)}
              </select>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Personal Information</h3>
        <div className="form">
          <div><label>Full Name <span style={{ color: 'var(--bad)' }}>*</span></label><input value={ob.fullName} onChange={setOE('fullName')} placeholder="As per official documents" /></div>
          <div><label>Father's / Husband's Name</label><input value={ob.fatherOrHusbandName} onChange={setOE('fatherOrHusbandName')} /></div>
          <div><label>Date of Birth</label><input type="date" value={ob.dob} onChange={setOE('dob')} /></div>
          <div>
            <label>Gender</label>
            <select value={ob.gender} onChange={setOE('gender')}>
              <option value="">Select…</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div><label>Mobile Number <span style={{ color: 'var(--bad)' }}>*</span></label><input type="tel" value={ob.mobile} onChange={setOE('mobile')} maxLength={10} placeholder="10-digit mobile" /></div>
          <div><label>Alternate Mobile</label><input type="tel" value={ob.alternateMobile} onChange={setOE('alternateMobile')} maxLength={10} /></div>
          <div><label>Email Address</label><input type="email" value={ob.email} onChange={setOE('email')} /></div>
          <div>
            <label>Marital Status</label>
            <select value={ob.maritalStatus} onChange={setOE('maritalStatus')}>
              <option value="">Select…</option>
              <option value="SINGLE">Single</option>
              <option value="MARRIED">Married</option>
              <option value="DIVORCED">Divorced</option>
              <option value="WIDOWED">Widowed</option>
            </select>
          </div>
          <div><label>Occupation</label><input value={ob.occupation} onChange={setOE('occupation')} /></div>
          <div><label>Annual Income (₹)</label><input type="number" value={ob.annualIncome} onChange={setOE('annualIncome')} /></div>
          <div>
            <label>Education</label>
            <select value={ob.education} onChange={setOE('education')}>
              <option value="">Select…</option>
              <option>Below 10th</option>
              <option>10th Pass</option>
              <option>12th Pass</option>
              <option>Diploma</option>
              <option>Graduate</option>
              <option>Post Graduate</option>
            </select>
          </div>
          <div><label>Nationality</label><input value={ob.nationality} onChange={setOE('nationality')} /></div>
        </div>
      </div>
      <StepNav {...stepProps} />
    </div>
  );
}

// ── Step 1: Aadhaar ───────────────────────────────────────────────────────────
function StepAadhaar({ ob, setO, setOE, stepProps }) {
  const [verifying, setVerifying] = useState(false);
  const AADHAAR_API = import.meta.env.VITE_AADHAAR_API_URL;

  const verifyAadhaar = async () => {
    if (!AADHAAR_API) {
      alert('Aadhaar verification API is not configured. Document upload recorded as Pending.');
      return;
    }
    if (!/^\d{12}$/.test(ob.aadhaarNumber)) { alert('Enter a valid 12-digit Aadhaar number first'); return; }
    setVerifying(true);
    try {
      const { data } = await api.post('/integrations/aadhaar/verify', { aadhaarNumber: ob.aadhaarNumber });
      setO('aadhaarVerificationStatus')(data.status === 'success' ? 'VERIFIED' : 'FAILED');
    } catch {
      setO('aadhaarVerificationStatus')('FAILED');
    } finally { setVerifying(false); }
  };

  return (
    <div>
      <div className="card">
        <h3>Aadhaar Card Details</h3>
        <div style={{ background: 'var(--warn-bg)', color: 'var(--warn-text)', borderRadius: 7, padding: '10px 14px', fontSize: 13, marginBottom: 16 }}>
          ⚠ Aadhaar number is masked after entry and only the last 4 digits are stored, in compliance with UIDAI guidelines.
        </div>
        <div className="form">
          <div>
            <label>Aadhaar Number (12 digits)</label>
            <input
              value={ob.aadhaarNumber}
              onChange={setOE('aadhaarNumber')}
              maxLength={12}
              pattern="\d{12}"
              placeholder="Enter 12-digit Aadhaar number"
              autoComplete="off"
            />
            {ob.aadhaarNumber && ob.aadhaarNumber.length === 12 && (
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>Stored as: {maskAadhaar(ob.aadhaarNumber)}</div>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
            <div style={{ flex: 1 }}>
              <label>Verification Status</label>
              <VerifyBadge status={ob.aadhaarVerificationStatus} />
            </div>
            <button type="button" onClick={verifyAadhaar} disabled={verifying} style={{ marginBottom: 2 }}>
              {verifying ? 'Verifying…' : '🔍 Verify Aadhaar'}
            </button>
          </div>
        </div>
        {!AADHAAR_API && (
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>
            OTP-based Aadhaar verification requires a licensed UIDAI/KUA provider. Configure <code>VITE_AADHAAR_API_URL</code> to enable it.
          </div>
        )}
      </div>

      <div className="card">
        <h3>Aadhaar Card Images</h3>
        <div className="form" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
          <UploadBox
            label="Aadhaar Front Side"
            value={ob.aadhaarFrontUrl}
            accept={FILE_ACCEPT_IMG}
            onChange={(url) => setO('aadhaarFrontUrl')(url)}
            onRemove={() => setO('aadhaarFrontUrl')('')}
          />
          <UploadBox
            label="Aadhaar Back Side"
            value={ob.aadhaarBackUrl}
            accept={FILE_ACCEPT_IMG}
            onChange={(url) => setO('aadhaarBackUrl')(url)}
            onRemove={() => setO('aadhaarBackUrl')('')}
          />
        </div>
      </div>
      <StepNav {...stepProps} />
    </div>
  );
}

// ── Step 2: Customer Photograph ───────────────────────────────────────────────
function StepPhoto({ ob, setO, cameraOn, cameraErr, videoRef, canvasRef, startCamera, stopCamera, capturePhoto, stepProps }) {
  return (
    <div>
      <div className="card">
        <h3>Customer Photograph</h3>
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          {/* Preview */}
          <div style={{ flex: '0 0 160px' }}>
            {ob.customerPhotoUrl ? (
              <div>
                <img src={ob.customerPhotoUrl} alt="Customer" style={{ width: 160, height: 160, objectFit: 'cover', borderRadius: 10, border: '2px solid var(--line)', display: 'block' }} />
                <button type="button" className="danger" style={{ marginTop: 8, width: '100%', fontSize: 12 }} onClick={() => setO('customerPhotoUrl')('')}>Remove</button>
              </div>
            ) : (
              <div style={{ width: 160, height: 160, borderRadius: 10, border: '2px dashed var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', fontSize: 13, background: '#f9fafb' }}>
                No photo
              </div>
            )}
          </div>

          {/* Camera / Upload controls */}
          <div style={{ flex: 1, minWidth: 240 }}>
            {cameraErr && <div className="err" style={{ marginBottom: 12 }}>{cameraErr}</div>}

            {cameraOn ? (
              <div>
                <video ref={videoRef} autoPlay playsInline style={{ width: '100%', maxWidth: 360, borderRadius: 8, border: '2px solid var(--brand-2)', display: 'block', marginBottom: 10 }} />
                <canvas ref={canvasRef} style={{ display: 'none' }} />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" onClick={capturePhoto}>📸 Capture Photo</button>
                  <button type="button" className="secondary" onClick={stopCamera}>Cancel</button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <button type="button" onClick={startCamera} style={{ alignSelf: 'flex-start' }}>📷 Open Camera</button>
                <div style={{ color: 'var(--muted)', fontSize: 12 }}>— or —</div>
                <UploadBox
                  label="Upload Photo from Device"
                  value={ob.customerPhotoUrl}
                  accept={FILE_ACCEPT_IMG}
                  onChange={(url) => setO('customerPhotoUrl')(url)}
                  onRemove={() => setO('customerPhotoUrl')('')}
                />
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Camera works on HTTPS or localhost. Ensure browser permission is granted.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <StepNav {...stepProps} />
    </div>
  );
}

// ── Step 3: PAN Card ──────────────────────────────────────────────────────────
function StepPan({ ob, setO, setOE, stepProps }) {
  const [verifying, setVerifying] = useState(false);
  const PAN_API = import.meta.env.VITE_PAN_API_URL;

  const verifyPan = async () => {
    if (!PAN_API) {
      alert('PAN verification API is not configured. Document upload recorded as Pending.');
      return;
    }
    const pan = ob.panNumber.toUpperCase();
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) { alert('Enter a valid PAN number first'); return; }
    setVerifying(true);
    try {
      const { data } = await api.post('/integrations/pan/verify', { panNumber: pan });
      setO('panVerificationStatus')(data.status === 'success' ? 'VERIFIED' : 'FAILED');
      if (data.name) setO('panNameAsPerCard')(data.name);
      if (data.dob) setO('panDob')(data.dob);
    } catch {
      setO('panVerificationStatus')('FAILED');
    } finally { setVerifying(false); }
  };

  return (
    <div>
      <div className="card">
        <h3>PAN Card Details</h3>
        <div className="form">
          <div>
            <label>PAN Number</label>
            <input
              value={ob.panNumber}
              onChange={(e) => setO('panNumber')(e.target.value.toUpperCase())}
              maxLength={10}
              placeholder="e.g. ABCDE1234F"
              autoComplete="off"
            />
            {ob.panNumber && ob.panNumber.length === 10 && (
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>Displayed as: {maskPan(ob.panNumber)}</div>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
            <div style={{ flex: 1 }}>
              <label>Verification Status</label>
              <VerifyBadge status={ob.panVerificationStatus} />
            </div>
            <button type="button" onClick={verifyPan} disabled={verifying} style={{ marginBottom: 2 }}>
              {verifying ? 'Verifying…' : '🔍 Verify PAN'}
            </button>
          </div>
          <div><label>Name as per PAN</label><input value={ob.panNameAsPerCard} onChange={setOE('panNameAsPerCard')} placeholder="Auto-filled on verification" /></div>
          <div><label>Date of Birth as per PAN</label><input type="date" value={ob.panDob} onChange={setOE('panDob')} /></div>
        </div>
        {!PAN_API && (
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>
            PAN verification requires an authorised NSDL/CDSL provider. Configure <code>VITE_PAN_API_URL</code> to enable it.
          </div>
        )}
      </div>

      <div className="card">
        <h3>PAN Card Image</h3>
        <div style={{ maxWidth: 320 }}>
          <UploadBox
            label="PAN Card Front"
            value={ob.panFrontUrl}
            accept={FILE_ACCEPT_IMG}
            onChange={(url) => setO('panFrontUrl')(url)}
            onRemove={() => setO('panFrontUrl')('')}
          />
        </div>
      </div>
      <StepNav {...stepProps} />
    </div>
  );
}

// ── Step 4: Address ───────────────────────────────────────────────────────────
function StepAddress({ ob, setOb, stepProps }) {
  const toggleSame = (e) => {
    const same = e.target.checked;
    setOb((o) => ({ ...o, sameAddress: same, permanentAddress: same ? { ...o.presentAddress } : { ...initAddr } }));
  };

  const setPresentAddr = (val) => {
    setOb((o) => ({ ...o, presentAddress: val, permanentAddress: o.sameAddress ? val : o.permanentAddress }));
  };

  return (
    <div>
      <div className="card">
        <h3>Present Address</h3>
        <AddressFields value={ob.presentAddress} onChange={setPresentAddr} />
      </div>

      <div className="card">
        <h3>Permanent Address</h3>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, cursor: 'pointer', fontWeight: 500 }}>
          <input type="checkbox" checked={ob.sameAddress} onChange={toggleSame} style={{ width: 'auto' }} />
          Same as Present Address
        </label>
        {!ob.sameAddress && (
          <AddressFields value={ob.permanentAddress} onChange={(val) => setOb((o) => ({ ...o, permanentAddress: val }))} />
        )}
      </div>
      <StepNav {...stepProps} />
    </div>
  );
}

// ── Step 5: Additional Documents ─────────────────────────────────────────────
const DOC_TYPES = ['VOTER_ID', 'DRIVING_LICENCE', 'PASSPORT', 'RATION_CARD', 'ADDRESS_PROOF', 'OTHER'];

function StepDocs({ ob, setOb, stepProps }) {
  const [docType, setDocType] = useState('VOTER_ID');
  const [fileErr, setFileErr] = useState('');

  const addDoc = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ferr = validateFile(file);
    if (ferr) { setFileErr(ferr); return; }
    setFileErr('');
    const url = await toDataUrl(file);
    setOb((o) => ({ ...o, additionalDocs: [...(o.additionalDocs || []), { docType, fileName: file.name, url }] }));
    e.target.value = '';
  };

  const removeDoc = (i) => setOb((o) => ({ ...o, additionalDocs: o.additionalDocs.filter((_, idx) => idx !== i) }));

  const replaceDoc = async (i, e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ferr = validateFile(file);
    if (ferr) { setFileErr(ferr); return; }
    const url = await toDataUrl(file);
    setOb((o) => {
      const docs = [...o.additionalDocs];
      docs[i] = { ...docs[i], url, fileName: file.name };
      return { ...o, additionalDocs: docs };
    });
    e.target.value = '';
  };

  return (
    <div>
      <div className="card">
        <h3>Additional Documents</h3>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', marginBottom: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 180 }}>
            <label>Document Type</label>
            <select value={docType} onChange={(e) => setDocType(e.target.value)}>
              {DOC_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', background: 'var(--brand-2)', color: '#fff', borderRadius: 7, padding: '9px 16px', fontWeight: 600, fontSize: 13.5 }}>
            📎 Add Document
            <input type="file" accept={FILE_ACCEPT_DOC} style={{ display: 'none' }} onChange={addDoc} />
          </label>
        </div>
        {fileErr && <div style={{ color: 'var(--bad)', fontSize: 12, marginBottom: 8 }}>{fileErr}</div>}

        {ob.additionalDocs?.length === 0 && (
          <div className="empty"><div className="empty-icon">📂</div><p>No documents added yet</p></div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
          {ob.additionalDocs?.map((doc, i) => (
              <div key={i} style={{ border: '1.5px solid var(--line)', borderRadius: 8, padding: 10, background: '#f9fafb' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--brand-2)', marginBottom: 6 }}>{doc.docType.replace(/_/g, ' ')}</div>
                {doc.url?.startsWith('data:image') ? (
                  <img src={doc.url} alt={doc.docType} style={{ width: '100%', height: 100, objectFit: 'cover', borderRadius: 4, marginBottom: 6 }} />
                ) : (
                  <div style={{ height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, marginBottom: 6 }}>📄</div>
                )}
                <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8, wordBreak: 'break-all' }}>{doc.fileName}</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <label style={{ flex: 1, textAlign: 'center', cursor: 'pointer', background: '#f3f4f6', color: 'var(--ink-2)', borderRadius: 5, padding: '4px 0', fontSize: 11, fontWeight: 600, border: '1.5px solid var(--line)' }}>
                    Replace
                    <input type="file" accept={FILE_ACCEPT_DOC} style={{ display: 'none' }} onChange={(e) => replaceDoc(i, e)} />
                  </label>
                  <button type="button" className="danger" style={{ flex: 1, fontSize: 11, padding: '4px 0' }} onClick={() => removeDoc(i)}>Remove</button>
                </div>
              </div>
          ))}
        </div>
      </div>
      <StepNav {...stepProps} />
    </div>
  );
}

// ── Step 6: Vehicle & Loan ────────────────────────────────────────────────────
function StepVehicleLoan({ vehicle: v, setV, loan, setL, onRoadCalc, preview, runPreview, stepProps }) {
  return (
    <div>
      <div className="card">
        <h3>Vehicle Details</h3>
        <div className="form">
          <div><label>Condition</label><select value={v.condition} onChange={setV('condition')}><option>NEW</option><option>USED</option></select></div>
          <div><label>Category</label><select value={v.category} onChange={setV('category')}><option>MOTORCYCLE</option><option>SCOOTER</option><option>ELECTRIC</option></select></div>
          <div><label>Make <span style={{ color: 'var(--bad)' }}>*</span></label><input value={v.make} onChange={setV('make')} required /></div>
          <div><label>Model <span style={{ color: 'var(--bad)' }}>*</span></label><input value={v.model} onChange={setV('model')} required /></div>
          <div><label>Variant</label><input value={v.variant} onChange={setV('variant')} /></div>
          <div><label>Ex-showroom (₹)</label><input type="number" value={v.exShowroom} onChange={setV('exShowroom')} /></div>
          <div><label>Insurance (₹)</label><input type="number" value={v.insurance} onChange={setV('insurance')} /></div>
          <div><label>RTO (₹)</label><input type="number" value={v.rto} onChange={setV('rto')} /></div>
          <div><label>Accessories (₹)</label><input type="number" value={v.accessories} onChange={setV('accessories')} /></div>
          <div>
            <label>On-road price (₹) <span className="muted" style={{ fontWeight: 400 }}>auto: {inr(onRoadCalc)}</span></label>
            <input type="number" value={v.onRoad} onChange={setV('onRoad')} placeholder={onRoadCalc || ''} />
          </div>
          {v.condition === 'USED' && <>
            <div><label>Valuation (₹)</label><input type="number" value={v.valuation} onChange={setV('valuation')} /></div>
            <div><label>Manufacture Year</label><input type="number" value={v.manufactureYear} onChange={setV('manufactureYear')} /></div>
            <div><label>Registration No.</label><input value={v.regNo} onChange={setV('regNo')} /></div>
          </>}
          <div><label>Chassis No.</label><input value={v.chassisNo} onChange={setV('chassisNo')} /></div>
          <div><label>Engine No.</label><input value={v.engineNo} onChange={setV('engineNo')} /></div>
          <div><label>Dealer Invoice No.</label><input value={v.dealerInvoiceNo} onChange={setV('dealerInvoiceNo')} /></div>
        </div>
      </div>

      <div className="card">
        <h3>Loan Terms</h3>
        <div className="form">
          <div><label>Loan Amount (₹) <span style={{ color: 'var(--bad)' }}>*</span></label><input type="number" value={loan.amount} onChange={setL('amount')} required /></div>
          <div><label>Down Payment (₹)</label><input type="number" value={loan.downPayment} onChange={setL('downPayment')} /></div>
          <div><label>Tenure (months) <span style={{ color: 'var(--bad)' }}>*</span></label><input type="number" value={loan.tenure} onChange={setL('tenure')} required /></div>
          <div><label>Rate (% p.a.) <span style={{ color: 'var(--bad)' }}>*</span></label><input type="number" step="0.01" value={loan.rate} onChange={setL('rate')} required /></div>
          <div><label>Interest Method</label><select value={loan.method} onChange={setL('method')}><option>REDUCING</option><option>FLAT</option></select></div>
          <div><label>Processing Fee (₹)</label><input type="number" value={loan.processingFee} onChange={setL('processingFee')} /></div>
        </div>
        <div style={{ marginTop: 14 }}>
          <button type="button" className="secondary" onClick={runPreview}>📊 Check Eligibility & EMI</button>
        </div>
      </div>

      {preview && (
        <div className="card">
          <h3>Eligibility Preview</h3>
          <div className="row" style={{ marginBottom: 12 }}>
            <span className={`badge ${preview.eligibility.recommendation === 'ELIGIBLE' ? 'ok' : 'warn'}`}>{preview.eligibility.recommendation}</span>
            <span>EMI <strong>{inr(preview.eligibility.emi)}</strong></span>
            <span className="muted">FOIR {preview.eligibility.foir ?? '—'}</span>
            <span className="muted">LTV {preview.eligibility.ltv ?? '—'}</span>
          </div>
          {preview.eligibility.reasons.map((r) => <div key={r} className="muted" style={{ fontSize: 13 }}>• {r}</div>)}
          <details style={{ marginTop: 12 }}>
            <summary style={{ cursor: 'pointer', fontSize: 13, color: 'var(--brand-2)', fontWeight: 600 }}>
              Repayment schedule ({preview.schedule.length} instalments)
            </summary>
            <div className="scroll" style={{ marginTop: 10 }}>
              <table>
                <thead><tr><th>#</th><th>Due Date</th><th className="num">EMI</th><th className="num">Principal</th><th className="num">Interest</th><th className="num">Balance</th></tr></thead>
                <tbody>
                  {preview.schedule.map((s) => (
                    <tr key={s.no}>
                      <td className="muted">{s.no}</td><td>{fmtDate(s.dueDate)}</td>
                      <td className="num">{inr(s.emi)}</td><td className="num">{inr(s.principal)}</td>
                      <td className="num">{inr(s.interest)}</td><td className="num">{inr(s.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      )}
      <StepNav {...stepProps} />
    </div>
  );
}

// ── Step 7: Review & Submit ───────────────────────────────────────────────────
function StepReview({ ob, vehicle, loan, customerId, customers, preview, stepProps }) {
  const customer = customers.find((c) => c._id === customerId);
  const Row = ({ label, value }) => value ? (
    <div style={{ display: 'flex', gap: 12, padding: '6px 0', borderBottom: '1px solid var(--line)', fontSize: 13 }}>
      <span style={{ color: 'var(--muted)', minWidth: 180, flexShrink: 0 }}>{label}</span>
      <span style={{ fontWeight: 500 }}>{value}</span>
    </div>
  ) : null;

  return (
    <div>
      <div className="card">
        <h3>Review: Customer</h3>
        <Row label="Selected Customer" value={customer ? `${customer.customerNo} · ${customer.name}` : customerId} />
        <Row label="Full Name" value={ob.fullName} />
        <Row label="Father / Husband Name" value={ob.fatherOrHusbandName} />
        <Row label="Date of Birth" value={ob.dob} />
        <Row label="Gender" value={ob.gender} />
        <Row label="Mobile" value={ob.mobile} />
        <Row label="Email" value={ob.email} />
        <Row label="Occupation" value={ob.occupation} />
        <Row label="Annual Income" value={ob.annualIncome ? inr(ob.annualIncome) : ''} />
      </div>

      <div className="card">
        <h3>Review: Identity Documents</h3>
        <Row label="Aadhaar (last 4)" value={ob.aadhaarNumber ? `****${ob.aadhaarNumber.slice(-4)}` : ''} />
        <Row label="Aadhaar Verification" value={ob.aadhaarVerificationStatus} />
        <Row label="Aadhaar Front" value={ob.aadhaarFrontUrl ? '✓ Uploaded' : '—'} />
        <Row label="Aadhaar Back" value={ob.aadhaarBackUrl ? '✓ Uploaded' : '—'} />
        <Row label="PAN Number" value={ob.panNumber ? maskPan(ob.panNumber) : ''} />
        <Row label="PAN Verification" value={ob.panVerificationStatus} />
        <Row label="PAN Name" value={ob.panNameAsPerCard} />
        <Row label="Customer Photo" value={ob.customerPhotoUrl ? '✓ Captured/Uploaded' : '—'} />
      </div>

      <div className="card">
        <h3>Review: Address</h3>
        <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>PRESENT</div>
        {Object.entries(ob.presentAddress || {}).map(([k, v]) => v ? <Row key={k} label={k} value={v} /> : null)}
        {!ob.sameAddress && <>
          <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--muted)', margin: '12px 0 6px' }}>PERMANENT</div>
          {Object.entries(ob.permanentAddress || {}).map(([k, v]) => v ? <Row key={k} label={k} value={v} /> : null)}
        </>}
        {ob.sameAddress && <div style={{ fontSize: 13, color: 'var(--muted)' }}>Permanent address same as present</div>}
      </div>

      <div className="card">
        <h3>Review: Additional Documents</h3>
        {ob.additionalDocs?.length ? (
          ob.additionalDocs.map((d, i) => <Row key={i} label={d.docType.replace(/_/g, ' ')} value={d.fileName} />)
        ) : <div style={{ color: 'var(--muted)', fontSize: 13 }}>No additional documents uploaded</div>}
      </div>

      <div className="card">
        <h3>Review: Vehicle & Loan</h3>
        <Row label="Make / Model" value={[vehicle.make, vehicle.model, vehicle.variant].filter(Boolean).join(' ')} />
        <Row label="Condition" value={vehicle.condition} />
        <Row label="Loan Amount" value={loan.amount ? inr(loan.amount) : ''} />
        <Row label="Tenure" value={loan.tenure ? `${loan.tenure} months` : ''} />
        <Row label="Rate" value={loan.rate ? `${loan.rate}% p.a.` : ''} />
        <Row label="Method" value={loan.method} />
        {preview && <Row label="EMI" value={inr(preview.eligibility.emi)} />}
      </div>

      <div style={{ background: 'var(--warn-bg)', color: 'var(--warn-text)', borderRadius: 8, padding: '12px 16px', fontSize: 13, marginBottom: 16 }}>
        ⚠ Please review all details carefully before submitting. Once submitted, the application will be registered and cannot be edited without credit officer approval.
      </div>

      <StepNav {...stepProps} />
    </div>
  );
}
