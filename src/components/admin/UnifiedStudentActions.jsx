import React, { useState } from 'react';
import { PlusCircle, Award, XCircle } from 'lucide-react';
import { api } from '../../api';

export default function UnifiedStudentActions({
  studentId,
  studentDues,
  structures = [],
  academicYear,
  onSuccess,
  onError,
}) {
  const [activeDrawer, setActiveDrawer] = useState(null); // null | 'add_fee' | 'discount'
  const [mode, setMode] = useState('existing'); // 'existing' | 'one_time'
  const [selectedStructId, setSelectedStructId] = useState('');
  const [customAmt, setCustomAmt] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [oneTimeHead, setOneTimeHead] = useState('');
  const [oneTimeAmt, setOneTimeAmt] = useState('');
  const [oneTimeDue, setOneTimeDue] = useState(new Date().toISOString().split('T')[0]);
  const [oneTimeReason, setOneTimeReason] = useState('');

  // Discount drawer state
  const [discStructId, setDiscStructId] = useState('ALL');
  const [discType, setDiscType] = useState('CONCESSION');
  const [discMode, setDiscMode] = useState('FIXED');
  const [discValue, setDiscValue] = useState('');
  const [discApprovedBy, setDiscApprovedBy] = useState('Principal');
  const [discReason, setDiscReason] = useState('');
  const [saving, setSaving] = useState(false);

  const optionalStructures = structures.filter(
    (s) =>
      (!academicYear || s.academic_year === academicYear) &&
      (s.applicability_type !== 'MANDATORY' || s.is_optional)
  );

  const handleAddFeeSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (mode === 'existing') {
        if (!selectedStructId) throw new Error('Select an optional fee plan');
        await api.createFeeAssignments({
          student_ids: [studentId],
          fee_structure_ids: [selectedStructId],
          custom_amount: customAmt !== '' ? Number(customAmt) : null,
          effective_start_date: startDate || null,
          effective_end_date: endDate || null,
        });
        onSuccess('Additional fee assigned to student.');
      } else {
        if (!oneTimeHead.trim() || !oneTimeAmt || Number(oneTimeAmt) <= 0) {
          throw new Error('Enter fee head and positive amount');
        }
        await api.addOneTimeStudentCharge(studentId, {
          fee_head: oneTimeHead.trim(),
          amount: Number(oneTimeAmt),
          due_date: oneTimeDue,
          notes: oneTimeReason.trim() || 'One-time student charge',
          academic_year: academicYear || undefined,
        });
        onSuccess(`One-time charge "${oneTimeHead.trim()}" added.`);
        setOneTimeHead('');
        setOneTimeAmt('');
        setOneTimeReason('');
      }
      setActiveDrawer(null);
    } catch (err) {
      onError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDiscountSubmit = async (e) => {
    e.preventDefault();
    if (!discValue || Number(discValue) <= 0 || !discReason.trim()) {
      onError('Discount value and approval reason are required.');
      return;
    }
    setSaving(true);
    try {
      await api.createFeeConcession({
        student_id: studentId,
        fee_structure_id: discStructId === 'ALL' ? null : discStructId,
        academic_year: academicYear || undefined,
        concession_type: discType,
        calculation_mode: discMode,
        value: Number(discValue),
        reason: discReason.trim(),
        approved_by: discApprovedBy.trim() || 'Principal',
        effective_date: new Date().toISOString().split('T')[0],
      });
      onSuccess('Discount / concession applied to student ledger.');
      setDiscValue('');
      setDiscReason('');
      setActiveDrawer(null);
    } catch (err) {
      onError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ marginTop: '10px' }}>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setActiveDrawer(activeDrawer === 'add_fee' ? null : 'add_fee')}
          className="btn-secondary"
          style={{ fontSize: '12px', padding: '6px 10px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
        >
          <PlusCircle size={13} /> Add Additional Fee
        </button>
        <button
          type="button"
          onClick={() => setActiveDrawer(activeDrawer === 'discount' ? null : 'discount')}
          className="btn-secondary"
          style={{ fontSize: '12px', padding: '6px 10px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
        >
          <Award size={13} /> Apply Discount
        </button>
      </div>

      {activeDrawer === 'add_fee' && (
        <form onSubmit={handleAddFeeSubmit} style={{ marginTop: '10px', padding: '12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #cbd5e1', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '12.5px' }}>Add Additional / Optional Fee</strong>
            <button type="button" onClick={() => setActiveDrawer(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><XCircle size={14} /></button>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" onClick={() => setMode('existing')} className={mode === 'existing' ? 'btn-primary' : 'btn-secondary'} style={{ fontSize: '11.5px', padding: '4px 10px' }}>
              Existing Optional Plan
            </button>
            <button type="button" onClick={() => setMode('one_time')} className={mode === 'one_time' ? 'btn-primary' : 'btn-secondary'} style={{ fontSize: '11.5px', padding: '4px 10px' }}>
              One-Time Student Charge
            </button>
          </div>
          {mode === 'existing' ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <select value={selectedStructId} onChange={(e) => setSelectedStructId(e.target.value)} className="input-field" style={{ gridColumn: '1 / -1', fontSize: '12px' }} required>
                <option value="">-- Select Optional Plan (Transport / Club / Service) --</option>
                {optionalStructures.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fee_head} ({s.installment_name}) • ₹{s.total_amount} {s.service_group_identifier ? `[${s.service_group_identifier}]` : ''}
                  </option>
                ))}
              </select>
              <input type="number" min="0" placeholder="Custom amount ₹ (optional)" value={customAmt} onChange={(e) => setCustomAmt(e.target.value)} className="input-field" style={{ fontSize: '12px' }} />
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-field" style={{ fontSize: '12px' }} title="Effective start date" />
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-field" style={{ fontSize: '12px' }} title="Optional end date" />
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input type="text" placeholder="Charge name (e.g. Excursion / ID Card)" value={oneTimeHead} onChange={(e) => setOneTimeHead(e.target.value)} className="input-field" style={{ fontSize: '12px' }} required />
              <input type="number" min="1" placeholder="Amount ₹" value={oneTimeAmt} onChange={(e) => setOneTimeAmt(e.target.value)} className="input-field" style={{ fontSize: '12px' }} required />
              <input type="date" value={oneTimeDue} onChange={(e) => setOneTimeDue(e.target.value)} className="input-field" style={{ fontSize: '12px' }} />
              <input type="text" placeholder="Reason / Notes" value={oneTimeReason} onChange={(e) => setOneTimeReason(e.target.value)} className="input-field" style={{ fontSize: '12px' }} />
            </div>
          )}
          <button type="submit" disabled={saving} className="btn-primary" style={{ fontSize: '12px', padding: '6px 12px', alignSelf: 'flex-end' }}>
            {saving ? 'Saving...' : 'Assign to Student'}
          </button>
        </form>
      )}

      {activeDrawer === 'discount' && (
        <form onSubmit={handleDiscountSubmit} style={{ marginTop: '10px', padding: '12px', background: '#faf5ff', borderRadius: '8px', border: '1px solid #ddd6fe', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '12.5px', color: '#6d28d9' }}>Apply Scholarship / Concession</strong>
            <button type="button" onClick={() => setActiveDrawer(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><XCircle size={14} /></button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <select value={discStructId} onChange={(e) => setDiscStructId(e.target.value)} className="input-field" style={{ gridColumn: '1 / -1', fontSize: '12px' }}>
              <option value="ALL">All Mandatory Fees (Session)</option>
              {(studentDues?.breakdown || []).map((b) => (
                <option key={b.structure_id} value={b.structure_id}>{b.fee_head} ({b.installment_name}) — Base ₹{b.base_amount}</option>
              ))}
            </select>
            <select value={discType} onChange={(e) => setDiscType(e.target.value)} className="input-field" style={{ fontSize: '12px' }}>
              <option value="CONCESSION">Individual Concession</option>
              <option value="SCHOLARSHIP">Merit Scholarship</option>
              <option value="SIBLING_DISCOUNT">Sibling Discount</option>
              <option value="ADJUSTMENT">Authorized Adjustment</option>
            </select>
            <select value={discMode} onChange={(e) => setDiscMode(e.target.value)} className="input-field" style={{ fontSize: '12px' }}>
              <option value="FIXED">Fixed (₹)</option>
              <option value="PERCENTAGE">Percentage (%)</option>
            </select>
            <input type="number" min="1" step="0.01" placeholder={discMode === 'PERCENTAGE' ? 'Percent %' : 'Amount ₹'} value={discValue} onChange={(e) => setDiscValue(e.target.value)} className="input-field" style={{ fontSize: '12px' }} required />
            <input type="text" placeholder="Approved by" value={discApprovedBy} onChange={(e) => setDiscApprovedBy(e.target.value)} className="input-field" style={{ fontSize: '12px' }} required />
            <input type="text" placeholder="Approval reason" value={discReason} onChange={(e) => setDiscReason(e.target.value)} className="input-field" style={{ gridColumn: '1 / -1', fontSize: '12px' }} required />
          </div>
          <button type="submit" disabled={saving} className="btn-primary" style={{ fontSize: '12px', padding: '6px 12px', alignSelf: 'flex-end' }}>
            {saving ? 'Applying...' : 'Apply Discount'}
          </button>
        </form>
      )}
    </div>
  );
}
