import React, { useState } from 'react';
import { Upload, Download } from 'lucide-react';
import { api } from '../../api';
import CsvPreviewModal from './CsvPreviewModal';

export default function UnifiedBulkCsvCard({
  gradeOptions = [],
  academicYear,
  onCompleted,
  onError,
  onMessage,
}) {
  const [operation, setOperation] = useState('submissions'); // 'submissions' | 'assignments' | 'discounts'
  const [grade, setGrade] = useState('ALL');
  const [section, setSection] = useState('ALL');
  const [previewData, setPreviewData] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleDownloadTemplate = async () => {
    try {
      let blob;
      let fname;
      if (operation === 'submissions') {
        blob = await api.downloadFeeSubmissionsTemplate(grade, section);
        fname = `fee_payments_sheet_${grade}.csv`;
      } else if (operation === 'assignments') {
        blob = await api.downloadFeeAssignmentsTemplate({ grade, section, academic_year: academicYear });
        fname = `additional_fees_sheet_${grade}.csv`;
      } else {
        blob = await api.downloadFeeDiscountsTemplate({ grade, section, academic_year: academicYear });
        fname = `student_discounts_sheet_${grade}.csv`;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fname;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      onError(err.message);
    }
  };

  const handlePreview = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('operation', operation);
      fd.append('replace_existing', 'true');
      fd.append('file', f);
      const res = await api.previewUnifiedFeeCsv(fd);
      setPreviewData(res);
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="tech-card" style={{ padding: '22px', marginTop: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h4 style={{ fontSize: '16px', fontWeight: 800, margin: 0 }}>Bulk Class-wise Fee Management (CSV / Excel)</h4>
          <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
            Download pre-filled class sheets, preview &amp; edit rows, and confirm import for payments, additional fees, or discounts.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <select value={operation} onChange={(e) => { setOperation(e.target.value); setPreviewData(null); }} className="input-field" style={{ width: 'auto', fontSize: '12.5px', fontWeight: 700 }}>
            <option value="submissions">1. Record Fee Payments</option>
            <option value="assignments">2. Manage Additional Fees</option>
            <option value="discounts">3. Apply Student Discounts</option>
          </select>
          <select value={grade} onChange={(e) => setGrade(e.target.value)} className="input-field" style={{ width: 'auto', fontSize: '12.5px' }}>
            <option value="ALL">All Classes</option>
            {gradeOptions.map((g) => <option key={g} value={g}>Class {g}</option>)}
          </select>
          <select value={section} onChange={(e) => setSection(e.target.value)} className="input-field" style={{ width: 'auto', fontSize: '12.5px' }}>
            <option value="ALL">All Sections</option>
            {['A', 'B', 'C', 'D'].map((s) => <option key={s} value={s}>Section {s}</option>)}
          </select>
          <button type="button" onClick={handleDownloadTemplate} className="btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}>
            <Download size={14} /> Pre-filled Sheet
          </button>
          <label className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', cursor: busy ? 'wait' : 'pointer', margin: 0 }}>
            <Upload size={14} /> {busy ? 'Parsing...' : 'Upload & Preview'}
            <input type="file" accept=".csv,.xlsx,.xls" onChange={handlePreview} disabled={busy} style={{ display: 'none' }} />
          </label>
        </div>
      </div>

      {previewData && (
        <CsvPreviewModal
          previewData={previewData}
          replaceExisting={true}
          onClose={() => setPreviewData(null)}
          onCommitted={(res) => {
            setPreviewData(null);
            onMessage(res.message || 'Import completed.');
            if (onCompleted) onCompleted();
          }}
        />
      )}
    </div>
  );
}
