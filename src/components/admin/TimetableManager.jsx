import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../api';
import { useRealtimeRefresh } from '../../realtime';
import {
  Calendar,
  Clock,
  Edit2,
  Plus,
  CheckCircle2,
  AlertCircle,
  X,
  Trash2,
  Sparkles,
  UploadCloud,
  FileText,
  Check,
  RefreshCw,
} from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];

export default function TimetableManager({
  schoolId,
  teachers = [],
  subjects = [],
  onCurriculumUpdated,
  onNavigateToSubjects,
  lockedGrade = null,
  lockedSection = null,
  isClassTeacherMode = false,
}) {
  const [selectedAcademicYear, setSelectedAcademicYear] = useState('2025-26');
  const [selectedGrade, setSelectedGrade] = useState(lockedGrade || '10');
  const [selectedSection, setSelectedSection] = useState(lockedSection || 'A');
  const [timetableData, setTimetableData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Document Upload / Editable Preview / Draft & Publish State
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiFile, setAiFile] = useState(null);
  const [parsingAi, setParsingAi] = useState(false);
  const [parsedSchedule, setParsedSchedule] = useState(null);
  const [previewValidation, setPreviewValidation] = useState(null);
  const [autoRegisterSubjects, setAutoRegisterSubjects] = useState(true);
  const [newSubjectsDraft, setNewSubjectsDraft] = useState([]); // [{ original_name, name, code }]
  const [approvedExtendIds, setApprovedExtendIds] = useState([]);
  const [importToast, setImportToast] = useState(null);
  const [aiError, setAiError] = useState(null);
  const [applyingSchedule, setApplyingSchedule] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const aiFileInputRef = useRef(null);

  // Edit Slot Modal
  const [editingSlot, setEditingSlot] = useState(null);
  const [applyAllWeekdays, setApplyAllWeekdays] = useState(false);
  const [slotForm, setSlotForm] = useState({
    day_of_week: 0,
    period_number: 1,
    start_time: '08:30',
    end_time: '09:15',
    subject_id: '',
    teacher_id: '',
    room_number: '',
    slot_type: 'CLASS',
  });

  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  // AI Teacher Leave & Daily Substitution State
  const [subDate, setSubDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [leaveTeacherId, setLeaveTeacherId] = useState('');
  const [substitutions, setSubstitutions] = useState([]);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [allocatingSubs, setAllocatingSubs] = useState(false);

  const loadSubstitutions = async (targetDate = subDate) => {
    setLoadingSubs(true);
    try {
      const res = await api.getTimetableSubstitutions(targetDate);
      setSubstitutions(res?.substitutions || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingSubs(false);
    }
  };

  const handleAutoAllocateSubstitutes = async () => {
    if (!leaveTeacherId) {
      setError('Please select a teacher who is on leave.');
      return;
    }
    setAllocatingSubs(true);
    setError(null);
    setMessage(null);
    try {
      const res = await api.autoAllocateSubstitutes({
        teacher_id: leaveTeacherId,
        date: subDate,
        mark_on_leave: true,
      });
      setMessage(res?.message || 'AI substitute allocation complete.');
      await loadSubstitutions(subDate);
    } catch (e) {
      setError(e.message || 'Failed to allocate substitutes');
    } finally {
      setAllocatingSubs(false);
    }
  };

  const handleRemoveSubstitution = async (subId) => {
    try {
      await api.deleteTimetableSubstitution(subId);
      setSubstitutions((prev) => prev.filter((s) => s.id !== subId));
    } catch (e) {
      setError(e.message || 'Failed to remove substitution');
    }
  };

  const loadTimetable = async () => {
    setLoading(true);
    try {
      const res = await api.getClassTimetable(schoolId, selectedGrade, selectedSection);
      setTimetableData(res.schedule || {});
    } catch (e) {
      console.error(e);
      setError('Failed to load timetable schedule');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (lockedGrade) setSelectedGrade(lockedGrade);
    if (lockedSection) setSelectedSection(lockedSection);
  }, [lockedGrade, lockedSection]);

  useEffect(() => {
    if (schoolId) loadTimetable();
  }, [schoolId, selectedGrade, selectedSection]);

  useEffect(() => {
    if (schoolId && subDate) loadSubstitutions(subDate);
  }, [schoolId, subDate]);

  useRealtimeRefresh(['timetable', 'leaves'], () => {
    if (schoolId) {
      loadTimetable();
      if (subDate) loadSubstitutions(subDate);
    }
  });

  const handleOpenEdit = (dayName, periodNum, existingSlot = null) => {
    const dayIdx = DAYS.indexOf(dayName);
    if (existingSlot) {
      setSlotForm({
        day_of_week: dayIdx,
        period_number: periodNum,
        start_time: existingSlot.start_time || '08:30',
        end_time: existingSlot.end_time || '09:15',
        subject_id: existingSlot.subject_id || '',
        teacher_id: existingSlot.teacher_id || '',
        room_number: existingSlot.room_number || '',
        slot_type: existingSlot.slot_type || 'CLASS',
      });
    } else {
      // Default times per period (45-min slots starting at 08:00)
      const startTotal = 8 * 60 + (periodNum - 1) * 45;
      const endTotal = startTotal + 45;
      const startH = Math.floor(startTotal / 60);
      const startM = startTotal % 60;
      const endH = Math.floor(endTotal / 60);
      const endM = endTotal % 60;
      setSlotForm({
        day_of_week: dayIdx,
        period_number: periodNum,
        start_time: `${String(startH).padStart(2, '0')}:${String(startM).padStart(2, '0')}`,
        end_time: `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`,
        subject_id: subjects[0]?.id || '',
        teacher_id: teachers[0]?.id || '',
        room_number: 'Room 101',
        slot_type: 'CLASS',
      });
    }
    setApplyAllWeekdays(false);
    setEditingSlot({ dayName, periodNum, id: existingSlot?.id });
  };

  const handleDeleteSlot = async () => {
    if (!editingSlot?.id) return;
    if (!window.confirm(`Clear and remove Period ${editingSlot.periodNum} for ${editingSlot.dayName}?`)) return;
    try {
      await api.deleteTimetableSlot(editingSlot.id);
      setMessage(`Period ${editingSlot.periodNum} cleared for ${editingSlot.dayName}`);
      setEditingSlot(null);
      loadTimetable();
    } catch (err) {
      setError(err.message || 'Failed to delete timetable slot');
    }
  };

  const handleSaveSlot = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...slotForm,
        subject_id: slotForm.slot_type === 'CLASS' ? (slotForm.subject_id || null) : null,
        teacher_id: slotForm.slot_type === 'CLASS' ? (slotForm.teacher_id || null) : null,
      };
      if (applyAllWeekdays) {
        await Promise.all(
          DAYS.map((_, dayIdx) =>
            api.saveTimetableSlot({
              school_id: schoolId,
              grade: selectedGrade,
              section: selectedSection,
              academic_year: selectedAcademicYear,
              ...payload,
              day_of_week: dayIdx,
            })
          )
        );
        setMessage(`Period ${slotForm.period_number} (${slotForm.slot_type}) applied across Monday–Saturday`);
      } else if (editingSlot?.id) {
        await api.updateTimetableSlot(editingSlot.id, payload);
        setMessage(`Period ${slotForm.period_number} updated for ${DAYS[slotForm.day_of_week]}`);
      } else {
        await api.saveTimetableSlot({
          school_id: schoolId,
          grade: selectedGrade,
          section: selectedSection,
          academic_year: selectedAcademicYear,
          ...payload,
        });
        setMessage(`Period ${slotForm.period_number} updated for ${DAYS[slotForm.day_of_week]}`);
      }
      setEditingSlot(null);
      loadTimetable();
    } catch (err) {
      setError(err.message || 'Failed to save timetable slot');
    }
  };

  // Timetable Document Parsing & Editable Preview Handlers
  const handleAiFileSelect = async (file) => {
    if (!file) return;
    setAiFile(file);
    setAiError(null);
    setParsedSchedule(null);
    setPreviewValidation(null);
    setParsingAi(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('grade', selectedGrade);
      formData.append('section', selectedSection);
      formData.append('academic_year', selectedAcademicYear);
      formData.append('auto_save', 'false');

      const res = await api.aiParseTimetableDocument(formData);
      setParsedSchedule(res);
      setPreviewValidation(res.validation || null);
      setNewSubjectsDraft(
        (res.new_subjects_to_register || []).map((ns) => ({
          original_name: ns.name,
          name: ns.name,
          code: ns.code,
          curriculum_level_code: ns.curriculum_level_code,
          applicable_grade: ns.applicable_grade,
        }))
      );
      setApprovedExtendIds([]);
    } catch (err) {
      setAiError(err.message || 'Document parsing failed. You can use Manual Entry or upload another file.');
    } finally {
      setParsingAi(false);
    }
  };

  const updatePreviewSlot = (idx, patch) => {
    setParsedSchedule((prev) => {
      if (!prev) return prev;
      const nextSlots = prev.slots.map((s, i) => (i === idx ? { ...s, ...patch } : s));
      return { ...prev, slots: nextSlots, total_slots: nextSlots.length };
    });
  };

  const handleValidatePreview = async () => {
    if (!parsedSchedule?.slots) return;
    setAiError(null);
    try {
      const res = await api.validateTimetablePreview({
        grade: selectedGrade,
        section: selectedSection,
        academic_year: selectedAcademicYear,
        slots: parsedSchedule.slots,
      });
      setPreviewValidation(res);
      return res;
    } catch (err) {
      setAiError(err.message || 'Validation check failed');
      return null;
    }
  };

  const handleSaveDraft = async () => {
    if (!parsedSchedule?.slots?.length) return;
    setSavingDraft(true);
    setAiError(null);
    try {
      const res = await api.saveTimetableDraft({
        grade: selectedGrade,
        section: selectedSection,
        academic_year: selectedAcademicYear,
        version_id: parsedSchedule.version_id,
        slots: parsedSchedule.slots,
      });
      setParsedSchedule((p) => ({ ...p, version_id: res.version_id, version_number: res.version_number }));
      setPreviewValidation(res.validation || null);
      setMessage(res.message || `Saved Draft v${res.version_number}`);
    } catch (err) {
      setAiError(err.message || 'Failed to save draft');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleApplyAiSchedule = async () => {
    if (!parsedSchedule || !parsedSchedule.slots || parsedSchedule.slots.length === 0) return;
    setApplyingSchedule(true);
    setAiError(null);
    try {
      const res = await api.publishTimetable({
        grade: selectedGrade,
        section: selectedSection,
        academic_year: selectedAcademicYear,
        version_id: parsedSchedule.version_id,
        slots: parsedSchedule.slots,
        auto_register_subjects: autoRegisterSubjects,
        new_subjects: newSubjectsDraft,
        approved_extend_subject_ids: approvedExtendIds,
      });
      const reg = res.registered_subjects || [];
      if (reg.length === 1) {
        setImportToast({
          text: `Timetable imported successfully. ${reg[0].name} (${reg[0].code}) has been automatically registered in Curriculum Subjects. You can review and edit its subject code and configuration.`,
          count: 1,
        });
      } else if (reg.length > 1) {
        setImportToast({
          text: `Timetable imported successfully. ${reg.length} new curriculum subjects (${reg.map((r) => `${r.name} (${r.code})`).join(', ')}) have been automatically registered in Curriculum Subjects.`,
          count: reg.length,
        });
      } else {
        setImportToast(null);
      }
      setMessage(res.message || `Published timetable for Class ${selectedGrade}-${selectedSection}!`);
      setShowAiModal(false);
      setAiFile(null);
      setParsedSchedule(null);
      setPreviewValidation(null);
      setNewSubjectsDraft([]);
      setApprovedExtendIds([]);
      loadTimetable();
      if (onCurriculumUpdated) onCurriculumUpdated();
    } catch (err) {
      const msg = typeof err.message === 'string' ? err.message : 'Failed to publish timetable.';
      setAiError(msg);
      handleValidatePreview();
    } finally {
      setApplyingSchedule(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {importToast && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '10px',
            background: '#ECFDF5',
            border: '1px solid #6EE7B7',
            color: '#065F46',
            fontSize: '13px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <span>{importToast.text}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {onNavigateToSubjects && (
              <button
                type="button"
                onClick={onNavigateToSubjects}
                className="btn-primary"
                style={{ fontSize: '12px', padding: '6px 12px' }}
              >
                Manage Curriculum Subjects
              </button>
            )}
            <button type="button" onClick={() => setImportToast(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: 700, color: '#065F46' }}>
              ×
            </button>
          </div>
        </div>
      )}
      {/* Top Controls */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '14px',
        padding: '18px 24px',
        background: 'var(--card-bg, #fff)',
        borderRadius: '12px',
        border: '1px solid var(--border-color)',
      }}>
        <div>
          <h4 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
            Weekly Master Class Schedule Builder
          </h4>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            Configure 6-day periods, subject allocations, and assigned instructors.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', fontWeight: 600 }}>AY:</span>
            <select
              value={selectedAcademicYear}
              onChange={(e) => setSelectedAcademicYear(e.target.value)}
              className="input-field"
              style={{ padding: '6px 10px', fontSize: '13px' }}
            >
              <option value="2025-26">2025-26</option>
              <option value="2024-25">2024-25</option>
              <option value="2026-27">2026-27</option>
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', fontWeight: 600 }}>Grade:</span>
            <select
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
              disabled={isClassTeacherMode && Boolean(lockedGrade)}
              className="input-field"
              style={{ padding: '6px 12px', fontSize: '13px', opacity: (isClassTeacherMode && lockedGrade) ? 0.75 : 1 }}
            >
              {['Nursery', 'LKG', 'UKG', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map((g) => (
                <option key={g} value={g}>Class {g}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', fontWeight: 600 }}>Section:</span>
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              disabled={isClassTeacherMode && Boolean(lockedSection)}
              className="input-field"
              style={{ padding: '6px 12px', fontSize: '13px', opacity: (isClassTeacherMode && lockedSection) ? 0.75 : 1 }}
            >
              {['A', 'B', 'C', 'D'].map((s) => (
                <option key={s} value={s}>Section {s}</option>
              ))}
            </select>
          </div>

          <button
            onClick={() => {
              setShowAiModal(true);
              setAiError(null);
            }}
            className="btn-primary"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              fontSize: '12px',
              fontWeight: 700,
              background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.25)',
              cursor: 'pointer',
            }}
          >
            <Sparkles size={14} /> AI Parse PDF / Image Schedule
          </button>
        </div>
      </div>

      {message && (
        <div style={{ padding: '10px 14px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', color: '#166534', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <CheckCircle2 size={16} /> {message}
        </div>
      )}

      {/* Schedule Table Grid */}
      {(() => {
        const toSortMins = (timeStr, fallbackP) => {
          const raw = String(timeStr || '').trim().toUpperCase().split('-')[0].trim();
          const m = raw.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/);
          if (m) {
            let hr = parseInt(m[1], 10);
            const mn = parseInt(m[2], 10);
            const mer = m[3];
            if (mer === 'PM' && hr < 12) hr += 12;
            else if (mer === 'AM' && hr === 12) hr = 0;
            else if (!mer && hr >= 1 && hr <= 6) hr += 12;
            return hr * 60 + mn;
          }
          return 1440 + (Number(fallbackP) || 0);
        };

        const periodSet = new Set(PERIODS);
        const periodTimeMeta = {};
        if (timetableData) {
          DAYS.forEach((d) => {
            (timetableData[d] || []).forEach((s) => {
              if (s.period_number !== null && s.period_number !== undefined && s.period_number !== '') {
                const pn = Number(s.period_number);
                if (!Number.isNaN(pn)) {
                  periodSet.add(pn);
                  const mins = toSortMins(s.start_time, pn);
                  if (!periodTimeMeta[pn] || mins < periodTimeMeta[pn].mins) {
                    periodTimeMeta[pn] = { mins, start: s.start_time, end: s.end_time };
                  }
                }
              }
            });
          });
        }
        const dynamicPeriods = Array.from(periodSet).sort((a, b) => {
          const ma = periodTimeMeta[a]?.mins ?? (1440 + a);
          const mb = periodTimeMeta[b]?.mins ?? (1440 + b);
          if (ma !== mb) return ma - mb;
          return a - b;
        });
        const breakPeriods = new Set();
        dynamicPeriods.forEach((p) => {
          const slotsAtP = DAYS.map((d) => (timetableData?.[d] || []).find((s) => s.period_number === p)).filter(Boolean);
          if (slotsAtP.length > 0 && slotsAtP.every((s) => s.slot_type && s.slot_type !== 'CLASS')) {
            breakPeriods.add(p);
          }
        });

        return (
          <div className="tech-card" style={{ padding: '20px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', minWidth: '850px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '2px solid var(--border-color)' }}>
                  <th style={{ padding: '12px', textAlign: 'left', width: '100px', fontWeight: 700 }}>Day</th>
                  {dynamicPeriods.map((p) => {
                    const isBreakCol = breakPeriods.has(p);
                    const meta = periodTimeMeta[p];
                    return (
                      <th key={p} style={{ padding: '12px', textAlign: 'center', fontWeight: 700, background: isBreakCol ? '#fffbeb' : undefined, color: isBreakCol ? '#b45309' : undefined }}>
                        <div>{isBreakCol ? '☕ Break' : `Period ${p}`}</div>
                        {meta?.start && (
                          <div style={{ fontSize: '10px', fontWeight: 600, opacity: 0.85, marginTop: '2px' }}>
                            {meta.start}{meta.end ? ` - ${meta.end}` : ''}
                          </div>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {DAYS.map((day) => {
                  const daySlots = timetableData?.[day] || [];
                  return (
                    <tr key={day} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '12px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {day}
                      </td>
                      {dynamicPeriods.map((p) => {
                        const slot = daySlots.find((s) => s.period_number === p);
                        const isBreakSlot = slot && slot.slot_type && slot.slot_type !== 'CLASS';
                        const defaultBg = slot ? (isBreakSlot ? '#fffbeb' : 'rgba(99, 102, 241, 0.04)') : '#fff';
                        return (
                          <td
                            key={p}
                            onClick={() => handleOpenEdit(day, p, slot)}
                            style={{
                              padding: '8px',
                              textAlign: 'center',
                              verticalAlign: 'top',
                              cursor: 'pointer',
                              background: defaultBg,
                              borderLeft: isBreakSlot ? '1px dashed #fde68a' : undefined,
                              borderRight: isBreakSlot ? '1px dashed #fde68a' : undefined,
                              transition: 'background 0.15s ease',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.background = isBreakSlot ? '#fef3c7' : 'rgba(99, 102, 241, 0.12)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.background = defaultBg; }}
                          >
                            {slot ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                <span style={{ fontWeight: 700, color: isBreakSlot ? '#b45309' : 'var(--primary)', fontSize: '12px' }}>
                                  {isBreakSlot ? (slot.slot_type === 'LUNCH' ? '🍽️ ' : slot.slot_type === 'ASSEMBLY' ? '🏫 ' : '☕ ') : ''}
                                  {slot.subject_name}
                                </span>
                                {slot.teacher_name && (
                                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                    {slot.teacher_name}
                                  </span>
                                )}
                                <span style={{ fontSize: '10px', color: isBreakSlot ? '#92400e' : 'var(--text-muted)' }}>
                                  {slot.start_time}{slot.end_time ? ` - ${slot.end_time}` : ''}{!isBreakSlot ? ` • ${slot.room_number || 'Room'}` : ''}
                                </span>
                              </div>
                            ) : (
                              <div style={{ padding: '12px 0', color: '#cbd5e1' }}>
                                <Plus size={14} style={{ margin: '0 auto' }} />
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })()}

      {/* AI Teacher-Leave & Daily Substitute Allocation Panel (Admin only) */}
      {!isClassTeacherMode && (
      <div className="tech-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
          <div>
            <h4 style={{ fontSize: '15px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              <Sparkles size={16} color="var(--primary)" /> AI Teacher Leave & Automatic Substitute Manager
            </h4>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              When a teacher is on leave, automatically assign their scheduled periods for that day to free teachers matched by subject, grade & workload.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <input
              type="date"
              value={subDate}
              onChange={(e) => setSubDate(e.target.value)}
              className="input-field"
              style={{ width: 'auto', fontSize: '12px' }}
            />
            <select
              value={leaveTeacherId}
              onChange={(e) => setLeaveTeacherId(e.target.value)}
              className="input-field"
              style={{ minWidth: '200px', fontSize: '12px' }}
            >
              <option value="">-- Select Teacher on Leave --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.full_name}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAutoAllocateSubstitutes}
              disabled={allocatingSubs || !leaveTeacherId}
              className="btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', fontSize: '12px', fontWeight: 700 }}
            >
              <Sparkles size={14} /> {allocatingSubs ? 'Allocating...' : 'Auto-Allocate Substitutes (AI)'}
            </button>
          </div>
        </div>

        {loadingSubs ? (
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', padding: '12px 0' }}>Loading substitutions for {subDate}...</div>
        ) : substitutions.length === 0 ? (
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', background: '#f8fafc', padding: '14px', borderRadius: '8px', border: '1px dashed #cbd5e1' }}>
            No teacher leave substitutions recorded for <strong>{subDate}</strong>. Select a teacher above or approve a teacher leave to auto-assign substitutes.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                  <th style={{ padding: '8px 10px' }}>Period</th>
                  <th style={{ padding: '8px 10px' }}>Class</th>
                  <th style={{ padding: '8px 10px' }}>Subject</th>
                  <th style={{ padding: '8px 10px' }}>Absent Teacher</th>
                  <th style={{ padding: '8px 10px' }}>AI-Assigned Substitute</th>
                  <th style={{ padding: '8px 10px' }}>AI Rationale</th>
                  <th style={{ padding: '8px 10px', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {substitutions.map((sub) => (
                  <tr key={sub.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '8px 10px', fontWeight: 700 }}>P{sub.period_number} <span style={{ fontWeight: 400, color: '#64748b' }}>({sub.time})</span></td>
                    <td style={{ padding: '8px 10px', fontWeight: 600 }}>Class {sub.grade}-{sub.section}</td>
                    <td style={{ padding: '8px 10px' }}>{sub.subject_name}</td>
                    <td style={{ padding: '8px 10px', color: '#dc2626', fontWeight: 600 }}>{sub.absent_teacher_name}</td>
                    <td style={{ padding: '8px 10px' }}>
                      <span style={{
                        padding: '3px 8px',
                        borderRadius: '6px',
                        fontWeight: 700,
                        background: sub.status === 'ASSIGNED' ? '#ecfdf5' : '#fef2f2',
                        color: sub.status === 'ASSIGNED' ? '#047857' : '#b91c1c',
                      }}>
                        {sub.substitute_teacher_name}
                      </span>
                    </td>
                    <td style={{ padding: '8px 10px', color: '#475569', maxWidth: '300px' }}>{sub.reason}</td>
                    <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => handleRemoveSubstitution(sub.id)}
                        style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer' }}
                        title="Remove substitution"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      )}

      {/* Edit Slot Modal */}
      {editingSlot && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.7)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px',
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '12px',
            width: '100%',
            maxWidth: '460px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
              <h4 style={{ fontSize: '16px', fontWeight: 800 }}>
                Edit Slot: {editingSlot.dayName} • Period {editingSlot.periodNum} (Class {selectedGrade}-{selectedSection})
              </h4>
              <button onClick={() => setEditingSlot(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveSlot} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600 }}>Slot Type</label>
                <select
                  value={slotForm.slot_type}
                  onChange={(e) => setSlotForm({ ...slotForm, slot_type: e.target.value })}
                  className="input-field"
                  style={{ width: '100%', marginTop: '4px' }}
                >
                  <option value="CLASS">Academic Class</option>
                  <option value="BREAK">Recess / Short Break</option>
                  <option value="LUNCH">Lunch Period</option>
                  <option value="ASSEMBLY">Morning Assembly</option>
                </select>
              </div>

              {slotForm.slot_type === 'CLASS' && (
                <>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600 }}>Subject</label>
                    <select
                      value={slotForm.subject_id}
                      onChange={(e) => setSlotForm({ ...slotForm, subject_id: e.target.value })}
                      className="input-field"
                      style={{ width: '100%', marginTop: '4px' }}
                      required
                    >
                      <option value="">-- Choose Subject --</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600 }}>Faculty / Teacher</label>
                    <select
                      value={slotForm.teacher_id}
                      onChange={(e) => setSlotForm({ ...slotForm, teacher_id: e.target.value })}
                      className="input-field"
                      style={{ width: '100%', marginTop: '4px' }}
                      required
                    >
                      <option value="">-- Assign Instructor --</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>{t.full_name} ({t.email})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600 }}>Room / Laboratory</label>
                    <input
                      type="text"
                      placeholder="e.g. Room 302 / Physics Lab"
                      value={slotForm.room_number}
                      onChange={(e) => setSlotForm({ ...slotForm, room_number: e.target.value })}
                      className="input-field"
                      style={{ width: '100%', marginTop: '4px' }}
                    />
                  </div>
                </>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>Start Time</label>
                  <input
                    type="time"
                    value={slotForm.start_time}
                    onChange={(e) => setSlotForm({ ...slotForm, start_time: e.target.value })}
                    className="input-field"
                    style={{ width: '100%', marginTop: '4px' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>End Time</label>
                  <input
                    type="time"
                    value={slotForm.end_time}
                    onChange={(e) => setSlotForm({ ...slotForm, end_time: e.target.value })}
                    className="input-field"
                    style={{ width: '100%', marginTop: '4px' }}
                    required
                  />
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 600, color: '#334155', cursor: 'pointer', background: '#f8fafc', padding: '8px 10px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                <input
                  type="checkbox"
                  checked={applyAllWeekdays}
                  onChange={(e) => setApplyAllWeekdays(e.target.checked)}
                />
                <span>Apply this period across all days (Mon – Sat)</span>
              </label>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="submit" className="btn-primary" style={{ flex: 1, padding: '10px' }}>
                  Save Slot
                </button>
                {editingSlot?.id && (
                  <button
                    type="button"
                    onClick={handleDeleteSlot}
                    className="btn-secondary"
                    style={{ padding: '10px 14px', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '4px' }}
                    title="Clear this slot"
                  >
                    <Trash2 size={15} /> Clear Slot
                  </button>
                )}
                <button type="button" onClick={() => setEditingSlot(null)} className="btn-secondary" style={{ padding: '10px 16px' }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* AI Timetable Document Parser Modal */}
      {showAiModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAiModal(false);
          }}
        >
          <div
            className="tech-card"
            style={{
              width: '100%',
              maxWidth: '850px',
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
              padding: 0,
              borderRadius: '16px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '20px 24px',
                borderBottom: '1px solid var(--border-color)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'linear-gradient(135deg, rgba(99,102,241,0.06) 0%, rgba(139,92,246,0.02) 100%)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(99,102,241,0.3)',
                  }}
                >
                  <Sparkles size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                    AI Timetable Document Parser
                  </h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
                    Upload a class schedule PDF, scan, or photo — Gemini AI automatically maps days, periods, times & teachers.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowAiModal(false);
                  setAiFile(null);
                  setParsedSchedule(null);
                  setAiError(null);
                }}
                className="btn-icon"
                style={{ padding: '6px', borderRadius: '8px' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Content Body */}
            <div style={{ padding: '24px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {aiError && (
                <div
                  style={{
                    padding: '12px 16px',
                    borderRadius: '10px',
                    background: '#FEF2F2',
                    border: '1px solid #FCA5A5',
                    color: '#991B1B',
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <AlertCircle size={16} color="#EF4444" />
                  <span>{aiError}</span>
                </div>
              )}

              {/* Target Class Indicator */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 16px',
                  borderRadius: '10px',
                  background: '#EEF2FF',
                  border: '1px solid #C7D2FE',
                }}
              >
                <span style={{ fontSize: '12.5px', color: '#3730A3', fontWeight: 700 }}>
                  Target: Class {selectedGrade}-{selectedSection} (Academic Year 2025-26)
                </span>
                <span style={{ fontSize: '11px', color: '#4338CA', fontWeight: 600 }}>
                  Powered by Gemini 2.5 Flash Vision
                </span>
              </div>

              {/* Upload Drop Zone */}
              {!parsedSchedule && !parsingAi && (
                <div
                  onDragEnter={(e) => { e.preventDefault(); setDragActive(true); }}
                  onDragLeave={(e) => { e.preventDefault(); setDragActive(false); }}
                  onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      handleAiFileSelect(e.dataTransfer.files[0]);
                    }
                  }}
                  onClick={() => aiFileInputRef.current?.click()}
                  style={{
                    border: `2px dashed ${dragActive ? 'var(--primary)' : 'var(--border-color)'}`,
                    borderRadius: '14px',
                    padding: '38px 20px',
                    textAlign: 'center',
                    background: dragActive ? 'rgba(99,102,241,0.04)' : '#F8FAFC',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <input
                    ref={aiFileInputRef}
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.csv,.txt"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleAiFileSelect(e.target.files[0]);
                      }
                    }}
                    style={{ display: 'none' }}
                  />
                  <UploadCloud
                    size={44}
                    style={{ color: dragActive ? 'var(--primary)' : '#94A3B8', margin: '0 auto 12px auto' }}
                  />
                  <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {aiFile ? aiFile.name : 'Click to select or drop Class Timetable PDF / Image here'}
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
                    Supports PDF schedules, scans, phone photos of printed timetables, or CSV exports
                  </p>
                </div>
              )}

              {/* Parsing Progress Animation */}
              {parsingAi && (
                <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                  <RefreshCw size={32} className="animate-spin" style={{ color: 'var(--primary)', margin: '0 auto 14px auto' }} />
                  <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
                    Scanning Timetable Document with Gemini AI...
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Extracting Monday–Saturday periods, times, subjects, and instructor allocations...
                  </p>
                </div>
              )}

              {/* Editable Parsed Preview Table */}
              {parsedSchedule && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: '10px',
                      background: previewValidation?.valid === false ? '#FFFBEB' : '#ECFDF5',
                      border: `1px solid ${previewValidation?.valid === false ? '#FDE68A' : '#A7F3D0'}`,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: previewValidation?.valid === false ? '#92400E' : '#065F46' }}>
                        {parsedSchedule.detected_title || `Class ${selectedGrade}-${selectedSection} Timetable`} ({parsedSchedule.extraction_method || 'parsed'})
                      </div>
                      <div style={{ fontSize: '11.5px', color: previewValidation?.valid === false ? '#B45309' : '#047857', marginTop: '2px' }}>
                        {parsedSchedule.teaching_periods_count ?? parsedSchedule.slots.filter((s) => !['BREAK', 'LUNCH', 'ASSEMBLY'].includes((s.slot_type || 'CLASS').toUpperCase())).length} teaching period(s) •{' '}
                        {parsedSchedule.breaks_count ?? parsedSchedule.slots.filter((s) => ['BREAK', 'LUNCH', 'ASSEMBLY'].includes((s.slot_type || 'CLASS').toUpperCase())).length} break(s) •{' '}
                        Draft v{parsedSchedule.version_number || 1}
                        {previewValidation?.errors?.length > 0 && ` • ${previewValidation.errors.length} validation issue(s) to review`}
                      </div>
                      {(parsedSchedule.matched_subjects?.length > 0 || parsedSchedule.unmatched_subjects?.length > 0) && (
                        <div style={{ fontSize: '11px', marginTop: '4px', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                          {parsedSchedule.matched_subjects?.length > 0 && (
                            <span style={{ color: '#065F46' }}>Matched: {parsedSchedule.matched_subjects.join(', ')}</span>
                          )}
                          {parsedSchedule.unmatched_subjects?.length > 0 && (
                            <span style={{ color: '#B45309', fontWeight: 700 }}>Unmatched (map below): {parsedSchedule.unmatched_subjects.join(', ')}</span>
                          )}
                        </div>
                      )}
                      {parsedSchedule.subject_conflicts?.length > 0 && (
                        <div style={{ marginTop: '6px', padding: '8px 10px', borderRadius: '8px', background: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B', fontSize: '11.5px' }}>
                          {parsedSchedule.subject_conflicts.map((c, idxC) => (
                            <div key={idxC}>• Conflict: {c.reason}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Auto-Register Missing Subjects & Applicability Approval Panel */}
                  {(newSubjectsDraft.length > 0 || (parsedSchedule.applicability_updates_needed?.length > 0)) && (
                    <div style={{ padding: '12px 14px', borderRadius: '10px', background: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {newSubjectsDraft.length > 0 && (
                        <div>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', cursor: 'pointer', marginBottom: '8px' }}>
                            <input
                              type="checkbox"
                              checked={autoRegisterSubjects}
                              onChange={(e) => setAutoRegisterSubjects(e.target.checked)}
                            />
                            Automatically register missing curriculum subjects ({newSubjectsDraft.length})
                          </label>
                          {autoRegisterSubjects && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '8px' }}>
                              {newSubjectsDraft.map((ns, idxN) => (
                                <div key={ns.original_name} style={{ display: 'flex', gap: '6px', alignItems: 'center', padding: '6px 8px', background: '#fff', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
                                  <input
                                    type="text"
                                    value={ns.name}
                                    onChange={(e) => setNewSubjectsDraft((prev) => prev.map((x, j) => (j === idxN ? { ...x, name: e.target.value } : x)))}
                                    className="input-field"
                                    style={{ fontSize: '11.5px', padding: '4px 6px', flex: 1 }}
                                    title="Subject Name"
                                  />
                                  <input
                                    type="text"
                                    value={ns.code}
                                    onChange={(e) => setNewSubjectsDraft((prev) => prev.map((x, j) => (j === idxN ? { ...x, code: e.target.value.toUpperCase() } : x)))}
                                    className="input-field"
                                    style={{ fontSize: '11.5px', padding: '4px 6px', width: '78px', fontFamily: 'monospace' }}
                                    title="Subject Code"
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {parsedSchedule.applicability_updates_needed?.length > 0 && (
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: 700, color: '#92400E', marginBottom: '4px' }}>
                            Existing subjects requiring Class {selectedGrade} applicability approval:
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {parsedSchedule.applicability_updates_needed.map((au) => {
                              const checked = approvedExtendIds.includes(au.subject_id);
                              return (
                                <label key={au.subject_id} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11.5px', padding: '4px 8px', borderRadius: '6px', background: '#FFFBEB', border: '1px solid #FDE68A', cursor: 'pointer' }}>
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => {
                                      setApprovedExtendIds((prev) =>
                                        e.target.checked ? [...prev, au.subject_id] : prev.filter((id) => id !== au.subject_id)
                                      );
                                    }}
                                  />
                                  Extend <strong>{au.subject_name}</strong> to Class {selectedGrade}
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {previewValidation?.errors?.length > 0 && (
                    <div style={{ padding: '10px 14px', borderRadius: '8px', background: '#FEF2F2', border: '1px solid #FCA5A5', maxHeight: '95px', overflowY: 'auto' }}>
                      {previewValidation.errors.map((ve, idx) => (
                        <div key={idx} style={{ fontSize: '11.5px', color: '#991B1B' }}>• {ve.reason}</div>
                      ))}
                    </div>
                  )}

                  <div style={{ maxHeight: '280px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '10px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5px' }}>
                      <thead>
                        <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'left' }}>
                          <th style={{ padding: '7px 8px' }}>Day</th>
                          <th style={{ padding: '7px 8px' }}>P#</th>
                          <th style={{ padding: '7px 8px' }}>Start</th>
                          <th style={{ padding: '7px 8px' }}>End</th>
                          <th style={{ padding: '7px 8px' }}>Type</th>
                          <th style={{ padding: '7px 8px' }}>Curriculum Subject</th>
                          <th style={{ padding: '7px 8px' }}>Teacher</th>
                          <th style={{ padding: '7px 8px' }}>Room</th>
                          <th style={{ padding: '7px 8px' }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsedSchedule.slots.map((slot, i) => {
                          const isBreak = ['BREAK', 'LUNCH', 'ASSEMBLY'].includes((slot.slot_type || 'CLASS').toUpperCase());
                          const needsSubjMap = !isBreak && !slot.subject_id;
                          return (
                            <tr key={i} style={{ borderBottom: '1px solid #F1F5F9', background: needsSubjMap ? '#FFFBEB' : '#fff' }}>
                              <td style={{ padding: '5px 6px' }}>
                                <select
                                  value={slot.day_of_week}
                                  onChange={(e) => {
                                    const dow = parseInt(e.target.value, 10);
                                    updatePreviewSlot(i, { day_of_week: dow, day_name: DAYS[dow] });
                                  }}
                                  className="input-field"
                                  style={{ padding: '3px 4px', fontSize: '11px' }}
                                >
                                  {DAYS.map((d, idxD) => <option key={d} value={idxD}>{d.slice(0, 3)}</option>)}
                                </select>
                              </td>
                              <td style={{ padding: '5px 6px' }}>
                                {isBreak ? (
                                  <span style={{ fontWeight: 700, color: '#0369A1' }}>Break</span>
                                ) : (
                                  <input
                                    type="number"
                                    min="1"
                                    max="12"
                                    value={slot.period_number}
                                    onChange={(e) => updatePreviewSlot(i, { period_number: parseInt(e.target.value || '1', 10) })}
                                    className="input-field"
                                    style={{ width: '44px', padding: '3px 4px', fontSize: '11px' }}
                                  />
                                )}
                              </td>
                              <td style={{ padding: '5px 6px' }}>
                                <input
                                  type="text"
                                  value={slot.start_time || ''}
                                  onChange={(e) => updatePreviewSlot(i, { start_time: e.target.value })}
                                  placeholder="08:30"
                                  className="input-field"
                                  style={{ width: '56px', padding: '3px 4px', fontSize: '11px' }}
                                />
                              </td>
                              <td style={{ padding: '5px 6px' }}>
                                <input
                                  type="text"
                                  value={slot.end_time || ''}
                                  onChange={(e) => updatePreviewSlot(i, { end_time: e.target.value })}
                                  placeholder="09:15"
                                  className="input-field"
                                  style={{ width: '56px', padding: '3px 4px', fontSize: '11px' }}
                                />
                              </td>
                              <td style={{ padding: '5px 6px' }}>
                                <select
                                  value={slot.slot_type || 'CLASS'}
                                  onChange={(e) => updatePreviewSlot(i, { slot_type: e.target.value })}
                                  className="input-field"
                                  style={{ padding: '3px 4px', fontSize: '11px' }}
                                >
                                  <option value="CLASS">CLASS</option>
                                  <option value="BREAK">BREAK</option>
                                  <option value="LUNCH">LUNCH</option>
                                  <option value="ASSEMBLY">ASSEMBLY</option>
                                </select>
                              </td>
                              <td style={{ padding: '5px 6px' }}>
                                {isBreak ? (
                                  <span style={{ color: 'var(--text-muted)' }}>— ({slot.slot_type})</span>
                                ) : (
                                  <select
                                    value={slot.subject_id || ''}
                                    onChange={(e) => {
                                      const sObj = subjects.find((s) => s.id === e.target.value);
                                      updatePreviewSlot(i, { subject_id: e.target.value || null, subject_name: sObj?.name || slot.subject_name });
                                    }}
                                    className="input-field"
                                    style={{ padding: '3px 4px', fontSize: '11px', borderColor: needsSubjMap ? '#F59E0B' : undefined }}
                                  >
                                    <option value="">Map: {slot.subject_name || 'Select...'}</option>
                                    {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}{s.code ? ` (${s.code})` : ''}</option>)}
                                  </select>
                                )}
                              </td>
                              <td style={{ padding: '5px 6px' }}>
                                {isBreak ? '—' : (
                                  <select
                                    value={slot.teacher_id || ''}
                                    onChange={(e) => {
                                      const tObj = teachers.find((t) => t.id === e.target.value);
                                      updatePreviewSlot(i, { teacher_id: e.target.value || null, teacher_name: tObj?.full_name || '' });
                                    }}
                                    className="input-field"
                                    style={{ padding: '3px 4px', fontSize: '11px' }}
                                  >
                                    <option value="">{slot.teacher_name ? `Unmatched: ${slot.teacher_name}` : 'Select teacher...'}</option>
                                    {teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                                  </select>
                                )}
                              </td>
                              <td style={{ padding: '5px 6px' }}>
                                <input
                                  type="text"
                                  value={slot.room_number || ''}
                                  onChange={(e) => updatePreviewSlot(i, { room_number: e.target.value })}
                                  className="input-field"
                                  style={{ width: '64px', padding: '3px 4px', fontSize: '11px' }}
                                />
                              </td>
                              <td style={{ padding: '5px 6px' }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setParsedSchedule((p) => ({
                                      ...p,
                                      slots: p.slots.filter((_, idxR) => idxR !== i),
                                    }));
                                  }}
                                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#EF4444' }}
                                  title="Remove period"
                                >
                                  ×
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', marginTop: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setAiFile(null);
                        setParsedSchedule(null);
                        setPreviewValidation(null);
                      }}
                      className="btn-secondary"
                      disabled={applyingSchedule || savingDraft}
                    >
                      Upload Another File
                    </button>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button type="button" onClick={handleValidatePreview} className="btn-secondary" disabled={applyingSchedule || savingDraft}>
                        Validate
                      </button>
                      <button type="button" onClick={handleSaveDraft} className="btn-secondary" disabled={applyingSchedule || savingDraft}>
                        {savingDraft ? 'Saving Draft...' : 'Save as Draft'}
                      </button>
                      <button
                        type="button"
                        onClick={handleApplyAiSchedule}
                        className="btn-primary"
                        disabled={applyingSchedule || savingDraft}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                      >
                        <Check size={16} />
                        {applyingSchedule ? 'Publishing...' : `Publish Timetable (${selectedGrade}-${selectedSection})`}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
