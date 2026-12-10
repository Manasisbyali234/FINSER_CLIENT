import React, { useEffect, useState } from 'react';
import api, { errMsg } from '../api.js';

export default function AuditLog() {
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState('');
  useEffect(() => { api.get('/dashboard/audit').then((r) => setRows(r.data)).catch((e) => setErr(errMsg(e))); }, []);

  return (
    <>
      <div className="page-header">
        <h2>Audit Log</h2>
        <span className="muted" style={{ fontSize: 13 }}>{rows.length} entries</span>
      </div>

      {err && <div className="err">{err}</div>}

      <div className="card" style={{ padding: 0 }}>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>User</th>
                <th>Role</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id}>
                  <td className="muted" style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                    {new Date(r.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td><strong>{r.userName}</strong></td>
                  <td><span className="badge">{r.role?.replace(/_/g, ' ')}</span></td>
                  <td><span className="badge warn">{r.action}</span></td>
                  <td className="muted">{r.entity} <span style={{ fontSize: 11 }}>{r.entityId}</span></td>
                  <td className="muted" style={{ fontSize: 12, maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {JSON.stringify(r.meta)}
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr><td colSpan={6}>
                  <div className="empty"><div className="empty-icon">🔍</div><p>No audit entries</p></div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
