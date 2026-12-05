import React, { useState, useMemo } from 'react';
import {
  Sparkles, Calendar, CheckCircle2, ChevronRight, ChevronLeft, ChevronDown,
  Upload, AlertTriangle, X, Layers, SlidersHorizontal, RotateCcw, Wand2
} from 'lucide-react';
import { api } from '../../api';

const PRESETS = [
  { name: 'Unit Test 1', code: 'UT-1', type: 'Unit Test', term: 'Term 1' },
  { name: 'Unit Test 2', code: 'UT-2', type: 'Unit Test', term: 'Term 1' },
  { name: 'Unit Test 3', code: 'UT-3', type: 'Unit Test', term: 'Term 2' },
  { name: 'Half Yearly Examination', code: 'HY', type: 'Term Exam', term: 'Term 1' },
  { name: 'Pre-Board Examination', code: 'PB', type: 'Pre-Board', term: 'Term 2' },
  { name: 'Annual Examination', code: 'ANN', type: 'Annual Exam', term: 'Annual' },
  { name: 'Custom Examination', code: '', type: 'Term Exam', term: 'Term 1' },
];

export default function ExamCreationWizard({
  schoolAy = '2025-26',
  availableYears = ['2025-26'],
  availableGrades = [],
  availableSections = ['A'],
  curriculumLevels = [],
  subjects = [],
  onClose,
  onCreated,
}) {
  const [step, setStep] = useState(1); // 1: Setup, 2: Smart Datesheet, 3: Review & Create
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [error, setError] = useState('');
  const [loadingStep, setLoadingStep] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey] = useState(() => `wiz-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  // Step 1 State
  const [setup, setSetup] = useState(() => ({
    preset: 'Unit Test 1',
    name: 'Unit Test 1',
    exam_code: 'UT-1',
    academic_year: schoolAy,
    term: 'Term 1',
    exam_type: 'Unit Test',
    applicable_levels: [],
    applicable_grades: availableGrades.length ? [availableGrades[0]] : ['10'],
    applicable_sections: availableSections.length ? [...availableSections] : ['A'],
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    total_marks: 40,
    passing_percentage: 33,
    instructions: '',
  }));

  // Step 2 State
  const [datesheetMode, setDatesheetMode] = useState('auto'); // 'auto' | 'upload'
  const [resolvedCurriculum, setResolvedCurriculum] = useState(null);
  const [subjectSchedules, setSubjectSchedules] = useState({}); // { subject_id: { included, exam_date, start_time, end_time, max_marks, passing_marks } }
  const [classOverrides, setClassOverrides] = useState({}); // { `${grade}::${subject_id}`: { exam_date, max_marks, passing_marks, start_time, end_time } }
  const [sectionOverrides, setSectionOverrides] = useState({}); // { `${grade}::${section}::${subject_id}`: { ... } }
  const [expandedCustomize, setExpandedCustomize] = useState({}); // { subject_id: true }

  // Step 2 Option B (Upload Datesheet)
  const [dsFile, setDsFile] = useState(null);
  const [dsRows, setDsRows] = useState([]);
  const [dsWarnings, setDsWarnings] = useState([]);
  const [dsParsing, setDsParsing] = useState(false);

  const selectPreset = (p) => {
    setSetup((prev) => ({
      ...prev,
      preset: p.name,
      name: p.name === 'Custom Examination' ? '' : p.name,
      exam_code: p.code,
      exam_type: p.type,
      term: p.term,
    }));
  };

  const toggleItem = (field, val) => {
    setSetup((prev) => {
      const list = prev[field] || [];
      return { ...prev, [field]: list.includes(val) ? list.filter((x) => x !== val) : [...list, val] };
    });
  };

  const selectLevel = (lvl) => {
    const lvlGrades = (lvl.applicable_grades || []).map((g) => String(g).trim()).filter((g) => availableGrades.includes(g) || availableGrades.length === 0);
    setSetup((prev) => ({
      ...prev,
      applicable_levels: [lvl.name],
      applicable_grades: lvlGrades.length > 0 ? lvlGrades : prev.applicable_grades,
    }));
  };

  const handleContinueToDatesheet = async () => {
    setError('');
    if (!setup.name.trim()) return setError('Please enter an Examination Name.');
    if (!setup.applicable_grades.length) return setError('Please select at least one Class.');
    if (!setup.applicable_sections.length) return setError('Please select at least one Section.');
    if (setup.end_date < setup.start_date) return setError('End Date cannot be earlier than Start Date.');

    setLoadingStep(true);
    try {
      const res = await api.wizardResolveCurriculum({
        academic_year: setup.academic_year,
        applicable_grades: setup.applicable_grades,
        applicable_sections: setup.applicable_sections,
      });
      setResolvedCurriculum(res);

      // Initialize subject schedules for newly resolved subjects (preserving existing edits if user stepped back)
      const allBuckets = [
        ...(res.common_subjects || []),
        ...(res.class_specific_subjects || []),
        ...(res.optional_elective_subjects || []),
      ];
      const defMax = Number(setup.total_marks || 100);
      const defPass = Math.round((defMax * Number(setup.passing_percentage || 33)) / 100);

      setSubjectSchedules((prev) => {
        const next = { ...prev };
        allBuckets.forEach((item, idx) => {
          if (!next[item.subject_id]) {
            const dt = new Date(setup.start_date);
            dt.setDate(dt.getDate() + idx);
            const clamped = dt.toISOString().slice(0, 10) > setup.end_date ? setup.end_date : dt.toISOString().slice(0, 10);
            next[item.subject_id] = {
              included: true,
              exam_date: clamped,
              start_time: '09:00',
              end_time: '12:00',
              max_marks: defMax,
              passing_marks: defPass,
            };
          }
        });
        return next;
      });
      setStep(2);
    } catch (err) {
      setError(err.message || 'Failed to load curriculum subjects for selected classes.');
    } finally {
      setLoadingStep(false);
    }
  };

  const handleAutoSuggestDates = async () => {
    const allBuckets = [
      ...(resolvedCurriculum?.common_subjects || []),
      ...(resolvedCurriculum?.class_specific_subjects || []),
      ...(resolvedCurriculum?.optional_elective_subjects || []),
    ];
    const includedIds = allBuckets.filter((s) => subjectSchedules[s.subject_id]?.included).map((s) => s.subject_id);
    if (!includedIds.length) return;
    try {
      const res = await api.wizardSuggestDates({
        start_date: setup.start_date,
        end_date: setup.end_date,
        subject_ids: includedIds,
        applicable_grades: setup.applicable_grades,
        applicable_sections: setup.applicable_sections,
      });
      setSubjectSchedules((prev) => {
        const next = { ...prev };
        Object.entries(res.suggestions || {}).forEach(([sid, dt]) => {
          if (next[sid]) next[sid] = { ...next[sid], exam_date: dt };
        });
        return next;
      });
    } catch (err) {
      setError(err.message || 'Could not auto-suggest dates.');
    }
  };

  const applyBulkAll = (patchFn) => {
    setSubjectSchedules((prev) => {
      const next = {};
      Object.entries(prev).forEach(([sid, cfg]) => {
        next[sid] = { ...cfg, ...patchFn(cfg) };
      });
      return next;
    });
  };

  const handleParseUploadedDatesheet = async () => {
    if (!dsFile) return setError('Select a PDF, PNG, JPG, or CSV datesheet file first.');
    setDsParsing(true);
    setError('');
    try {
      // Create a temporary preview via existing datesheet parser endpoint? Wait: if no exam exists yet, we can use a lightweight preview or parse directly after selecting an existing exam.
      // Actually we can call a parse preview using the first existing exam or parse client CSV/ask backend! Wait: let's check if we have an exam-independent parse or parse CSV locally / use existing endpoint.
      // Let's check: if there is at least one exam ID, or we can parse CSV locally + prompt if PDF needs an exam created first; better yet, let's support CSV/TXT instant preview here and PDF/Image via wizard!
      const text = dsFile.name.toLowerCase().endsWith('.csv') || dsFile.name.toLowerCase().endsWith('.txt')
        ? await dsFile.text()
        : '';
      if (text) {
        const lines = text.split(/\r?\n/).filter((l) => l.trim());
        const parsed = [];
        lines.slice(1).forEach((ln) => {
          const cols = ln.split(',').map((c) => c.trim());
          if (cols.length >= 4) {
            const matched = subjects.find((s) => s.name.toLowerCase() === cols[3].toLowerCase() || (s.code && s.code.toLowerCase() === (cols[4] || '').toLowerCase()));
            parsed.push({
              exam_date: cols[0] || setup.start_date,
              start_time: (cols[1] || '09:00-12:00').split('-')[0]?.trim() || '09:00',
              end_time: (cols[1] || '09:00-12:00').split('-')[1]?.trim() || '12:00',
              grade: cols[2]?.replace(/class|grade/i, '').split('-')[0]?.trim() || setup.applicable_grades[0],
              detected_subject: cols[3],
              matched_subject_id: matched?.id || '',
              max_marks: cols[5] || '',
              passing_marks: cols[6] || '',
              include: Boolean(matched),
            });
          }
        });
        setDsRows(parsed);
        setDsWarnings(parsed.some((r) => !r.matched_subject_id) ? ['Some subjects could not be matched to your curriculum. Please map or exclude them.'] : []);
      } else {
        setDsWarnings(['For PDF/PNG/JPG datesheet extraction, click "Save as Draft" in Step 3 or create the exam first and use Manage Exam → Schedule → Import Datesheet for full OCR parsing.']);
      }
    } catch (err) {
      setError(err.message || 'Failed to read datesheet file.');
    } finally {
      setDsParsing(false);
    }
  };

  // Build class-wise preview for Step 3
  const allSubjectsFlat = useMemo(() => {
    if (!resolvedCurriculum) return [];
    return [
      ...(resolvedCurriculum.common_subjects || []),
      ...(resolvedCurriculum.class_specific_subjects || []),
      ...(resolvedCurriculum.optional_elective_subjects || []),
    ];
  }, [resolvedCurriculum]);

  const classWisePreview = useMemo(() => {
    if (!resolvedCurriculum) return [];
    return (resolvedCurriculum.valid_class_sections || []).map(({ grade, section }) => {
      const items = allSubjectsFlat
        .filter((s) => subjectSchedules[s.subject_id]?.included)
        .filter((s) => s.applicable_class_sections.some((cs) => cs.grade === grade && cs.section === section))
        .map((s) => {
          const common = subjectSchedules[s.subject_id];
          const cOv = classOverrides[`${grade}::${s.subject_id}`] || {};
          const sOv = sectionOverrides[`${grade}::${section}::${s.subject_id}`] || {};
          return {
            subject_id: s.subject_id,
            subject_name: s.subject_name,
            exam_date: sOv.exam_date || cOv.exam_date || common.exam_date,
            start_time: sOv.start_time || cOv.start_time || common.start_time,
            end_time: sOv.end_time || cOv.end_time || common.end_time,
            max_marks: sOv.max_marks ?? cOv.max_marks ?? common.max_marks,
            passing_marks: sOv.passing_marks ?? cOv.passing_marks ?? common.passing_marks,
            hasOverride: Boolean(Object.keys(cOv).length || Object.keys(sOv).length),
          };
        });
      return { grade, section, items };
    });
  }, [resolvedCurriculum, allSubjectsFlat, subjectSchedules, classOverrides, sectionOverrides]);

  const handleFinalCreate = async (publishSchedule) => {
    setError('');
    const commonSchedules = allSubjectsFlat
      .filter((s) => subjectSchedules[s.subject_id]?.included)
      .map((s) => {
        const cfg = subjectSchedules[s.subject_id];
        return {
          subject_id: s.subject_id,
          exam_date: cfg.exam_date,
          start_time: cfg.start_time,
          end_time: cfg.end_time,
          max_marks: Number(cfg.max_marks),
          passing_marks: Number(cfg.passing_marks),
        };
      });

    if (!commonSchedules.length) {
      return setError('Include at least one curriculum subject before creating the examination.');
    }

    const cOvs = Object.entries(classOverrides).map(([k, v]) => {
      const [grade, subject_id] = k.split('::');
      return {
        grade,
        subject_id,
        exam_date: v.exam_date || null,
        start_time: v.start_time || null,
        end_time: v.end_time || null,
        max_marks: v.max_marks !== undefined && v.max_marks !== '' ? Number(v.max_marks) : null,
        passing_marks: v.passing_marks !== undefined && v.passing_marks !== '' ? Number(v.passing_marks) : null,
      };
    });

    const sOvs = Object.entries(sectionOverrides).map(([k, v]) => {
      const [grade, section, subject_id] = k.split('::');
      return {
        grade,
        section,
        subject_id,
        exam_date: v.exam_date || null,
        start_time: v.start_time || null,
        end_time: v.end_time || null,
        max_marks: v.max_marks !== undefined && v.max_marks !== '' ? Number(v.max_marks) : null,
        passing_marks: v.passing_marks !== undefined && v.passing_marks !== '' ? Number(v.passing_marks) : null,
      };
    });

    setSubmitting(true);
    try {
      const res = await api.wizardGenerateExam({
        idempotency_key: idempotencyKey,
        name: setup.name.trim(),
        exam_code: setup.exam_code || null,
        term: setup.term,
        academic_year: setup.academic_year,
        exam_type: setup.exam_type,
        applicable_levels: setup.applicable_levels,
        applicable_grades: setup.applicable_grades,
        applicable_sections: setup.applicable_sections,
        start_date: setup.start_date,
        end_date: setup.end_date,
        total_marks: Number(setup.total_marks || 100),
        passing_percentage: Number(setup.passing_percentage || 33),
        instructions: setup.instructions || null,
        publish_schedule: publishSchedule,
        common_schedules: commonSchedules,
        class_overrides: cOvs,
        section_overrides: sOvs,
      });
      onCreated(res.exam, publishSchedule);
    } catch (err) {
      setError(err.message || 'Failed to generate examination.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderSubjectGroup = (title, badgeText, items) => {
    if (!items || items.length === 0) return null;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
          <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>{title}</h4>
          <span className="pill pill-primary">{badgeText}</span>
        </div>
        <div style={{ overflowX: 'auto', border: '1px solid var(--border-color)', borderRadius: '10px' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Include</th>
                <th>Subject</th>
                <th>Applies To</th>
                <th>Date</th>
                <th>Start</th>
                <th>End</th>
                <th>Max Marks</th>
                <th>Passing</th>
                <th>Exceptions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const cfg = subjectSchedules[item.subject_id] || {};
                const isCustomOpen = Boolean(expandedCustomize[item.subject_id]);
                return (
                  <React.Fragment key={item.subject_id}>
                    <tr>
                      <td>
                        <input
                          type="checkbox"
                          checked={Boolean(cfg.included)}
                          onChange={(e) => setSubjectSchedules((p) => ({
                            ...p,
                            [item.subject_id]: { ...cfg, included: e.target.checked },
                          }))}
                        />
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{item.subject_name}</div>
                        {item.missing_teacher_sections?.length > 0 && (
                          <div style={{ fontSize: '11px', color: 'var(--accent-amber)', fontWeight: 600 }}>
                            No teacher: {item.missing_teacher_sections.join(', ')}
                          </div>
                        )}
                        {item.elective_notes?.map((n, i) => (
                          <div key={i} style={{ fontSize: '11px', color: 'var(--accent-rose)' }}>{n}</div>
                        ))}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                          {item.applicable_grades.map((g) => (
                            <span key={g} className="pill pill-indigo" style={{ fontSize: '11px', padding: '2px 7px' }}>
                              Class {g}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <input
                          type="date"
                          className="form-input"
                          style={{ padding: '6px 8px', minWidth: '130px' }}
                          value={cfg.exam_date || setup.start_date}
                          onChange={(e) => setSubjectSchedules((p) => ({ ...p, [item.subject_id]: { ...cfg, exam_date: e.target.value } }))}
                        />
                      </td>
                      <td>
                        <input
                          type="time"
                          className="form-input"
                          style={{ padding: '6px 8px', minWidth: '95px' }}
                          value={cfg.start_time || '09:00'}
                          onChange={(e) => setSubjectSchedules((p) => ({ ...p, [item.subject_id]: { ...cfg, start_time: e.target.value } }))}
                        />
                      </td>
                      <td>
                        <input
                          type="time"
                          className="form-input"
                          style={{ padding: '6px 8px', minWidth: '95px' }}
                          value={cfg.end_time || '12:00'}
                          onChange={(e) => setSubjectSchedules((p) => ({ ...p, [item.subject_id]: { ...cfg, end_time: e.target.value } }))}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="1"
                          className="form-input"
                          style={{ padding: '6px 8px', width: '74px' }}
                          value={cfg.max_marks ?? setup.total_marks}
                          onChange={(e) => setSubjectSchedules((p) => ({ ...p, [item.subject_id]: { ...cfg, max_marks: e.target.value } }))}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          className="form-input"
                          style={{ padding: '6px 8px', width: '74px' }}
                          value={cfg.passing_marks ?? 13}
                          onChange={(e) => setSubjectSchedules((p) => ({ ...p, [item.subject_id]: { ...cfg, passing_marks: e.target.value } }))}
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '5px 10px', fontSize: '11.5px' }}
                          onClick={() => setExpandedCustomize((p) => ({ ...p, [item.subject_id]: !p[item.subject_id] }))}
                        >
                          <SlidersHorizontal size={12} /> Customize
                        </button>
                      </td>
                    </tr>
                    {isCustomOpen && (
                      <tr>
                        <td colSpan="9" style={{ background: '#f8fafc', padding: '12px 16px' }}>
                          <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '8px', color: 'var(--text-secondary)' }}>
                            Class-Specific Overrides for {item.subject_name} (leave blank to inherit common schedule)
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {item.applicable_grades.map((g) => {
                              const ovKey = `${g}::${item.subject_id}`;
                              const ov = classOverrides[ovKey] || {};
                              return (
                                <div key={ovKey} style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                  <span style={{ fontWeight: 700, minWidth: '72px', fontSize: '12.5px' }}>Class {g}:</span>
                                  <input
                                    type="date"
                                    className="form-input"
                                    style={{ width: '140px', padding: '5px 8px', fontSize: '12px' }}
                                    value={ov.exam_date || ''}
                                    onChange={(e) => setClassOverrides((p) => ({ ...p, [ovKey]: { ...ov, exam_date: e.target.value } }))}
                                  />
                                  <input
                                    type="number"
                                    placeholder={`Max (${cfg.max_marks})`}
                                    className="form-input"
                                    style={{ width: '110px', padding: '5px 8px', fontSize: '12px' }}
                                    value={ov.max_marks ?? ''}
                                    onChange={(e) => setClassOverrides((p) => ({ ...p, [ovKey]: { ...ov, max_marks: e.target.value } }))}
                                  />
                                  <input
                                    type="number"
                                    placeholder={`Pass (${cfg.passing_marks})`}
                                    className="form-input"
                                    style={{ width: '110px', padding: '5px 8px', fontSize: '12px' }}
                                    value={ov.passing_marks ?? ''}
                                    onChange={(e) => setClassOverrides((p) => ({ ...p, [ovKey]: { ...ov, passing_marks: e.target.value } }))}
                                  />
                                  {Object.keys(ov).length > 0 && (
                                    <button
                                      type="button"
                                      className="btn-secondary"
                                      style={{ padding: '4px 8px', fontSize: '11px' }}
                                      onClick={() => setClassOverrides((p) => { const n = { ...p }; delete n[ovKey]; return n; })}
                                    >
                                      <RotateCcw size={11} /> Reset
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(10, 37, 64, 0.55)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1050, padding: '16px',
    }}>
      <div className="tech-card" style={{ width: '100%', maxWidth: '980px', maxHeight: '92vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {/* Header & 3-Step Indicator */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '19px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={18} color="var(--primary)" /> Create Examination
            </h3>
            <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
              {[
                { id: 1, label: '1. Examination Setup' },
                { id: 2, label: '2. Smart Datesheet' },
                { id: 3, label: '3. Review & Create' },
              ].map((s) => (
                <span
                  key={s.id}
                  className={step === s.id ? 'pill pill-primary' : (step > s.id ? 'pill pill-emerald' : 'pill')}
                  style={step < s.id ? { background: '#f1f5f9', color: 'var(--text-muted)' } : {}}
                >
                  {s.label}
                </span>
              ))}
            </div>
          </div>
          <button className="btn-secondary" style={{ padding: '7px' }} onClick={onClose}><X size={16} /></button>
        </div>

        {error && (
          <div style={{ padding: '10px 14px', borderRadius: '8px', background: '#fef2f2', color: '#991b1b', fontSize: '13px', fontWeight: 600 }}>
            {error}
          </div>
        )}

        {/* ── STEP 1: EXAMINATION SETUP ── */}
        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label className="form-label">Select Examination Type</label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    className={`filter-pill ${setup.preset === p.name ? 'active' : ''}`}
                    style={{ padding: '8px 14px', fontSize: '12.5px' }}
                    onClick={() => selectPreset(p)}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px' }}>
              <div>
                <label className="form-label">Examination Name *</label>
                <input className="form-input" value={setup.name} onChange={(e) => setSetup({ ...setup, name: e.target.value })} placeholder="e.g. Unit Test 1" />
              </div>
              <div>
                <label className="form-label">Start Date *</label>
                <input type="date" className="form-input" value={setup.start_date} onChange={(e) => setSetup({ ...setup, start_date: e.target.value })} />
              </div>
              <div>
                <label className="form-label">End Date *</label>
                <input type="date" className="form-input" value={setup.end_date} onChange={(e) => setSetup({ ...setup, end_date: e.target.value })} />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap', gap: '8px' }}>
                <label className="form-label" style={{ margin: 0 }}>Select Classes *</label>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="filter-pill"
                    onClick={() => setSetup((p) => ({ ...p, applicable_grades: [...availableGrades] }))}
                  >
                    Select All Classes
                  </button>
                  {curriculumLevels.map((lvl) => (
                    <button key={lvl.id} type="button" className="filter-pill" onClick={() => selectLevel(lvl)}>
                      {lvl.name}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {availableGrades.map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`filter-pill ${setup.applicable_grades.includes(g) ? 'active' : ''}`}
                    style={{ padding: '8px 14px', fontSize: '12.5px' }}
                    onClick={() => toggleItem('applicable_grades', g)}
                  >
                    Class {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="form-label">Applicable Sections (auto-selected; click to exclude)</label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {availableSections.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    className={`filter-pill ${setup.applicable_sections.includes(sec) ? 'active' : ''}`}
                    onClick={() => toggleItem('applicable_sections', sec)}
                  >
                    Section {sec}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label className="form-label">Default Maximum Marks</label>
                <input type="number" min="1" className="form-input" value={setup.total_marks} onChange={(e) => setSetup({ ...setup, total_marks: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Default Passing Percentage (%)</label>
                <input type="number" min="0" max="100" className="form-input" value={setup.passing_percentage} onChange={(e) => setSetup({ ...setup, passing_percentage: e.target.value })} />
              </div>
            </div>

            <div>
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: '12.5px', padding: '7px 12px' }}
                onClick={() => setShowAdvanced(!showAdvanced)}
              >
                <ChevronDown size={14} /> {showAdvanced ? 'Hide Advanced Settings' : 'Advanced Settings (Academic Year, Term, Code, Instructions)'}
              </button>
              {showAdvanced && (
                <div style={{ marginTop: '12px', padding: '14px', background: '#f8fafc', borderRadius: '10px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  <div>
                    <label className="form-label">Academic Year</label>
                    <select className="form-input" value={setup.academic_year} onChange={(e) => setSetup({ ...setup, academic_year: e.target.value })}>
                      {availableYears.map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Term</label>
                    <select className="form-input" value={setup.term} onChange={(e) => setSetup({ ...setup, term: e.target.value })}>
                      <option value="Term 1">Term 1</option>
                      <option value="Term 2">Term 2</option>
                      <option value="Annual">Annual</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Exam Code</label>
                    <input className="form-input" value={setup.exam_code} onChange={(e) => setSetup({ ...setup, exam_code: e.target.value })} />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Examination Instructions</label>
                    <textarea className="form-input" rows="2" value={setup.instructions} onChange={(e) => setSetup({ ...setup, instructions: e.target.value })} />
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
              <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
              <button type="button" className="btn-primary" onClick={handleContinueToDatesheet} disabled={loadingStep}>
                {loadingStep ? 'Loading Curriculum...' : 'Continue to Datesheet'} <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2: SMART DATESHEET ── */}
        {step === 2 && resolvedCurriculum && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" className={`nav-tab-item ${datesheetMode === 'auto' ? 'active' : ''}`} onClick={() => setDatesheetMode('auto')}>
                  <Wand2 size={14} /> Automatically Load Subjects
                </button>
                <button type="button" className={`nav-tab-item ${datesheetMode === 'upload' ? 'active' : ''}`} onClick={() => setDatesheetMode('upload')}>
                  <Upload size={14} /> Upload Existing Datesheet
                </button>
              </div>
              {datesheetMode === 'auto' && (
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button type="button" className="btn-secondary" style={{ padding: '6px 10px', fontSize: '12px' }} onClick={handleAutoSuggestDates}>
                    <Calendar size={13} /> Auto-Suggest Dates
                  </button>
                  <button type="button" className="btn-secondary" style={{ padding: '6px 10px', fontSize: '12px' }} onClick={() => applyBulkAll(() => ({ start_time: '09:00', end_time: '12:00' }))}>
                    Apply 09:00–12:00 to All
                  </button>
                  <button type="button" className="btn-secondary" style={{ padding: '6px 10px', fontSize: '12px' }} onClick={() => {
                    const mx = Number(setup.total_marks || 100);
                    const pm = Math.round((mx * Number(setup.passing_percentage || 33)) / 100);
                    applyBulkAll(() => ({ max_marks: mx, passing_marks: pm }));
                  }}>
                    Apply Default Marks
                  </button>
                </div>
              )}
            </div>

            {resolvedCurriculum.classes_without_subjects?.length > 0 && (
              <div style={{ padding: '10px 14px', borderRadius: '8px', background: '#fffbeb', color: '#92400e', fontSize: '13px', border: '1px solid #fde68a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={16} />
                <span>
                  No curriculum subjects configured for: <strong>Class {resolvedCurriculum.classes_without_subjects.join(', ')}</strong>. Configure them in Curriculum Subjects before publishing.
                </span>
              </div>
            )}

            {datesheetMode === 'auto' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {renderSubjectGroup('Common Subjects', 'Applies to all selected classes', resolvedCurriculum.common_subjects)}
                {renderSubjectGroup('Class-Specific Subjects', 'Applies only to matching classes', resolvedCurriculum.class_specific_subjects)}
                {renderSubjectGroup('Optional & Elective Subjects', 'Respects stream & student enrollments', resolvedCurriculum.optional_elective_subjects)}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <label className="file-dropzone">
                  <input type="file" accept=".pdf,.png,.jpg,.jpeg,.csv,.txt" style={{ display: 'none' }} onChange={(e) => setDsFile(e.target.files?.[0] || null)} />
                  <Upload size={24} color="var(--primary)" style={{ margin: '0 auto 6px' }} />
                  <div style={{ fontWeight: 700, fontSize: '13.5px' }}>{dsFile ? dsFile.name : 'Drop CSV/PDF/PNG/JPG Datesheet'}</div>
                </label>
                <button type="button" className="btn-secondary" onClick={handleParseUploadedDatesheet} disabled={dsParsing || !dsFile}>
                  {dsParsing ? 'Reading...' : 'Preview Datesheet'}
                </button>
                {dsWarnings.map((w, i) => (
                  <div key={i} style={{ padding: '10px', background: '#fffbeb', color: '#92400e', borderRadius: '8px', fontSize: '12.5px' }}>{w}</div>
                ))}
                {dsRows.length > 0 && (
                  <div style={{ fontSize: '13px', color: 'var(--accent-emerald)', fontWeight: 600 }}>
                    Extracted {dsRows.length} row(s). Continue to Review & Create.
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
              <button type="button" className="btn-secondary" onClick={() => setStep(1)}><ChevronLeft size={15} /> Back to Setup</button>
              <button type="button" className="btn-primary" onClick={() => { setError(''); setStep(3); }}>
                Review & Create <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 3: REVIEW & CREATE ── */}
        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ padding: '14px 16px', background: '#f8fafc', borderRadius: '10px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', fontSize: '13px' }}>
              <div><span style={{ color: 'var(--text-muted)' }}>Examination:</span> <strong>{setup.name}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>Academic Year:</span> <strong>{setup.academic_year} ({setup.term})</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>Date Range:</span> <strong>{setup.start_date} → {setup.end_date}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>Class-Sections:</span> <strong>{classWisePreview.length}</strong></div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
              {classWisePreview.map((cls) => (
                <div key={`${cls.grade}-${cls.section}`} className="kpi-card" style={{ padding: '14px' }}>
                  <div style={{ fontWeight: 800, fontSize: '14.5px', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Layers size={14} color="var(--primary)" /> Class {cls.grade}-{cls.section}
                  </div>
                  {cls.items.length === 0 ? (
                    <div style={{ fontSize: '12px', color: 'var(--accent-rose)' }}>No applicable subjects</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '12.5px' }}>
                      {cls.items.map((it) => (
                        <div key={it.subject_id} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '4px' }}>
                          <span>{it.subject_name} {it.hasOverride ? '★' : ''}</span>
                          <span style={{ color: 'var(--text-secondary)' }}>{it.exam_date} • {it.max_marks}m</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
              <button type="button" className="btn-secondary" onClick={() => setStep(2)}><ChevronLeft size={15} /> Back to Datesheet</button>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="button" className="btn-secondary" disabled={submitting} onClick={() => handleFinalCreate(false)}>
                  {submitting ? 'Saving...' : 'Save as Draft'}
                </button>
                <button type="button" className="btn-primary" disabled={submitting} onClick={() => handleFinalCreate(true)}>
                  <CheckCircle2 size={15} /> {submitting ? 'Creating...' : 'Create & Publish Datesheet'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
