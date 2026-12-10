import React, { useEffect, useState } from 'react';
import api, { errMsg, inr } from '../api.js';

const Stat = ({ l, v, sub, accent }) => (
  <div className="card stat" style={accent ? { '--accent': accent } : {}}>
    <div className="l">{l}</div>
    <div className="v">{v}</div>
    {sub && <div className="sub">{sub}</div>}
  </div>
);

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get('/dashboard').then((r) => setD(r.data)).catch((e) => setErr(errMsg(e))); }, []);

  if (err) return <div className="err">{err}</div>;
  if (!d) return <div className="loading"><div className="spinner" />Loading dashboard…</div>;

  return (
    <>
      <div className="page-header">
        <h2>Dashboard</h2>
        <span className="muted" style={{ fontSize: 13 }}>Head Office · Live data</span>
      </div>

      <div className="grid g4">
        <Stat l="Portfolio Outstanding" v={inr(d.portfolioOutstanding)} />
        <Stat l="Overdue Amount" v={inr(d.overdueAmount)} sub="Across all buckets" />
        <Stat l="Active Loans" v={d.activeLoans} />
        <Stat l="Gross NPA" v={`${d.grossNpaPercent}%`} sub="Of portfolio" />
        <Stat l="Disbursed This Month" v={inr(d.disbursedThisMonth)} sub={`${d.disbursedCountThisMonth} loans`} />
        <Stat l="Collected This Month" v={inr(d.collectedThisMonth)} />
        <Stat l="Active Dealers" v={d.activeDealers} />
      </div>

      <div className="grid g2">
        <div className="card">
          <h3>Application Funnel</h3>
          <table>
            <thead>
              <tr>
                <th>Status</th>
                <th className="num">Count</th>
                <th className="num">Amount</th>
              </tr>
            </thead>
            <tbody>
              {d.funnel.map((f) => (
                <tr key={f._id}>
                  <td><span className="badge">{f._id}</span></td>
                  <td className="num">{f.count}</td>
                  <td className="num">{inr(f.amount)}</td>
                </tr>
              ))}
              {!d.funnel.length && (
                <tr><td colSpan={3} className="muted" style={{ textAlign: 'center', padding: 24 }}>No applications</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h3>Portfolio by DPD Bucket</h3>
          <table>
            <thead>
              <tr>
                <th>Bucket</th>
                <th className="num">Outstanding Principal</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(d.buckets).map(([k, v]) => (
                <tr key={k}>
                  <td>
                    <span className={`badge ${k === 'CURRENT' ? 'ok' : k === '1-30' ? 'warn' : 'bad'}`}>{k}</span>
                  </td>
                  <td className="num">{inr(v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
