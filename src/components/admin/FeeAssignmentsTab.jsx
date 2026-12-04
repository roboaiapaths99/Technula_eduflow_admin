import React, { useState, useEffect } from 'react';
import { Upload, Download, UserPlus, XCircle, AlertCircle, CheckCircle2 } from 'lucide-react';
import { api } from '../../api';

export default function FeeAssignmentsTab({
  schoolId,
  academicYear,
  students = [],
  structures = [],
  onChanged,
}) {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterGrade, setFilterGrade] = useState('ALL');
  const [filterSection, setFilterSection] = useState('ALL');
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [selectedStructureIds, setSelectedStructureIds] = useState([]);
  const [customAmount, setCustomAmount] = useState('');
  const [serviceGroup, setServiceGroup] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [prorationFactor, setProrationFactor] = useState('1.0');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  // CSV Preview state
  const [csvFile, setCsvFile] = useState(null);
  const [csvPreview, setCsvPreview] = useState(null);
  const [confirmRemovals, setConfirmRemovals] = useState(false);
  const [importingCsv, setImportingCsv] = useState(false);

  const loadAssignments = async () => {
    setLoading(true);
    try {
      const res = await api.getFeeAssignments({
        academic_year: academicYear || undefined,
        grade: filterGrade,
        section: filterSection,
        include_inactive: true,
      });
      setAssignments(res?.items || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (schoolId) loadAssignments();
  }, [schoolId, academicYear, filterGrade, filterSection]);

  const filteredStudents = students.filter((s) => {
    if (filterGrade !== 'ALL' && (s.grade || '').toUpperCase() !== filterGrade.toUpperCase()) return false;
    if (filterSection !== 'ALL' && (s.section || '').toUpperCase() !== filterSection.toUpperCase()) return false;
    return true;
  });

  const assignableStructures = structures.filter(
    (st) => !academicYear || st.academic_year === academicYear
  );

  const toggleStudent = (id) => {
    setSelectedStudentIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleStructure = (id) => {
    setSelectedStructureIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (selectedStudentIds.length === 0 || selectedStructureIds.length === 0) {
      setError('Select at least one student and one fee structure.');
      return;
    }
    setError(null);
    setMessage(null);
    try {
      const res = await api.createFeeAssignments({
        student_ids: selectedStudentIds,
        fee_structure_ids: selectedStructureIds,
        custom_amount: customAmount !== '' ? Number(customAmount) : null,
        service_group_identifier: serviceGroup.trim() || null,
        effective_start_date: startDate || null,
        effective_end_date: endDate || null,
        proration_factor: Number(prorationFactor) || 1.0,
        notes: notes.trim() || null,
      });
      setMessage(`Assigned ${res.created} fee obligation(s)${res.skipped_duplicates ? ` (${res.skipped_duplicates} duplicate(s) skipped)` : ''}.`);
      setSelectedStudentIds([]);
      setCustomAmount('');
      setNotes('');
      loadAssignments();
      if (onChanged) onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDiscontinue = async (item) => {
    const endDt = window.prompt(`Effective end date for ${item.student_name} (${item.fee_head}) [YYYY-MM-DD]:`, new Date().toISOString().split('T')[0]);
    if (!endDt) return;
    try {
      await api.discontinueFeeAssignment(item.id, { effective_end_date: endDt });
      setMessage(`Discontinued ${item.fee_head} for ${item.student_name}. Historical dues preserved.`);
      loadAssignments();
      if (onChanged) onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const blob = await api.downloadFeeAssignmentsTemplate({
        grade: filterGrade,
        section: filterSection,
        academic_year: academicYear,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fee_assignments_${filterGrade}_${academicYear || 'session'}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePreviewCsv = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setCsvFile(f);
    setError(null);
    const fd = new FormData();
    fd.append('file', f);
    try {
      const res = await api.previewFeeAssignmentsCsv(fd);
      setCsvPreview(res);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCommitCsv = async () => {
    if (!csvFile) return;
    setImportingCsv(true);
    setError(null);
    const fd = new FormData();
    fd.append('file', csvFile);
    try {
      const res = await api.importFeeAssignmentsCsv(fd, confirmRemovals);
      setMessage(`CSV Import: ${res.created} assigned, ${res.skipped_duplicates} duplicates skipped, ${res.removed} discontinued.`);
      setCsvPreview(null);
      setCsvFile(null);
      loadAssignments();
      if (onChanged) onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setImportingCsv(false);
    }
  };

  const downloadErrorReport = () => {
    if (!csvPreview?.error_csv) return;
    const blob = new Blob([csvPreview.error_csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'assignment_import_errors.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const grades = [...new Set(students.map((s) => s.grade).filter(Boolean))].sort();
  const sections = [...new Set(students.map((s) => s.section).filter(Boolean))].sort();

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

      {/* Assign Optional Services / Clubs / Individual Fees */}
      <div className="tech-card" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
          <div>
            <h4 style={{ fontSize: '16px', fontWeight: 800, margin: 0 }}>Student Fee Assignments (Services, Clubs &amp; Individual Charges)</h4>
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              Assign transport routes, hostel, clubs, or individual charges with optional date ranges, proration, and custom fee overrides.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" onClick={handleDownloadTemplate} className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
              <Download size={14} /> Pre-filled Class CSV
            </button>
            <label className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', cursor: 'pointer', margin: 0 }}>
              <Upload size={14} /> Preview Assignments CSV
              <input type="file" accept=".csv" onChange={handlePreviewCsv} style={{ display: 'none' }} />
            </label>
          </div>
        </div>

        {/* Filter Bar */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px' }}>
          <select value={filterGrade} onChange={(e) => setFilterGrade(e.target.value)} className="input-field" style={{ width: 'auto', fontSize: '12.5px' }}>
            <option value="ALL">All Classes</option>
            {grades.map((g) => <option key={g} value={g}>Class {g}</option>)}
          </select>
          <select value={filterSection} onChange={(e) => setFilterSection(e.target.value)} className="input-field" style={{ width: 'auto', fontSize: '12.5px' }}>
            <option value="ALL">All Sections</option>
            {sections.map((s) => <option key={s} value={s}>Section {s}</option>)}
          </select>
        </div>

        <form onSubmit={handleAssign} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px', maxHeight: '220px', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <strong style={{ fontSize: '12.5px' }}>1. Select Students ({selectedStudentIds.length} selected)</strong>
              <button type="button" onClick={() => setSelectedStudentIds(filteredStudents.map((s) => s.id))} style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '11.5px', cursor: 'pointer', fontWeight: 700 }}>
                Select All Filtered
              </button>
            </div>
            {filteredStudents.map((st) => (
              <label key={st.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', padding: '4px 0', cursor: 'pointer' }}>
                <input type="checkbox" checked={selectedStudentIds.includes(st.id)} onChange={() => toggleStudent(st.id)} />
                <span>{st.name} ({st.admission_no}) • {st.grade}-{st.section}</span>
              </label>
            ))}
          </div>

          <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px', maxHeight: '220px', overflowY: 'auto' }}>
            <strong style={{ fontSize: '12.5px', display: 'block', marginBottom: '8px' }}>2. Select Fee Structures ({selectedStructureIds.length} selected)</strong>
            {assignableStructures.map((fs) => (
              <label key={fs.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', padding: '4px 0', cursor: 'pointer' }}>
                <input type="checkbox" checked={selectedStructureIds.includes(fs.id)} onChange={() => toggleStructure(fs.id)} />
                <span>
                  {fs.fee_head} ({fs.installment_name}) • ₹{fs.total_amount} [{fs.applicability_type || (fs.is_optional ? 'OPTIONAL' : 'MANDATORY')}]
                </span>
              </label>
            ))}
          </div>

          <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '11.5px', fontWeight: 700 }}>Route / Group Tag</label>
              <input type="text" placeholder="e.g. Route-1 / Robotics" value={serviceGroup} onChange={(e) => setServiceGroup(e.target.value)} className="input-field" style={{ width: '100%', marginTop: '3px' }} />
            </div>
            <div>
              <label style={{ fontSize: '11.5px', fontWeight: 700 }}>Custom Override (₹)</label>
              <input type="number" min="0" placeholder="Optional override" value={customAmount} onChange={(e) => setCustomAmount(e.target.value)} className="input-field" style={{ width: '100%', marginTop: '3px' }} />
            </div>
            <div>
              <label style={{ fontSize: '11.5px', fontWeight: 700 }}>Proration Factor (0.1–1.0)</label>
              <input type="number" step="0.05" min="0.05" max="1" value={prorationFactor} onChange={(e) => setProrationFactor(e.target.value)} className="input-field" style={{ width: '100%', marginTop: '3px' }} />
            </div>
            <div>
              <label style={{ fontSize: '11.5px', fontWeight: 700 }}>Effective Start Date</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-field" style={{ width: '100%', marginTop: '3px' }} />
            </div>
            <div>
              <label style={{ fontSize: '11.5px', fontWeight: 700 }}>Effective End Date</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-field" style={{ width: '100%', marginTop: '3px' }} />
            </div>
            <div>
              <label style={{ fontSize: '11.5px', fontWeight: 700 }}>Notes</label>
              <input type="text" placeholder="Optional reason" value={notes} onChange={(e) => setNotes(e.target.value)} className="input-field" style={{ width: '100%', marginTop: '3px' }} />
            </div>
          </div>

          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <UserPlus size={15} /> Assign Selected Fees
            </button>
          </div>
        </form>
      </div>

      {/* CSV Preview Modal / Card */}
      {csvPreview && (
        <div className="tech-card" style={{ padding: '20px', borderColor: '#bfdbfe', background: '#eff6ff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <h5 style={{ margin: 0, fontSize: '14px', fontWeight: 800 }}>
              Assignments CSV Preview — {csvPreview.valid_rows?.length || 0} Valid Row(s), {csvPreview.errors?.length || 0} Error(s)
            </h5>
            <div style={{ display: 'flex', gap: '8px' }}>
              {csvPreview.errors?.length > 0 && (
                <button type="button" onClick={downloadErrorReport} className="btn-secondary" style={{ fontSize: '12px', color: '#dc2626' }}>
                  Download Error Report CSV
                </button>
              )}
              <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}>
                <input type="checkbox" checked={confirmRemovals} onChange={(e) => setConfirmRemovals(e.target.checked)} />
                Confirm explicit removals
              </label>
              <button type="button" onClick={handleCommitCsv} disabled={importingCsv} className="btn-primary" style={{ fontSize: '12px' }}>
                {importingCsv ? 'Importing...' : 'Confirm & Import'}
              </button>
              <button type="button" onClick={() => setCsvPreview(null)} className="btn-secondary" style={{ fontSize: '12px' }}>Cancel</button>
            </div>
          </div>
          {csvPreview.errors?.length > 0 && (
            <div style={{ fontSize: '12px', color: '#991b1b', marginBottom: '8px' }}>
              {csvPreview.errors.slice(0, 5).map((er, i) => (
                <div key={i}>Row {er.row} ({er.identifier}): {er.error}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Active & Historical Assignments Table */}
      <div className="tech-card" style={{ padding: '20px' }}>
        <h4 style={{ fontSize: '15px', fontWeight: 800, marginBottom: '12px' }}>
          Assigned Student Services &amp; Optional Fees ({assignments.length})
        </h4>
        {loading ? (
          <div style={{ padding: '20px', color: 'var(--text-muted)' }}>Loading assignments...</div>
        ) : assignments.length === 0 ? (
          <div style={{ padding: '20px', color: 'var(--text-muted)' }}>No student-specific fee assignments for this filter.</div>
        ) : (
          <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Class</th>
                  <th>Fee Head / Installment</th>
                  <th>Tag / Route</th>
                  <th>Effective ₹</th>
                  <th>Dates</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((a) => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 700 }}>{a.student_name} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({a.admission_no})</span></td>
                    <td>{a.grade}-{a.section}</td>
                    <td>{a.fee_head} ({a.installment_name})</td>
                    <td>{a.service_group_identifier || a.assignment_type}</td>
                    <td style={{ fontWeight: 700 }}>₹{Number(a.effective_amount || 0).toLocaleString('en-IN')}</td>
                    <td style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{a.effective_start_date || '—'} → {a.effective_end_date || 'Ongoing'}</td>
                    <td>
                      <span className="pill" style={{ background: a.is_active ? '#dcfce7' : '#f1f5f9', color: a.is_active ? '#166534' : '#475569', fontSize: '10.5px' }}>
                        {a.is_active ? 'Active' : 'Discontinued'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {a.is_active && (
                        <button type="button" onClick={() => handleDiscontinue(a)} className="btn-secondary" style={{ padding: '4px 8px', fontSize: '11px', color: '#dc2626', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <XCircle size={12} /> Discontinue
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
