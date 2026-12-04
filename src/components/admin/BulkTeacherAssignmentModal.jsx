import React, { useState, useEffect, useMemo } from 'react';
import {
  X, Plus, CheckCircle2, AlertCircle, ChevronDown, ChevronRight,
  Search, Trash2, Layers, BookOpen, Users, RefreshCw,
} from 'lucide-react';
import { api } from '../../api';

/**
 * Subject-wise Bulk Faculty Assignment Modal (Phase 4.1)
 * Supports:
 * - Academic Year -> Faculty -> Subject(s) -> Role -> Hierarchical Level/Class/Section checkboxes
 * - Independent class/section selections per subject ("Add Another Subject")
 * - Dynamic subject-based curriculum filtering & stream selection for Classes 11-12
 * - Existing assignment detection & explicit removal confirmation
 * - Transactional preview & save
 */
export default function BulkTeacherAssignmentModal({
  teachers = [],
  subjects = [],
  defaultAcademicYear = '2025-26',
  initialTeacherId = '',
  initialSubjectId = '',
  initialAcademicYear = '',
  initialRoleType = 'SubjectTeacher',
  onClose,
  onSuccess,
}) {
  const activeSubjects = useMemo(
    () => subjects.filter((s) => s.is_active !== false),
    [subjects]
  );

  const [academicYear, setAcademicYear] = useState(initialAcademicYear || defaultAcademicYear || '2025-26');
  const [teacherId, setTeacherId] = useState(initialTeacherId || teachers[0]?.id || '');

  // Each block = { localId, subjectId, roleType, stream, selections: [{ levelId, levelName, grade, section, stream }] }
  const [subjectBlocks, setSubjectBlocks] = useState(() => [
    {
      localId: 'blk-1',
      subjectId: initialRoleType === 'SubjectTeacher' ? (initialSubjectId || activeSubjects[0]?.id || '') : '',
      roleType: initialRoleType || 'SubjectTeacher',
      stream: '',
      selections: [],
    },
  ]);
  const [activeBlockIdx, setActiveBlockIdx] = useState(0);

  const [structureBySubject, setStructureBySubject] = useState({}); // key: `${academicYear}::${subjectId}` -> levels[]
  const [loadingStructure, setLoadingStructure] = useState(false);

  const [existingAssignments, setExistingAssignments] = useState([]);
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [markedForRemovalIds, setMarkedForRemovalIds] = useState(new Set());

  const [expandedLevels, setExpandedLevels] = useState({});
  const [classSearch, setClassSearch] = useState('');
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const currentBlock = subjectBlocks[activeBlockIdx] || subjectBlocks[0];
  const currentTeacher = teachers.find((t) => t.id === teacherId);

  // Fetch teacher's existing active assignments for selected academic year
  useEffect(() => {
    if (!teacherId || !academicYear) {
      setExistingAssignments([]);
      return;
    }
    let active = true;
    setLoadingExisting(true);
    api.adminListTeacherAssignments({ academic_year: academicYear, teacher_id: teacherId })
      .then((rows) => {
        if (!active) return;
        setExistingAssignments(Array.isArray(rows) ? rows : []);
        setMarkedForRemovalIds(new Set());
      })
      .catch(() => {
        if (active) setExistingAssignments([]);
      })
      .finally(() => {
        if (active) setLoadingExisting(false);
      });
    return () => { active = false; };
  }, [teacherId, academicYear]);

  // Fetch curriculum structure for active block's subject (or all if ClassTeacher/AttendanceManager)
  const effectiveSubjectIdForStructure =
    currentBlock?.roleType === 'SubjectTeacher' ? (currentBlock?.subjectId || '') : '';

  useEffect(() => {
    const cacheKey = `${academicYear}::${effectiveSubjectIdForStructure}`;
    if (structureBySubject[cacheKey]) return;
    let active = true;
    setLoadingStructure(true);
    api.adminGetCurriculumStructure(academicYear, effectiveSubjectIdForStructure)
      .then((res) => {
        if (!active) return;
        const lvls = res?.levels || [];
        setStructureBySubject((prev) => ({ ...prev, [cacheKey]: lvls }));
        // Expand all levels by default
        const exp = {};
        lvls.forEach((l) => { exp[l.id] = true; });
        setExpandedLevels((prev) => ({ ...exp, ...prev }));
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load curriculum structure');
      })
      .finally(() => {
        if (active) setLoadingStructure(false);
      });
    return () => { active = false; };
  }, [academicYear, effectiveSubjectIdForStructure]);

  const currentLevels = structureBySubject[`${academicYear}::${effectiveSubjectIdForStructure}`] || [];

  // Revalidate selections if subject changes and structure updates
  useEffect(() => {
    if (!currentBlock || currentLevels.length === 0 || currentBlock.selections.length === 0) return;
    const validPairs = new Set();
    currentLevels.forEach((lvl) => {
      (lvl.classes || []).forEach((cls) => {
        (cls.sections || []).forEach((sec) => {
          validPairs.add(`${cls.grade}::${sec}`);
        });
      });
    });
    const kept = currentBlock.selections.filter((sel) => validPairs.has(`${sel.grade}::${sel.section}`));
    const removedCount = currentBlock.selections.length - kept.length;
    if (removedCount > 0) {
      updateActiveBlock({ selections: kept });
      setNotice(`${removedCount} incompatible class-section selection(s) were automatically removed for the selected subject.`);
    }
  }, [currentLevels]);

  const updateActiveBlock = (patch) => {
    setSubjectBlocks((prev) =>
      prev.map((blk, idx) => (idx === activeBlockIdx ? { ...blk, ...patch } : blk))
    );
  };

  // Check if a (grade, section) already exists for this teacher, year, role, and subject
  const isAlreadyAssigned = (grade, section, block = currentBlock) => {
    return existingAssignments.some(
      (a) =>
        !markedForRemovalIds.has(a.id) &&
        String(a.grade).toUpperCase() === String(grade).toUpperCase() &&
        String(a.section).toUpperCase() === String(section).toUpperCase() &&
        a.role_type === block.roleType &&
        (block.roleType !== 'SubjectTeacher' || String(a.subject_id || '') === String(block.subjectId || ''))
    );
  };

  const isSelected = (grade, section, block = currentBlock) =>
    block.selections.some(
      (s) =>
        String(s.grade).toUpperCase() === String(grade).toUpperCase() &&
        String(s.section).toUpperCase() === String(section).toUpperCase()
    );

  const toggleSection = (lvl, grade, section) => {
    if (isAlreadyAssigned(grade, section)) return;
    const exists = isSelected(grade, section);
    const next = exists
      ? currentBlock.selections.filter(
          (s) => !(String(s.grade) === String(grade) && String(s.section) === String(section))
        )
      : [
          ...currentBlock.selections,
          {
            levelId: lvl.id,
            levelName: lvl.name,
            grade,
            section,
            stream: currentBlock.stream || null,
          },
        ];
    updateActiveBlock({ selections: next });
  };

  const toggleClassAllSections = (lvl, cls) => {
    const eligibleSecs = (cls.sections || []).filter((sec) => !isAlreadyAssigned(cls.grade, sec));
    if (eligibleSecs.length === 0) return;
    const allSelected = eligibleSecs.every((sec) => isSelected(cls.grade, sec));
    let next = currentBlock.selections.filter((s) => String(s.grade) !== String(cls.grade));
    if (!allSelected) {
      next = [
        ...next,
        ...eligibleSecs.map((sec) => ({
          levelId: lvl.id,
          levelName: lvl.name,
          grade: cls.grade,
          section: sec,
          stream: currentBlock.stream || null,
        })),
      ];
    }
    updateActiveBlock({ selections: next });
  };

  const toggleLevelAll = (lvl) => {
    const pairs = [];
    (lvl.classes || []).forEach((cls) => {
      (cls.sections || []).forEach((sec) => {
        if (!isAlreadyAssigned(cls.grade, sec)) {
          pairs.push({ grade: cls.grade, section: sec });
        }
      });
    });
    if (pairs.length === 0) return;
    const allSelected = pairs.every((p) => isSelected(p.grade, p.section));
    const pairKeys = new Set(pairs.map((p) => `${p.grade}::${p.section}`));
    let next = currentBlock.selections.filter((s) => !pairKeys.has(`${s.grade}::${s.section}`));
    if (!allSelected) {
      next = [
        ...next,
        ...pairs.map((p) => ({
          levelId: lvl.id,
          levelName: lvl.name,
          grade: p.grade,
          section: p.section,
          stream: currentBlock.stream || null,
        })),
      ];
    }
    updateActiveBlock({ selections: next });
  };

  const selectAllAcrossLevels = () => {
    const next = [];
    currentLevels.forEach((lvl) => {
      (lvl.classes || []).forEach((cls) => {
        (cls.sections || []).forEach((sec) => {
          if (!isAlreadyAssigned(cls.grade, sec)) {
            next.push({
              levelId: lvl.id,
              levelName: lvl.name,
              grade: cls.grade,
              section: sec,
              stream: currentBlock.stream || null,
            });
          }
        });
      });
    });
    updateActiveBlock({ selections: next });
  };

  const clearCurrentSelections = () => {
    updateActiveBlock({ selections: [] });
  };

  const handleAddAnotherSubject = () => {
    const usedIds = new Set(subjectBlocks.map((b) => b.subjectId));
    const nextSubj = activeSubjects.find((s) => !usedIds.has(s.id)) || activeSubjects[0];
    setSubjectBlocks((prev) => [
      ...prev,
      {
        localId: `blk-${Date.now()}`,
        subjectId: nextSubj?.id || '',
        roleType: 'SubjectTeacher',
        stream: '',
        selections: [],
      },
    ]);
    setActiveBlockIdx(subjectBlocks.length);
  };

  const handleRemoveBlock = (idx) => {
    if (subjectBlocks.length <= 1) return;
    setSubjectBlocks((prev) => prev.filter((_, i) => i !== idx));
    setActiveBlockIdx((prevIdx) => Math.max(0, prevIdx >= idx ? prevIdx - 1 : prevIdx));
  };

  const toggleExistingRemoval = (assignId) => {
    setMarkedForRemovalIds((prev) => {
      const next = new Set(prev);
      if (next.has(assignId)) next.delete(assignId);
      else next.add(assignId);
      return next;
    });
  };

  const allNewItems = useMemo(() => {
    const items = [];
    subjectBlocks.forEach((blk) => {
      blk.selections.forEach((sel) => {
        items.push({
          subject_id: blk.roleType === 'SubjectTeacher' ? blk.subjectId : null,
          curriculum_level_id: sel.levelId,
          grade: sel.grade,
          section: sel.section,
          stream: sel.stream || blk.stream || null,
          role_type: blk.roleType,
        });
      });
    });
    return items;
  }, [subjectBlocks]);

  const handleSaveBulk = async () => {
    setError(null);
    if (!teacherId) {
      setError('Please select a faculty member.');
      return;
    }
    if (allNewItems.length === 0 && markedForRemovalIds.size === 0) {
      setError('Select at least one class-section combination or mark an existing assignment for removal.');
      return;
    }
    if (markedForRemovalIds.size > 0) {
      const ok = window.confirm(
        `You are about to revoke ${markedForRemovalIds.size} existing assignment(s) for ${currentTeacher?.full_name || 'this teacher'}. Continue?`
      );
      if (!ok) return;
    }

    setSaving(true);
    try {
      await api.adminBulkAssignTeacher({
        academic_year: academicYear,
        teacher_user_id: teacherId,
        items: allNewItems,
        remove_assignment_ids: Array.from(markedForRemovalIds),
      });
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Bulk assignment failed.');
    } finally {
      setSaving(false);
    }
  };

  const filteredLevels = useMemo(() => {
    const q = classSearch.trim().toLowerCase();
    if (!q) return currentLevels;
    return currentLevels
      .map((lvl) => ({
        ...lvl,
        classes: (lvl.classes || []).filter(
          (c) =>
            String(c.grade).toLowerCase().includes(q) ||
            `class ${c.grade}`.toLowerCase().includes(q) ||
            lvl.name.toLowerCase().includes(q)
        ),
      }))
      .filter((lvl) => lvl.classes.length > 0);
  }, [currentLevels, classSearch]);

  const currentSubjectObj = activeSubjects.find((s) => s.id === currentBlock?.subjectId);
  const existingForCurrentSubject = existingAssignments.filter(
    (a) =>
      a.role_type === currentBlock?.roleType &&
      (currentBlock?.roleType !== 'SubjectTeacher' || String(a.subject_id || '') === String(currentBlock?.subjectId || ''))
  );

  return (
    <div
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(10, 37, 64, 0.55)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '18px',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="tech-card"
        style={{
          width: '100%',
          maxWidth: '940px',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          padding: 0,
          background: '#ffffff',
          borderRadius: '16px',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 24px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: '#f8fafc',
          }}
        >
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              Subject-wise Bulk Faculty Assignment
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
              Assign a faculty member to multiple eligible classes and sections per subject in one transaction.
            </p>
          </div>
          <button onClick={onClose} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
            <X size={20} color="var(--text-muted)" />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {error && (
            <div style={{ padding: '12px 14px', borderRadius: '10px', background: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B', fontSize: '12.5px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={16} color="#EF4444" />
              <span>{error}</span>
            </div>
          )}
          {notice && (
            <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#FFFBEB', border: '1px solid #FDE68A', color: '#92400E', fontSize: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{notice}</span>
              <button type="button" onClick={() => setNotice(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: 700 }}>×</button>
            </div>
          )}

          {/* Step 1 & 2: Academic Year & Faculty */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                1. Academic Year *
              </label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="form-input"
              >
                <option value="2025-26">2025-26</option>
                <option value="2024-25">2024-25</option>
                <option value="2026-27">2026-27</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                2. Faculty Member *
              </label>
              <select
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
                className="form-input"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.full_name} ({t.role}) — {t.email}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Multi-Subject Tabs + Add Another Subject */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
            {subjectBlocks.map((blk, idx) => {
              const sObj = activeSubjects.find((s) => s.id === blk.subjectId);
              const label = blk.roleType === 'SubjectTeacher' ? (sObj?.name || 'Select Subject') : blk.roleType;
              const isAct = idx === activeBlockIdx;
              return (
                <div
                  key={blk.localId}
                  onClick={() => setActiveBlockIdx(idx)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: 700,
                    background: isAct ? 'var(--primary)' : '#f1f5f9',
                    color: isAct ? '#fff' : 'var(--text-primary)',
                  }}
                >
                  <BookOpen size={13} />
                  <span>{label}</span>
                  <span style={{ opacity: 0.85 }}>({blk.selections.length})</span>
                  {subjectBlocks.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleRemoveBlock(idx); }}
                      style={{ border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', padding: 0, marginLeft: '2px' }}
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
            <button
              type="button"
              onClick={handleAddAnotherSubject}
              className="btn-secondary"
              style={{ fontSize: '12px', padding: '6px 10px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <Plus size={13} /> Add Another Subject
            </button>
          </div>

          {/* Step 3 & 4: Subject, Role, Stream */}
          {currentBlock && (
            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1.2fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  3. Subject {currentBlock.roleType === 'SubjectTeacher' ? '*' : '(Not required for Class/Attendance role)'}
                </label>
                <select
                  disabled={currentBlock.roleType !== 'SubjectTeacher'}
                  value={currentBlock.roleType === 'SubjectTeacher' ? currentBlock.subjectId : ''}
                  onChange={(e) => updateActiveBlock({ subjectId: e.target.value })}
                  className="form-input"
                >
                  <option value="">Select subject...</option>
                  {activeSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}{s.code ? ` (${s.code})` : ''} [{s.subject_type || 'core'}]
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  4. Assignment Role *
                </label>
                <select
                  value={currentBlock.roleType}
                  onChange={(e) => updateActiveBlock({ roleType: e.target.value, selections: [] })}
                  className="form-input"
                >
                  <option value="SubjectTeacher">Subject Teacher (Marks)</option>
                  <option value="ClassTeacher">Class Teacher (Attendance & Lead)</option>
                  <option value="AttendanceManager">Attendance Manager</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Stream (Classes 11–12)
                </label>
                <select
                  value={currentBlock.stream}
                  onChange={(e) => updateActiveBlock({ stream: e.target.value })}
                  className="form-input"
                >
                  <option value="">All / Common</option>
                  <option value="Science">Science</option>
                  <option value="Commerce">Commerce</option>
                  <option value="Humanities">Humanities</option>
                </select>
              </div>
            </div>
          )}

          {/* Existing Assignments for Teacher */}
          <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Existing Active Assignments ({academicYear}): {existingAssignments.length}
                {currentBlock && ` • Matching this subject/role: ${existingForCurrentSubject.length}`}
              </span>
              {loadingExisting && <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Loading...</span>}
            </div>
            {existingAssignments.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {existingAssignments.map((a) => {
                  const marked = markedForRemovalIds.has(a.id);
                  return (
                    <span
                      key={a.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '11px',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        background: marked ? '#FEE2E2' : '#ECFDF5',
                        border: `1px solid ${marked ? '#FCA5A5' : '#A7F3D0'}`,
                        color: marked ? '#991B1B' : '#065F46',
                        textDecoration: marked ? 'line-through' : 'none',
                      }}
                    >
                      <strong>Class {a.grade}-{a.section}</strong>
                      {a.subject_name && <span>• {a.subject_name}</span>}
                      <span>[{a.role_type}]</span>
                      <button
                        type="button"
                        onClick={() => toggleExistingRemoval(a.id)}
                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: marked ? '#065F46' : '#DC2626', fontWeight: 700, fontSize: '11px' }}
                        title={marked ? 'Undo Removal' : 'Mark for Removal'}
                      >
                        {marked ? 'Undo' : 'Remove'}
                      </button>
                    </span>
                  );
                })}
              </div>
            ) : (
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                No existing assignments for {currentTeacher?.full_name || 'this teacher'} in {academicYear}.
              </div>
            )}
          </div>

          {/* Hierarchical Level / Class / Section Selector */}
          <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden', flexShrink: 0 }}>
            <div style={{ padding: '10px 14px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Search size={14} color="var(--text-muted)" />
                <input
                  type="text"
                  value={classSearch}
                  onChange={(e) => setClassSearch(e.target.value)}
                  placeholder="Filter classes or levels..."
                  className="form-input"
                  style={{ fontSize: '12px', padding: '5px 10px', width: '200px' }}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--primary)' }}>
                  {currentBlock?.selections.length || 0} new combination(s) selected
                </span>
                <button type="button" onClick={selectAllAcrossLevels} className="btn-secondary" style={{ fontSize: '11px', padding: '4px 10px' }}>
                  Select All Eligible
                </button>
                <button type="button" onClick={clearCurrentSelections} className="btn-secondary" style={{ fontSize: '11px', padding: '4px 10px' }}>
                  Clear All
                </button>
              </div>
            </div>

            <div style={{ minHeight: '220px', maxHeight: '340px', overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {loadingStructure ? (
                <div style={{ textAlign: 'center', padding: '20px', fontSize: '13px', color: 'var(--text-muted)' }}>
                  <RefreshCw size={18} className="animate-spin" style={{ margin: '0 auto 6px auto' }} />
                  Loading applicable curriculum levels & classes...
                </div>
              ) : filteredLevels.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', fontSize: '13px', color: 'var(--text-muted)' }}>
                  No eligible curriculum levels/classes found for this selection.
                </div>
              ) : (
                filteredLevels.map((lvl) => {
                  const isExp = expandedLevels[lvl.id] !== false;
                  const eligibleInLvl = [];
                  (lvl.classes || []).forEach((c) => {
                    (c.sections || []).forEach((s) => {
                      if (!isAlreadyAssigned(c.grade, s)) eligibleInLvl.push({ grade: c.grade, section: s });
                    });
                  });
                  const selectedInLvlCount = eligibleInLvl.filter((p) => isSelected(p.grade, p.section)).length;
                  const lvlAllChecked = eligibleInLvl.length > 0 && selectedInLvlCount === eligibleInLvl.length;
                  const lvlIndeterminate = selectedInLvlCount > 0 && selectedInLvlCount < eligibleInLvl.length;

                  return (
                    <div key={lvl.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', flexShrink: 0 }}>
                      <div
                        style={{
                          padding: '8px 12px',
                          background: '#f1f5f9',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input
                            type="checkbox"
                            checked={lvlAllChecked}
                            ref={(el) => { if (el) el.indeterminate = lvlIndeterminate; }}
                            onChange={() => toggleLevelAll(lvl)}
                            disabled={eligibleInLvl.length === 0}
                          />
                          <button
                            type="button"
                            onClick={() => setExpandedLevels((p) => ({ ...p, [lvl.id]: !isExp }))}
                            style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)' }}
                          >
                            {isExp ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                            {lvl.name}
                          </button>
                          {lvl.streams?.length > 0 && (
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                              ({lvl.streams.join(', ')})
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {selectedInLvlCount}/{eligibleInLvl.length} selected
                        </span>
                      </div>

                      {isExp && (
                        <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {(lvl.classes || []).map((cls) => {
                            const eligibleSecs = (cls.sections || []).filter((s) => !isAlreadyAssigned(cls.grade, s));
                            const selSecsCount = eligibleSecs.filter((s) => isSelected(cls.grade, s)).length;
                            const clsAllChecked = eligibleSecs.length > 0 && selSecsCount === eligibleSecs.length;
                            const clsIndeterminate = selSecsCount > 0 && selSecsCount < eligibleSecs.length;

                            return (
                              <div key={cls.grade} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', paddingBottom: '6px', borderBottom: '1px dashed #f1f5f9' }}>
                                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 700, minWidth: '100px', cursor: 'pointer' }}>
                                  <input
                                    type="checkbox"
                                    checked={clsAllChecked}
                                    ref={(el) => { if (el) el.indeterminate = clsIndeterminate; }}
                                    onChange={() => toggleClassAllSections(lvl, cls)}
                                    disabled={eligibleSecs.length === 0}
                                  />
                                  Class {cls.grade}
                                </label>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', flex: 1 }}>
                                  {(cls.sections || []).length === 0 ? (
                                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                                      No sections configured in school roster yet
                                    </span>
                                  ) : (
                                    cls.sections.map((sec) => {
                                      const already = isAlreadyAssigned(cls.grade, sec);
                                      const checked = isSelected(cls.grade, sec);
                                      return (
                                        <label
                                          key={sec}
                                          style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '4px',
                                            fontSize: '11.5px',
                                            padding: '3px 8px',
                                            borderRadius: '6px',
                                            cursor: already ? 'not-allowed' : 'pointer',
                                            background: already ? '#ECFDF5' : checked ? '#EEF2FF' : '#fff',
                                            border: `1px solid ${already ? '#A7F3D0' : checked ? '#818CF8' : '#e2e8f0'}`,
                                            color: already ? '#065F46' : checked ? '#3730A3' : 'var(--text-secondary)',
                                          }}
                                          title={already ? 'Already assigned' : `Section ${sec}`}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={already || checked}
                                            disabled={already}
                                            onChange={() => toggleSection(lvl, cls.grade, sec)}
                                          />
                                          Sec {sec}{already ? ' ✓' : ''}
                                        </label>
                                      );
                                    })
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Removable Tags for Selected Combinations */}
          {currentBlock && currentBlock.selections.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {currentBlock.selections.map((sel) => (
                <span
                  key={`${sel.grade}-${sel.section}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '11px',
                    padding: '3px 8px',
                    borderRadius: '6px',
                    background: '#EEF2FF',
                    color: '#3730A3',
                    fontWeight: 600,
                  }}
                >
                  Class {sel.grade}-{sel.section}
                  <button
                    type="button"
                    onClick={() => toggleSection({ id: sel.levelId, name: sel.levelName }, sel.grade, sel.section)}
                    style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#4338CA', fontWeight: 700 }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Bulk Preview Summary */}
          {showPreview && (
            <div style={{ padding: '14px 16px', borderRadius: '10px', background: '#F0F9FF', border: '1px solid #BAE6FD', fontSize: '12.5px' }}>
              <div style={{ fontWeight: 800, color: '#0369A1', marginBottom: '6px' }}>
                Assignment Preview Summary
              </div>
              <div><strong>Faculty:</strong> {currentTeacher?.full_name} • <strong>Academic Year:</strong> {academicYear}</div>
              <div><strong>New Assignments to Create:</strong> {allNewItems.length} • <strong>Existing Active:</strong> {existingAssignments.length} • <strong>To Remove:</strong> {markedForRemovalIds.size}</div>
              <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                {subjectBlocks.filter((b) => b.selections.length > 0).map((b) => {
                  const sObj = activeSubjects.find((s) => s.id === b.subjectId);
                  return (
                    <div key={b.localId}>
                      • <strong>{b.roleType === 'SubjectTeacher' ? (sObj?.name || 'Subject') : b.roleType}</strong> ({b.roleType}):{' '}
                      {b.selections.map((s) => `${s.grade}-${s.section}`).join(', ')}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '14px 24px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Total across {subjectBlocks.length} subject tab(s): <strong>{allNewItems.length}</strong> new • <strong>{markedForRemovalIds.size}</strong> removal(s)
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" onClick={onClose} className="btn-secondary" disabled={saving}>
              Cancel
            </button>
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="btn-secondary"
              disabled={saving}
            >
              {showPreview ? 'Hide Preview' : 'Preview Summary'}
            </button>
            <button
              type="button"
              onClick={handleSaveBulk}
              className="btn-primary"
              disabled={saving || (allNewItems.length === 0 && markedForRemovalIds.size === 0)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <CheckCircle2 size={15} />
              {saving ? 'Saving...' : `Save ${allNewItems.length} Assignment(s)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
