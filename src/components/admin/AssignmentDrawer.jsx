import React, { useState, useMemo } from 'react';
import { X, Plus, Edit2, Trash2, BookOpen, ShieldCheck, Calendar, Layers } from 'lucide-react';
import { api } from '../../api';

/**
 * Right-side Assignment Management Drawer (Phase 4.2)
 * Displays a faculty member's assignments grouped by Subject and Class/Attendance roles
 * for a selected academic year, with edit, role-change, and confirmed revocation actions.
 */
export default function AssignmentDrawer({
  teacher,
  assignments = [],
  academicYear = '2025-26',
  onAcademicYearChange,
  onClose,
  onOpenBulkAssign,
  onRefresh,
}) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const teacherAssignments = useMemo(() => {
    if (!teacher) return [];
    return assignments.filter(
      (a) =>
        a.teacher_id === teacher.id &&
        (!academicYear || (a.academic_year || '2025-26') === academicYear)
    );
  }, [assignments, teacher, academicYear]);

  // Separate SubjectTeacher assignments (grouped by Subject) from ClassTeacher / AttendanceManager
  const { subjectGroups, classResponsibilities } = useMemo(() => {
    const groups = {};
    const classRoles = [];

    teacherAssignments.forEach((a) => {
      if (a.role_type === 'SubjectTeacher') {
        const key = a.subject_id || a.subject_name || 'unassigned';
        if (!groups[key]) {
          groups[key] = {
            subject_id: a.subject_id || '',
            subject_name: a.subject_name || 'Subject',
            subject_code: a.subject_code || '',
            levels: new Set(),
            byGrade: {},
            items: [],
          };
        }
        if (a.level_name) groups[key].levels.add(a.level_name);
        const gKey = a.stream ? `${a.grade} (${a.stream})` : String(a.grade);
        groups[key].byGrade[gKey] = groups[key].byGrade[gKey] || [];
        groups[key].byGrade[gKey].push(a);
        groups[key].items.push(a);
      } else {
        classRoles.push(a);
      }
    });

    return { subjectGroups: Object.values(groups), classResponsibilities: classRoles };
  }, [teacherAssignments]);

  if (!teacher) return null;

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkRevoke = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Revoke ${selectedIds.length} selected assignment(s) for ${teacher.full_name}? Historical marks and attendance records will be preserved.`)) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.adminBulkDeleteTeacherAssignments(selectedIds);
      setSelectedIds([]);
      if (onRefresh) onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to revoke selected assignments');
    } finally {
      setBusy(false);
    }
  };

  const handleSingleRevoke = async (a) => {
    const label = `Class ${a.grade}-${a.section}${a.subject_name ? ` (${a.subject_name})` : ''} [${a.role_type}]`;
    if (!window.confirm(`Revoke ${label} for ${teacher.full_name}?`)) return;
    setBusy(true);
    setError(null);
    try {
      await api.adminBulkDeleteTeacherAssignments([a.id]);
      setSelectedIds((prev) => prev.filter((x) => x !== a.id));
      if (onRefresh) onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to revoke assignment');
    } finally {
      setBusy(false);
    }
  };

  const handleRoleChange = async (a, nextRole) => {
    if (nextRole === a.role_type) return;
    setBusy(true);
    setError(null);
    try {
      await api.adminUpdateTeacherAssignment(a.id, { role_type: nextRole });
      if (onRefresh) onRefresh();
    } catch (err) {
      setError(err.message || 'Cannot change assignment role');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(15, 23, 42, 0.45)',
        backdropFilter: 'blur(2px)',
        display: 'flex',
        justifyContent: 'flex-end',
        zIndex: 9990,
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          height: '100%',
          background: '#ffffff',
          boxShadow: '-12px 0 32px rgba(15, 23, 42, 0.14)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Drawer Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(99,91,255,0.12)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '15px' }}>
              {teacher.full_name?.charAt(0) || 'F'}
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                {teacher.full_name}
              </h3>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {teacher.role} • {teacherAssignments.length} active assignment(s)
              </div>
            </div>
          </div>
          <button onClick={onClose} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: '4px' }}>
            <X size={20} color="var(--text-muted)" />
          </button>
        </div>

        {/* Controls Bar */}
        <div style={{ padding: '12px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Calendar size={14} color="var(--text-muted)" />
            <select
              value={academicYear}
              onChange={(e) => onAcademicYearChange && onAcademicYearChange(e.target.value)}
              className="form-input"
              style={{ fontSize: '12px', padding: '5px 10px', width: 'auto' }}
            >
              <option value="">All Academic Years</option>
              <option value="2025-26">2025-26</option>
              <option value="2024-25">2024-25</option>
              <option value="2026-27">2026-27</option>
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={handleBulkRevoke}
                disabled={busy}
                className="btn-secondary"
                style={{ fontSize: '11.5px', padding: '6px 10px', color: '#dc2626', borderColor: '#fca5a5' }}
              >
                <Trash2 size={12} /> Revoke ({selectedIds.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenBulkAssign && onOpenBulkAssign(teacher.id, '', academicYear || '2025-26')}
              className="btn-primary"
              style={{ fontSize: '12px', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
            >
              <Plus size={13} /> Add Assignment
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div style={{ padding: '18px 24px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {error && (
            <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B', fontSize: '12px' }}>
              {error}
            </div>
          )}

          {teacherAssignments.length === 0 ? (
            <div style={{ padding: '32px 16px', textAlign: 'center', border: '1px dashed #cbd5e1', borderRadius: '10px', color: 'var(--text-muted)', fontSize: '13px' }}>
              No active assignments found for {academicYear || 'any academic year'}. Click <strong>+ Add Assignment</strong> to assign subjects or classes.
            </div>
          ) : (
            <>
              {/* Subject Teacher Assignments */}
              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <BookOpen size={13} /> Subject Teaching Assignments ({subjectGroups.length})
                </div>

                {subjectGroups.length === 0 ? (
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No subject teacher assignments.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {subjectGroups.map((grp) => (
                      <div key={grp.subject_id || grp.subject_name} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden' }}>
                        <div style={{ padding: '10px 12px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                              {grp.subject_name} {grp.subject_code && <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>({grp.subject_code})</span>}
                            </div>
                            {grp.levels.size > 0 && (
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                                <Layers size={11} /> {Array.from(grp.levels).join(', ')} • {grp.items.length} class-section(s)
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenBulkAssign && onOpenBulkAssign(teacher.id, grp.subject_id, academicYear || '2025-26')}
                            className="btn-secondary"
                            style={{ fontSize: '11px', padding: '4px 9px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Edit2 size={11} /> Edit Classes
                          </button>
                        </div>
                        <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {Object.entries(grp.byGrade).map(([gradeLabel, items]) => (
                            <div key={gradeLabel} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', minWidth: '82px' }}>
                                Class {gradeLabel}:
                              </span>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', flex: 1 }}>
                                {items.map((a) => {
                                  const checked = selectedIds.includes(a.id);
                                  return (
                                    <span
                                      key={a.id}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px',
                                        fontSize: '11.5px',
                                        padding: '3px 8px',
                                        borderRadius: '6px',
                                        background: checked ? '#EEF2FF' : '#ffffff',
                                        border: `1px solid ${checked ? '#818CF8' : '#e2e8f0'}`,
                                      }}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => toggleSelect(a.id)}
                                      />
                                      Sec {a.section}
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => handleSingleRevoke(a)}
                                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#ef4444', padding: 0, fontWeight: 700 }}
                                        title={`Revoke ${a.grade}-${a.section}`}
                                      >
                                        ×
                                      </button>
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Separate Class Teacher & Attendance Responsibilities */}
              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ShieldCheck size={13} /> Class Teacher & Attendance Responsibilities ({classResponsibilities.length})
                </div>

                {classResponsibilities.length === 0 ? (
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    No class teacher or attendance manager responsibilities assigned.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {classResponsibilities.map((a) => {
                      const checked = selectedIds.includes(a.id);
                      return (
                        <div
                          key={a.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '10px 12px',
                            borderRadius: '8px',
                            border: `1px solid ${checked ? '#818CF8' : '#e2e8f0'}`,
                            background: checked ? '#EEF2FF' : '#ffffff',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelect(a.id)}
                            />
                            <div>
                              <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                Class {a.grade}-{a.section}{a.stream ? ` (${a.stream})` : ''}
                              </div>
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                {a.academic_year || '2025-26'}{a.level_name ? ` • ${a.level_name}` : ''}
                              </div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <select
                              value={a.role_type}
                              disabled={busy}
                              onChange={(e) => handleRoleChange(a, e.target.value)}
                              className="form-input"
                              style={{ fontSize: '11px', padding: '4px 8px', width: 'auto' }}
                            >
                              <option value="ClassTeacher">Class Teacher</option>
                              <option value="AttendanceManager">Attendance Manager</option>
                            </select>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleSingleRevoke(a)}
                              style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#ef4444', padding: '2px' }}
                              title="Revoke assignment"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
