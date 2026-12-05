import React, { useState, useMemo } from 'react';
import { X, Search, Edit3, Download, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../../api';

export default function CsvPreviewModal({
  previewData,
  replaceExisting = true,
  onClose,
  onCommitted,
}) {
  const [rows, setRows] = useState(() => previewData?.rows || []);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [editMode, setEditMode] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [confirmRemovals, setConfirmRemovals] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [commitError, setCommitError] = useState(null);

  const columns = previewData?.columns || [];
  const op = previewData?.operation;

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (!q) return true;
      return Object.values(r.data || {}).some((v) => String(v ?? '').toLowerCase().includes(q));
    });
  }, [rows, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const counts = useMemo(() => {
    let valid = 0;
    let invalid = 0;
    let duplicates = 0;
    let updates = 0;
    let created = 0;
    let includedAmt = 0;
    const amtKey = op === 'structures' ? 'amount' : (op === 'submissions' ? 'amount_paid' : (op === 'discounts' ? 'value' : 'custom_amount'));
    for (const r of rows) {
      if (r.status === 'invalid') invalid++;
      else if (r.status === 'duplicate') duplicates++;
      else if (r.status === 'valid_update') { valid++; updates++; }
      else if (r.status === 'valid_new') { valid++; created++; }
      if (r.included && r.status !== 'invalid' && r.status !== 'duplicate') {
        includedAmt += Number(r.data?.[amtKey] || 0);
      }
    }
    return { total: rows.length, valid, invalid, duplicates, updates, created, includedAmt };
  }, [rows, op]);

  if (!previewData) return null;

  const toggleInclude = (rowNumber) => {
    setRows((prev) => prev.map((r) => (r.row_number === rowNumber ? { ...r, included: !r.included } : r)));
  };

  const updateCell = (rowNumber, col, val) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.row_number !== rowNumber) return r;
        const nextStatus = r.status === 'invalid' ? 'valid_new' : r.status;
        return { ...r, status: nextStatus, error: '', included: true, data: { ...r.data, [col]: val } };
      })
    );
  };

  const handleDownloadErrors = () => {
    const errRows = rows.filter((r) => r.status === 'invalid' || r.error);
    const csvLines = ['row_number,identifier,error'];
    for (const er of errRows) {
      const idVal = er.data?.admission_no || er.data?.fee_head || er.row_number;
      csvLines.push(`${er.row_number},"${String(idVal).replace(/"/g, '""')}","${String(er.error).replace(/"/g, '""')}"`);
    }
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${op}_preview_errors.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = async () => {
    setCommitting(true);
    setCommitError(null);
    try {
      const res = await api.commitUnifiedFeeCsv({
        operation: op,
        rows,
        replace_existing: replaceExisting,
        confirm_removals: confirmRemovals,
      });
      onCommitted(res);
    } catch (err) {
      setCommitError(err.message || 'Import commit failed');
    } finally {
      setCommitting(false);
    }
  };

  const statusBadge = (st) => {
    if (st === 'valid_new') return { bg: '#dcfce7', color: '#166534', label: 'New' };
    if (st === 'valid_update') return { bg: '#dbeafe', color: '#1d4ed8', label: 'Update' };
    if (st === 'duplicate') return { bg: '#fef3c7', color: '#92400e', label: 'Duplicate' };
    return { bg: '#fee2e2', color: '#991b1b', label: 'Invalid' };
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.65)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ background: '#fff', borderRadius: '14px', width: '100%', maxWidth: '1120px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 48px rgba(0,0,0,0.2)', overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ padding: '18px 22px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>
              Import Preview — {op.toUpperCase()} ({previewData.filename})
            </h4>
            <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
              Review, search, or edit rows before committing. No database changes occur until you click Confirm Import.
            </p>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
        </div>

        {/* Summary Counters */}
        <div style={{ padding: '12px 22px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', fontSize: '12px' }}>
            <span className="pill">Total: <strong>{counts.total}</strong></span>
            <span className="pill" style={{ background: '#dcfce7', color: '#166534' }}>New: <strong>{counts.created}</strong></span>
            <span className="pill" style={{ background: '#dbeafe', color: '#1d4ed8' }}>Updates: <strong>{counts.updates}</strong></span>
            <span className="pill" style={{ background: '#fef3c7', color: '#92400e' }}>Duplicates: <strong>{counts.duplicates}</strong></span>
            <span className="pill" style={{ background: '#fee2e2', color: '#991b1b' }}>Invalid: <strong>{counts.invalid}</strong></span>
            {counts.includedAmt > 0 && (
              <span className="pill" style={{ background: '#eef2ff', color: '#3730a3' }}>
                Included Total: <strong>₹{counts.includedAmt.toLocaleString('en-IN')}</strong>
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <Search size={13} style={{ position: 'absolute', left: '8px', top: '9px', color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="Search rows..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="input-field"
                style={{ paddingLeft: '26px', fontSize: '12px', width: '180px' }}
              />
            </div>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="input-field" style={{ fontSize: '12px', width: 'auto' }}>
              <option value="ALL">All Statuses</option>
              <option value="valid_new">New</option>
              <option value="valid_update">Updates</option>
              <option value="duplicate">Duplicates</option>
              <option value="invalid">Invalid</option>
            </select>
          </div>
        </div>

        {commitError && (
          <div style={{ margin: '10px 22px 0', padding: '10px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#991b1b', fontSize: '12.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <AlertCircle size={15} /> {commitError}
          </div>
        )}

        {/* Paginated Scrollable Table */}
        <div style={{ flex: 1, overflow: 'auto', padding: '14px 22px' }}>
          <table className="data-table" style={{ fontSize: '12px' }}>
            <thead>
              <tr>
                <th>Include</th>
                <th>Row</th>
                <th>Status</th>
                {columns.map((c) => <th key={c}>{c.replace(/_/g, ' ')}</th>)}
                <th>Validation Note</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((r) => {
                const badge = statusBadge(r.status);
                return (
                  <tr key={r.row_number} style={{ background: r.status === 'invalid' ? '#fff5f5' : (r.included ? '#fff' : '#f8fafc'), opacity: r.included ? 1 : 0.6 }}>
                    <td>
                      <input type="checkbox" checked={Boolean(r.included)} onChange={() => toggleInclude(r.row_number)} />
                    </td>
                    <td>{r.row_number}</td>
                    <td>
                      <span style={{ padding: '2px 7px', borderRadius: '6px', fontSize: '10.5px', fontWeight: 700, background: badge.bg, color: badge.color }}>
                        {badge.label}
                      </span>
                    </td>
                    {columns.map((col) => (
                      <td key={col}>
                        {editMode ? (
                          <input
                            type="text"
                            value={r.data?.[col] ?? ''}
                            onChange={(e) => updateCell(r.row_number, col, e.target.value)}
                            className="input-field"
                            style={{ padding: '3px 6px', fontSize: '11.5px', minWidth: '85px' }}
                          />
                        ) : (
                          <span>{String(r.data?.[col] ?? '')}</span>
                        )}
                      </td>
                    ))}
                    <td style={{ color: r.error ? '#dc2626' : '#64748b', fontSize: '11px' }}>{r.error || 'OK'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination + Actions Footer */}
        <div style={{ padding: '14px 22px', borderTop: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
            <span>Showing {pageRows.length} of {filteredRows.length} rows</span>
            <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="btn-secondary" style={{ padding: '4px 8px', fontSize: '11.5px' }}>Prev</button>
            <span>Page {safePage} / {totalPages}</span>
            <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="btn-secondary" style={{ padding: '4px 8px', fontSize: '11.5px' }}>Next</button>
            <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className="input-field" style={{ padding: '3px 6px', fontSize: '11.5px', width: 'auto' }}>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            {op === 'assignments' && (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
                <input type="checkbox" checked={confirmRemovals} onChange={(e) => setConfirmRemovals(e.target.checked)} />
                Confirm removals
              </label>
            )}
            {counts.invalid > 0 && (
              <button type="button" onClick={handleDownloadErrors} className="btn-secondary" style={{ fontSize: '12px', color: '#dc2626', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Download size={13} /> Error Report CSV
              </button>
            )}
            <button type="button" onClick={() => setEditMode((m) => !m)} className="btn-secondary" style={{ fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Edit3 size={13} /> {editMode ? 'Done Editing' : 'Edit Data'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary" style={{ fontSize: '12px' }}>
              Cancel
            </button>
            <button type="button" onClick={handleConfirmImport} disabled={committing} className="btn-primary" style={{ fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <CheckCircle2 size={14} /> {committing ? 'Importing...' : 'Confirm Import'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
