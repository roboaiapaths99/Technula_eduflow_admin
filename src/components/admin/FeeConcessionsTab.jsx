import React, { useState, useEffect } from 'react';
import { Award, Trash2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { api } from '../../api';

export default function FeeConcessionsTab({
  schoolId,
  academicYear,
  students = [],
  structures = [],
  onChanged,
}) {
  const [concessions, setConcessions] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [studentId, setStudentId] = useState('');
  const [structureId, setStructureId] = useState('ALL');
  const [concessionType, setConcessionType] = useState('SCHOLARSHIP');
  const [calcMode, setCalcMode] = useState('FIXED');
  const [value, setValue] = useState('');
  const [reason, setReason] = useState('');
  const [approvedBy, setApprovedBy] = useState('Principal');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0]);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const loadConcessions = async () => {
    try {
      const [cRes, aRes] = await Promise.all([
        api.getFeeConcessions({ academic_year: academicYear || undefined }),
        api.getFeeAuditLogs(30).catch(() => []),
      ]);
      setConcessions(cRes?.items || []);
      setAuditLogs(Array.isArray(aRes) ? aRes : []);
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    if (schoolId) loadConcessions();
  }, [schoolId, academicYear]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!studentId || !value || Number(value) <= 0 || !reason.trim()) {
      setError('Student, positive value, and approval reason are required.');
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await api.createFeeConcession({
        student_id: studentId,
        fee_structure_id: structureId === 'ALL' ? null : structureId,
        academic_year: academicYear || undefined,
        concession_type: concessionType,
        calculation_mode: calcMode,
        value: Number(value),
        reason: reason.trim(),
        approved_by: approvedBy.trim() || 'Principal',
        effective_date: effectiveDate,
      });
      setMessage('Concession / scholarship recorded and applied to student ledger.');
      setValue('');
      setReason('');
      loadConcessions();
      if (onChanged) onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRevoke = async (id) => {
    if (!window.confirm('Revoke this concession?')) return;
    try {
      await api.revokeFeeConcession(id);
      setMessage('Concession revoked.');
      loadConcessions();
      if (onChanged) onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const sessionStructures = structures.filter((s) => !academicYear || s.academic_year === academicYear);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {message && (
        <div style={{ padding: '10px 14px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', color: '#166534', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle2 size={16} /> {message}
        </div>
      )}
      {error && (
        <div style={{ padding: '10px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#991b1b', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <div className="tech-card" style={{ padding: '22px' }}>
        <h4 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 12px 0' }}>
          Grant Scholarship, Sibling Discount, Concession or Adjustment
        </h4>
        <form onSubmit={handleSave} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 700 }}>Student</label>
            <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="input-field" style={{ width: '100%', marginTop: '4px' }} required>
              <option value="">-- Select Student --</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.admission_no}) • {s.grade}-{s.section}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 700 }}>Apply To</label>
            <select value={structureId} onChange={(e) => setStructureId(e.target.value)} className="input-field" style={{ width: '100%', marginTop: '4px' }}>
              <option value="ALL">All Mandatory Fees (Session)</option>
              {sessionStructures.map((st) => (
                <option key={st.id} value={st.id}>{st.fee_head} ({st.installment_name}) — ₹{st.total_amount}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 700 }}>Type</label>
            <select value={concessionType} onChange={(e) => setConcessionType(e.target.value)} className="input-field" style={{ width: '100%', marginTop: '4px' }}>
              <option value="SCHOLARSHIP">Merit Scholarship</option>
              <option value="SIBLING_DISCOUNT">Sibling Discount</option>
              <option value="CONCESSION">Individual Concession</option>
              <option value="ADJUSTMENT">Authorized Adjustment</option>
              <option value="REFUND">Fee Refund Credit</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 700 }}>Mode</label>
            <select value={calcMode} onChange={(e) => setCalcMode(e.target.value)} className="input-field" style={{ width: '100%', marginTop: '4px' }}>
              <option value="FIXED">Fixed Amount (₹)</option>
              <option value="PERCENTAGE">Percentage (%)</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 700 }}>{calcMode === 'PERCENTAGE' ? 'Percentage (%)' : 'Amount (₹)'}</label>
            <input type="number" min="1" step="0.01" value={value} onChange={(e) => setValue(e.target.value)} className="input-field" style={{ width: '100%', marginTop: '4px' }} required />
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 700 }}>Approved By</label>
            <input type="text" value={approvedBy} onChange={(e) => setApprovedBy(e.target.value)} className="input-field" style={{ width: '100%', marginTop: '4px' }} required />
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 700 }}>Effective Date</label>
            <input type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} className="input-field" style={{ width: '100%', marginTop: '4px' }} required />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ fontSize: '12px', fontWeight: 700 }}>Approval Reason / Reference</label>
            <input type="text" placeholder="e.g. Academic Merit 2026-27 / Sibling ADM-2026-002" value={reason} onChange={(e) => setReason(e.target.value)} className="input-field" style={{ width: '100%', marginTop: '4px' }} required />
          </div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Award size={15} /> Grant Concession
            </button>
          </div>
        </form>
      </div>

      {/* Active Concessions */}
      <div className="tech-card" style={{ padding: '20px' }}>
        <h4 style={{ fontSize: '15px', fontWeight: 800, marginBottom: '12px' }}>Active Scholarships &amp; Concessions ({concessions.length})</h4>
        {concessions.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', padding: '16px' }}>No concessions granted for this session yet.</div>
        ) : (
          <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Scope</th>
                  <th>Type</th>
                  <th>Value</th>
                  <th>Approved By</th>
                  <th>Effective</th>
                  <th>Reason</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {concessions.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 700 }}>{c.student_name} ({c.admission_no})</td>
                    <td>{c.fee_head} ({c.installment_name})</td>
                    <td><span className="pill pill-primary" style={{ fontSize: '10.5px' }}>{c.concession_type}</span></td>
                    <td style={{ fontWeight: 700, color: '#7c3aed' }}>{c.calculation_mode === 'PERCENTAGE' ? `${c.value}%` : `₹${Number(c.value).toLocaleString('en-IN')}`}</td>
                    <td>{c.approved_by}</td>
                    <td>{c.effective_date}</td>
                    <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{c.reason}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button type="button" onClick={() => handleRevoke(c.id)} className="btn-secondary" style={{ padding: '4px 8px', color: '#dc2626' }}>
                        <Trash2 size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Financial Audit History */}
      <div className="tech-card" style={{ padding: '20px' }}>
        <h4 style={{ fontSize: '15px', fontWeight: 800, marginBottom: '12px' }}>Recent Fee Audit History</h4>
        {auditLogs.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '12.5px' }}>Audit events will appear here as assignments, concessions, and payments are recorded.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
            {auditLogs.map((log) => (
              <div key={log.id} style={{ padding: '8px 12px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '12px', display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                <div>
                  <strong>{log.action}</strong> • {log.user_email || 'System'}
                  <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>{JSON.stringify(log.details)}</div>
                </div>
                <span style={{ color: 'var(--text-muted)', fontSize: '11px', whiteSpace: 'nowrap' }}>
                  {log.created_at ? new Date(log.created_at).toLocaleString('en-IN') : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
