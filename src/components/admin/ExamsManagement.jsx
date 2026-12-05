import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BookOpen, Calendar, CheckCircle2, Clock, FileText, Plus, Printer,
  RefreshCw, Search, ShieldCheck, Upload, AlertTriangle, ArrowLeft,
  Award, BarChart3, Unlock, Send, RotateCcw, Trash2, Edit2, X, Users, Layers, Copy, ChevronDown
} from 'lucide-react';
import { openPrintWindow } from '../../utils/printWindow';
import { api } from '../../api';
import ExamCreationWizard from './ExamCreationWizard';

const EXAM_PRESETS = [
  'Unit Test 1',
  'Unit Test 2',
  'Half Yearly Examination',
  'Unit Test 3',
  'Pre-Board Examination',
  'Annual Examination',
];

const STATUS_BADGES = {
  DRAFT: { pillClass: 'pill', style: { background: '#f1f5f9', color: '#475569' }, label: 'Draft' },
  SCHEDULE_PUBLISHED: { pillClass: 'pill pill-indigo', style: {}, label: 'Schedule Published' },
  MARKS_ENTRY_OPEN: { pillClass: 'pill pill-amber', style: {}, label: 'Marks Entry Open' },
  UNDER_REVIEW: { pillClass: 'pill pill-primary', style: {}, label: 'Awaiting Approval' },
  RESULTS_APPROVED: { pillClass: 'pill pill-emerald', style: {}, label: 'Results Approved' },
  RESULTS_PUBLISHED: { pillClass: 'pill', style: { background: '#10b981', color: '#ffffff' }, label: 'Results Published' },
  ARCHIVED: { pillClass: 'pill', style: { background: '#e2e8f0', color: '#334155' }, label: 'Archived' },
};

const PAPER_PILLS = {
  DRAFT: { background: '#f1f5f9', color: '#475569' },
  MARKS_ENTRY_OPEN: { background: 'var(--accent-amber-light)', color: 'var(--accent-amber)' },
  SUBMITTED: { background: 'var(--primary-light)', color: 'var(--primary)' },
  RETURNED: { background: 'var(--accent-rose-light)', color: 'var(--accent-rose)' },
  APPROVED: { background: 'var(--accent-emerald-light)', color: 'var(--accent-emerald)' },
  PUBLISHED: { background: '#10b981', color: '#ffffff' },
};

const DETAIL_TABS = [
  { id: 'schedule', label: 'Schedule' },
  { id: 'marks', label: 'Marks' },
  { id: 'results', label: 'Results' },
  { id: 'reports', label: 'Reports' },
];

const LIFECYCLE_STEPS = [
  'DRAFT',
  'SCHEDULE_PUBLISHED',
  'MARKS_ENTRY_OPEN',
  'UNDER_REVIEW',
  'RESULTS_APPROVED',
  'RESULTS_PUBLISHED',
];

export default function ExamsManagement({
  user,
  subjects = [],
  schoolProfile = null,
  curriculumLevels = [],
  students = [],
  onOpenReportCard,
}) {
  const schoolId = user?.school_id;
  const schoolAy = schoolProfile?.academic_year || '2025-26';

  // Dashboard list & filters
  const [exams, setExams] = useState([]);
  const [filterOpts, setFilterOpts] = useState({
    academic_years: [schoolAy],
    terms: ['Term 1', 'Term 2', 'Annual'],
    exam_types: ['Unit Test', 'Term Exam', 'Pre-Board', 'Annual Exam'],
    grades: [],
    sections: [],
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filters, setFilters] = useState({
    academic_year: '',
    term: '',
    curriculum_level: '',
    grade: '',
    section: '',
    exam_type: '',
    lifecycle_status: '',
    search: '',
  });
  const [toast, setToast] = useState(null);

  // Selected Exam Workspace
  const [selectedExamId, setSelectedExamId] = useState(null);
  const [examDetail, setExamDetail] = useState(null);
  const [papers, setPapers] = useState([]);
  const [detailTab, setDetailTab] = useState('schedule');
  const [showScheduleAdvanced, setShowScheduleAdvanced] = useState(false);
  const [showImportInSchedule, setShowImportInSchedule] = useState(false);

  // Duplicate Exam Modal
  const [duplicateTarget, setDuplicateTarget] = useState(null);
  const [dupForm, setDupForm] = useState({ name: '', exam_code: '', term: 'Term 1', academic_year: schoolAy, start_date: '', end_date: '' });
  const [duplicating, setDuplicating] = useState(false);
  const [dupError, setDupError] = useState('');

  // Create Exam Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createError, setCreateError] = useState('');
  const [creatingExam, setCreatingExam] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: 'Unit Test 1',
    exam_code: '',
    term: 'Term 1',
    academic_year: schoolAy,
    exam_type: 'Term Exam',
    applicable_levels: [],
    applicable_grades: [],
    applicable_sections: [],
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    total_marks: 100,
    passing_percentage: 33,
    instructions: '',
  });

  // Add / Edit Paper Modal
  const [showPaperModal, setShowPaperModal] = useState(false);
  const [editingPaperId, setEditingPaperId] = useState(null);
  const [editingGroupPaperIds, setEditingGroupPaperIds] = useState([]);
  const [paperError, setPaperError] = useState('');
  const [savingPaper, setSavingPaper] = useState(false);
  const [paperForm, setPaperForm] = useState({
    grade: '',
    section: '',
    subject_id: '',
    exam_date: new Date().toISOString().slice(0, 10),
    start_time: '09:00',
    end_time: '12:00',
    max_marks: 100,
    passing_marks: 33,
    theory_max_marks: '',
    practical_max_marks: '',
    room: '',
    instructions: '',
  });

  // Datesheet Parse & Preview
  const [dsFile, setDsFile] = useState(null);
  const [dsPreview, setDsPreview] = useState(null);
  const [dsParsing, setDsParsing] = useState(false);
  const [dsCommitting, setDsCommitting] = useState(false);
  const [dsError, setDsError] = useState('');

  // Marks Matrix, Results, Analytics & Risk
  const [matrixGrade, setMatrixGrade] = useState('');
  const [matrixSection, setMatrixSection] = useState('');
  const [matrixData, setMatrixData] = useState(null);
  const [matrixDrafts, setMatrixDrafts] = useState({});
  const [matrixDirty, setMatrixDirty] = useState(false);
  const [savingMatrix, setSavingMatrix] = useState(false);
  const [resultsData, setResultsData] = useState([]);
  const [analyticsData, setAnalyticsData] = useState({ averages: [], tiers: null, toppers: [], error: '' });
  const [riskCases, setRiskCases] = useState([]);

  // Styled Confirmation & Reason Modals (replaces window.prompt / window.confirm)
  const [reasonModal, setReasonModal] = useState(null); // { title, subtitle, confirmLabel, onConfirm }
  const [reasonText, setReasonText] = useState('');
  const [confirmModal, setConfirmModal] = useState(null); // { title, message, confirmLabel, onConfirm }

  const groupedPapers = useMemo(() => {
    const map = new Map();
    papers.forEach((p) => {
      const key = [
        p.subject_id,
        p.exam_date || '',
        p.start_time || '',
        p.end_time || '',
        p.room || '',
        p.instructions || '',
      ].join('::');
      if (!map.has(key)) {
        map.set(key, {
          key,
          subject_id: p.subject_id,
          subject_name: p.subject_name,
          subject_code: p.subject_code,
          exam_date: p.exam_date,
          start_time: p.start_time,
          end_time: p.end_time,
          room: p.room,
          max_marks: p.max_marks,
          passing_marks: p.passing_marks,
          applicable_classes: [],
          items: [],
        });
      }
      const grp = map.get(key);
      const cls = `${p.grade}-${p.section}`;
      if (!grp.applicable_classes.includes(cls)) grp.applicable_classes.push(cls);
      grp.items.push(p);
    });
    return Array.from(map.values());
  }, [papers]);

  const availableGrades = useMemo(() => {
    const fromStudents = students.map((s) => String(s.grade || '').trim()).filter(Boolean);
    const fromApi = filterOpts.grades || [];
    const merged = Array.from(new Set([...fromApi, ...fromStudents]));
    return merged.sort((a, b) => {
      const na = parseInt(a, 10);
      const nb = parseInt(b, 10);
      if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
      return a.localeCompare(b);
    });
  }, [students, filterOpts.grades]);

  const availableSections = useMemo(() => {
    const fromStudents = students.map((s) => String(s.section || '').trim()).filter(Boolean);
    const fromApi = filterOpts.sections || [];
    const merged = Array.from(new Set([...fromApi, ...fromStudents]));
    return merged.length > 0 ? merged.sort() : ['A'];
  }, [students, filterOpts.sections]);

  const notify = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4500);
  };

  const loadExams = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.listExamsV2(filters);
      setExams(res?.exams || []);
      if (res?.filter_options) {
        setFilterOpts((prev) => ({ ...prev, ...res.filter_options }));
      }
    } catch (e) {
      setLoadError(e.message || 'Failed to load examinations');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadExams();
  }, [loadExams]);

  const loadExamDetail = useCallback(async (examId) => {
    if (!examId) return;
    try {
      const res = await api.getExamDetailV2(examId);
      setExamDetail(res.exam);
      setPapers(res.papers || []);
      const grades = res.exam?.applicable_grades || [];
      const sections = res.exam?.applicable_sections || [];
      if (grades.length > 0) {
        setMatrixGrade((prev) => (prev && grades.includes(prev) ? prev : grades[0]));
      }
      if (sections.length > 0) {
        setMatrixSection((prev) => (prev && sections.includes(prev) ? prev : sections[0]));
      }
    } catch (e) {
      notify(e.message || 'Failed to load exam details', 'error');
    }
  }, []);

  const openWorkspace = (examId, initialTab = 'schedule') => {
    setSelectedExamId(examId);
    setDetailTab(initialTab === 'datesheet' ? 'schedule' : initialTab);
    setShowImportInSchedule(initialTab === 'datesheet');
    setShowScheduleAdvanced(initialTab === 'papers');
    setDsPreview(null);
    setDsError('');
    setMatrixData(null);
    setMatrixDirty(false);
    loadExamDetail(examId);
  };

  const loadMatrix = useCallback(async () => {
    if (!selectedExamId || !schoolId || !matrixGrade || !matrixSection) return;
    try {
      const res = await api.getMarksMatrix(schoolId, selectedExamId, matrixGrade, matrixSection);
      setMatrixData(res);
      const init = {};
      (res.roster || []).forEach((row) => {
        Object.entries(row.marks || {}).forEach(([subId, m]) => {
          init[`${row.student_id}_${subId}`] = {
            entry_status: m.entry_status || 'PENDING',
            marks_obtained: m.marks_obtained !== null && m.marks_obtained !== undefined ? String(m.marks_obtained) : '',
            paper_id: m.paper_id,
            max_marks: m.max_marks,
          };
        });
      });
      setMatrixDrafts(init);
      setMatrixDirty(false);
    } catch (e) {
      notify(e.message || 'Failed to load marks matrix', 'error');
    }
  }, [selectedExamId, schoolId, matrixGrade, matrixSection]);

  const loadResults = useCallback(async () => {
    if (!selectedExamId) return;
    try {
      const res = await api.getExamResultsV2(selectedExamId, matrixGrade, matrixSection);
      setResultsData(res.results || []);
    } catch (e) {
      notify(e.message || 'Failed to load results', 'error');
    }
  }, [selectedExamId, matrixGrade, matrixSection]);

  const loadAnalytics = useCallback(async () => {
    if (!selectedExamId || !schoolId) return;
    try {
      const [avg, tiers, top] = await Promise.all([
        api.getSubjectAverages(schoolId, selectedExamId, matrixGrade, matrixSection),
        api.getPerformanceTiers(schoolId, selectedExamId, matrixGrade, matrixSection),
        api.getToppers(schoolId, selectedExamId, matrixGrade, 5, matrixSection),
      ]);
      setAnalyticsData({
        averages: avg?.averages || [],
        tiers,
        toppers: top?.toppers || [],
        error: '',
      });
    } catch (e) {
      setAnalyticsData({
        averages: [],
        tiers: null,
        toppers: [],
        error: e.message || 'Unable to load examination analytics.',
      });
    }
  }, [selectedExamId, schoolId, matrixGrade, matrixSection]);

  const loadRisk = useCallback(async () => {
    try {
      const res = await api.getRiskCases(schoolId);
      setRiskCases(Array.isArray(res) ? res : (res?.cases || []));
    } catch {
      setRiskCases([]);
    }
  }, [schoolId]);

  useEffect(() => {
    if (!selectedExamId) return;
    if (detailTab === 'marks') loadMatrix();
    if (detailTab === 'results') loadResults();
    if (detailTab === 'reports') { loadAnalytics(); loadRisk(); }
  }, [selectedExamId, detailTab, loadMatrix, loadResults, loadAnalytics, loadRisk]);

  const openDuplicateModal = (ex) => {
    setDupError('');
    const today = new Date();
    const nextWeek = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
    setDupForm({
      name: `${ex.name} (Copy)`,
      exam_code: '',
      term: ex.term || 'Term 1',
      academic_year: ex.academic_year || schoolAy,
      start_date: today.toISOString().slice(0, 10),
      end_date: nextWeek.toISOString().slice(0, 10),
    });
    setDuplicateTarget(ex);
  };

  const handleDuplicateSubmit = async (e) => {
    e.preventDefault();
    if (!duplicateTarget) return;
    setDupError('');
    if (!dupForm.name.trim()) return setDupError('New examination name is required.');
    if (dupForm.end_date < dupForm.start_date) return setDupError('End date cannot be earlier than start date.');
    setDuplicating(true);
    try {
      const res = await api.duplicateExamV2(duplicateTarget.id, dupForm);
      setDuplicateTarget(null);
      notify(`Duplicated as "${res.exam.name}" (${res.papers_count} exam subjects revalidated).`);
      await loadExams();
      openWorkspace(res.exam.id, 'schedule');
    } catch (err) {
      setDupError(err.message || 'Failed to duplicate examination');
    } finally {
      setDuplicating(false);
    }
  };

  // Create Exam Modal Helpers
  const openCreateModal = () => {
    setCreateError('');
    setCreateForm({
      name: 'Unit Test 1',
      exam_code: '',
      term: 'Term 1',
      academic_year: schoolAy,
      exam_type: 'Term Exam',
      applicable_levels: [],
      applicable_grades: availableGrades.length > 0 ? [availableGrades[0]] : ['10'],
      applicable_sections: availableSections.length > 0 ? [availableSections[0]] : ['A'],
      start_date: new Date().toISOString().slice(0, 10),
      end_date: new Date().toISOString().slice(0, 10),
      total_marks: 100,
      passing_percentage: 33,
      instructions: '',
    });
    setShowCreateModal(true);
  };

  const toggleCreateArrayItem = (field, val) => {
    setCreateForm((prev) => {
      const list = prev[field] || [];
      return {
        ...prev,
        [field]: list.includes(val) ? list.filter((x) => x !== val) : [...list, val],
      };
    });
  };

  const handleLevelChangeInCreate = (levelId) => {
    if (!levelId) {
      setCreateForm((prev) => ({ ...prev, applicable_levels: [] }));
      return;
    }
    const lvl = curriculumLevels.find((l) => String(l.id) === String(levelId));
    const lvlGrades = (lvl?.applicable_grades || []).map((g) => String(g).trim()).filter(Boolean);
    setCreateForm((prev) => ({
      ...prev,
      applicable_levels: [lvl?.name || levelId],
      applicable_grades: lvlGrades.length > 0 ? lvlGrades : prev.applicable_grades,
    }));
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    setCreateError('');
    if (!createForm.name.trim()) return setCreateError('Examination name is required.');
    if (createForm.applicable_grades.length === 0) return setCreateError('Select at least one applicable class.');
    if (createForm.applicable_sections.length === 0) return setCreateError('Select at least one section.');
    if (createForm.end_date < createForm.start_date) return setCreateError('End date cannot be earlier than start date.');

    setCreatingExam(true);
    try {
      const res = await api.createExamV2({
        ...createForm,
        total_marks: Number(createForm.total_marks || 100),
        passing_percentage: Number(createForm.passing_percentage || 33),
      });
      setShowCreateModal(false);
      notify(`Examination "${res.exam.name}" saved as Draft.`);
      await loadExams();
      openWorkspace(res.exam.id, 'papers');
    } catch (err) {
      setCreateError(err.message || 'Failed to create examination');
    } finally {
      setCreatingExam(false);
    }
  };

  // Add / Edit Subject Paper Modal
  const openAddPaperModal = () => {
    setEditingPaperId(null);
    setPaperError('');
    const grades = examDetail?.applicable_grades || availableGrades;
    const sections = examDetail?.applicable_sections || availableSections;
    const defMax = Number(examDetail?.total_marks || 100);
    const defPass = Math.round((defMax * Number(examDetail?.passing_percentage || 33)) / 100);
    setPaperForm({
      grade: grades[0] || '10',
      section: sections[0] || 'A',
      subject_id: '',
      exam_date: examDetail?.start_date || new Date().toISOString().slice(0, 10),
      start_time: '09:00',
      end_time: '12:00',
      max_marks: defMax,
      passing_marks: defPass,
      theory_max_marks: '',
      practical_max_marks: '',
      room: '',
      instructions: '',
    });
    setShowPaperModal(true);
  };

  const openEditPaperModal = (p, groupIds = []) => {
    setEditingPaperId(p.id);
    setEditingGroupPaperIds(groupIds.length > 0 ? groupIds : [p.id]);
    setPaperError('');
    setPaperForm({
      grade: p.grade,
      section: p.section,
      subject_id: p.subject_id,
      exam_date: p.exam_date || examDetail?.start_date || '',
      start_time: p.start_time || '09:00',
      end_time: p.end_time || '12:00',
      max_marks: p.max_marks,
      passing_marks: p.passing_marks,
      theory_max_marks: p.theory_max_marks ?? '',
      practical_max_marks: p.practical_max_marks ?? '',
      room: p.room || '',
      instructions: p.instructions || '',
    });
    setShowPaperModal(true);
  };

  const handleSavePaper = async (e) => {
    e.preventDefault();
    setPaperError('');
    if (!paperForm.subject_id) return setPaperError('Please select a curriculum subject.');
    if (paperForm.start_time >= paperForm.end_time) return setPaperError('Start time must be earlier than end time.');
    if (Number(paperForm.passing_marks) > Number(paperForm.max_marks)) {
      return setPaperError('Passing marks cannot exceed maximum marks.');
    }

    setSavingPaper(true);
    const payload = {
      ...paperForm,
      max_marks: Number(paperForm.max_marks),
      passing_marks: Number(paperForm.passing_marks),
      theory_max_marks: paperForm.theory_max_marks !== '' ? Number(paperForm.theory_max_marks) : null,
      practical_max_marks: paperForm.practical_max_marks !== '' ? Number(paperForm.practical_max_marks) : null,
    };
    try {
      if (editingPaperId) {
        if (editingGroupPaperIds.length > 1) {
          const groupPayload = {
            exam_date: payload.exam_date,
            start_time: payload.start_time,
            end_time: payload.end_time,
            max_marks: payload.max_marks,
            passing_marks: payload.passing_marks,
            theory_max_marks: payload.theory_max_marks,
            practical_max_marks: payload.practical_max_marks,
            room: payload.room,
            instructions: payload.instructions,
          };
          await Promise.all(editingGroupPaperIds.map((pid) => api.updateExamPaper(selectedExamId, pid, groupPayload)));
          notify(`Updated schedule for ${editingGroupPaperIds.length} class-sections.`);
        } else {
          await api.updateExamPaper(selectedExamId, editingPaperId, payload);
          notify('Subject paper updated.');
        }
      } else {
        await api.addExamPaper(selectedExamId, payload);
        notify('Subject paper scheduled.');
      }
      setEditingGroupPaperIds([]);
      setShowPaperModal(false);
      await loadExamDetail(selectedExamId);
      loadExams();
    } catch (err) {
      setPaperError(err.message || 'Failed to save subject paper');
    } finally {
      setSavingPaper(false);
    }
  };

  const handleDeletePaper = (paper) => {
    setConfirmModal({
      title: 'Delete Subject Paper',
      message: `Remove "${paper.subject_name}" (${paper.grade}-${paper.section}) from this examination schedule?`,
      confirmLabel: 'Delete Paper',
      onConfirm: async () => {
        try {
          await api.deleteExamPaper(selectedExamId, paper.id);
          notify('Subject paper removed.');
          loadExamDetail(selectedExamId);
          loadExams();
        } catch (err) {
          notify(err.message || 'Could not remove paper', 'error');
        }
      },
    });
  };

  // Datesheet Parse & Commit (never silently defaults missing max_marks / passing_marks!)
  const handleParseDatesheet = async () => {
    if (!dsFile) return setDsError('Please select or drop a PDF, PNG, JPG, or CSV datesheet file.');
    setDsParsing(true);
    setDsError('');
    try {
      const res = await api.parseExamDatesheet(selectedExamId, dsFile);
      const rowsWithFlags = (res.rows || []).map((r) => ({
        ...r,
        max_marks: '',
        passing_marks: '',
        include: Boolean(r.matched_subject_id),
      }));
      setDsPreview({ ...res, rows: rowsWithFlags });
      notify(`Extracted ${res.detected_count} row(s) from ${res.filename}. Review & confirm marks configuration.`);
    } catch (err) {
      setDsError(err.message || 'Datesheet parsing failed');
    } finally {
      setDsParsing(false);
    }
  };

  const handleCommitDatesheet = async () => {
    if (!dsPreview?.rows?.length) return;
    setDsError('');
    const included = dsPreview.rows.filter((r) => r.include);
    if (!included.length) {
      return setDsError('Select at least one row to commit, or exclude rows you do not wish to import.');
    }
    const missingSubj = included.find((r) => !r.matched_subject_id);
    if (missingSubj) {
      return setDsError(`Row "${missingSubj.detected_subject}" has no matched curriculum subject. Map it or uncheck Include.`);
    }
    const missingMarks = included.find(
      (r) => r.max_marks === '' || r.passing_marks === '' || Number(r.max_marks) <= 0 || Number(r.passing_marks) < 0
    );
    if (missingMarks) {
      return setDsError(
        `Please enter explicit Maximum Marks and Passing Marks for "${missingMarks.detected_subject}" (${missingMarks.grade}-${missingMarks.section}).`
      );
    }

    setDsCommitting(true);
    try {
      const res = await api.commitExamDatesheet(selectedExamId, {
        source_file_path: dsPreview.source_file_path,
        rows: included.map((r) => ({
          grade: r.grade,
          section: r.section,
          subject_id: r.matched_subject_id,
          exam_date: r.exam_date,
          start_time: r.start_time,
          end_time: r.end_time,
          max_marks: Number(r.max_marks),
          passing_marks: Number(r.passing_marks),
        })),
      });
      notify(`Committed ${res.created_count} subject paper(s) to schedule.`);
      setDsPreview(null);
      setDsFile(null);
      await loadExamDetail(selectedExamId);
      loadExams();
      setDetailTab('papers');
    } catch (err) {
      setDsError(err.message || 'Failed to commit datesheet papers');
    } finally {
      setDsCommitting(false);
    }
  };

  const handlePrintDatesheet = async () => {
    try {
      const html = await api.fetchPrintableDatesheetHtml(selectedExamId);
      openPrintWindow(html);
    } catch (err) {
      notify(err.message || 'Failed to generate printable datesheet', 'error');
    }
  };

  const handleLifecycleAction = async (actionFn, successMsg) => {
    try {
      await actionFn();
      notify(successMsg);
      await loadExamDetail(selectedExamId);
      if (detailTab === 'marks') await loadMatrix();
      if (detailTab === 'results') await loadResults();
      loadExams();
    } catch (err) {
      notify(err.message || 'Action failed', 'error');
    }
  };

  const handleSaveMatrixMarks = async () => {
    if (!matrixData) return;
    const payloadMarks = [];
    for (const st of matrixData.roster || []) {
      for (const sub of matrixData.subjects || []) {
        const key = `${st.student_id}_${sub.id}`;
        const draft = matrixDrafts[key];
        if (!draft) continue;
        const status = draft.entry_status || 'PENDING';
        if (status === 'ENTERED') {
          if (draft.marks_obtained === '' || draft.marks_obtained === null || draft.marks_obtained === undefined) {
            return notify(`Enter numeric marks for ${st.name} in ${sub.name} or switch status to Pending.`, 'error');
          }
          const numVal = Number(draft.marks_obtained);
          if (numVal < 0 || numVal > Number(sub.max_marks || 100)) {
            return notify(`Marks for ${st.name} in ${sub.name} must be between 0 and ${sub.max_marks}.`, 'error');
          }
          payloadMarks.push({
            student_id: st.student_id,
            subject_id: sub.id,
            paper_id: sub.paper_id || draft.paper_id,
            marks_obtained: numVal,
            max_marks: Number(sub.max_marks || 100),
            entry_status: 'ENTERED',
          });
        } else {
          payloadMarks.push({
            student_id: st.student_id,
            subject_id: sub.id,
            paper_id: sub.paper_id || draft.paper_id,
            marks_obtained: null,
            max_marks: Number(sub.max_marks || 100),
            entry_status: status,
          });
        }
      }
    }
    if (!payloadMarks.length) return notify('No marks records to save.', 'error');
    setSavingMatrix(true);
    try {
      const res = await api.saveBatchMarks({ exam_id: selectedExamId, marks: payloadMarks });
      notify(`Saved ${res.saved_count} mark record(s).`);
      await loadMatrix();
      await loadExamDetail(selectedExamId);
      loadExams();
    } catch (err) {
      notify(err.message || 'Failed to save marks', 'error');
    } finally {
      setSavingMatrix(false);
    }
  };

  const renderStatusPill = (status) => {
    const cfg = STATUS_BADGES[status] || STATUS_BADGES.DRAFT;
    return <span className={cfg.pillClass} style={cfg.style}>{cfg.label}</span>;
  };

  const totalExams = exams.length;
  const publishedCount = exams.filter((e) => e.is_published).length;
  const reviewPendingCount = exams.filter((e) => (e.stats?.submitted_papers || 0) > 0).length;
  const totalPendingMarks = exams.reduce((acc, e) => acc + (e.stats?.pending_count || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {toast && (
        <div
          className="tech-card"
          style={{
            padding: '12px 18px',
            borderLeft: `4px solid ${toast.type === 'error' ? 'var(--accent-rose)' : 'var(--accent-emerald)'}`,
            background: toast.type === 'error' ? '#fef2f2' : '#f0fdf4',
            color: toast.type === 'error' ? '#991b1b' : '#166534',
            fontWeight: 600,
            fontSize: '13px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{toast.msg}</span>
          <button onClick={() => setToast(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}>
            <X size={15} />
          </button>
        </div>
      )}

      {/* ── VIEW 1: EXAMS & RESULTS DASHBOARD ── */}
      {!selectedExamId && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)' }}>
                Examinations & Results
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
                Configure academic term examinations, subject-wise schedules, datesheet imports, marks verification, and result publication.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                className="btn-secondary"
                onClick={() => {
                  if (exams.length > 0) {
                    openWorkspace(exams[0].id, 'datesheet');
                  } else {
                    openCreateModal();
                  }
                }}
              >
                <Upload size={15} /> Import Datesheet
              </button>
              <button className="btn-primary" onClick={openCreateModal}>
                <Plus size={15} /> Create Examination
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
            {[
              { label: 'Total Examinations', value: totalExams, icon: <BookOpen size={18} color="var(--primary)" />, pill: 'pill-primary' },
              { label: 'Published Results', value: publishedCount, icon: <CheckCircle2 size={18} color="var(--accent-emerald)" />, pill: 'pill-emerald' },
              { label: 'Awaiting Approval', value: reviewPendingCount, icon: <ShieldCheck size={18} color="#4f46e5" />, pill: 'pill-indigo' },
              { label: 'Pending Student Marks', value: totalPendingMarks, icon: <Clock size={18} color="var(--accent-amber)" />, pill: 'pill-amber' },
            ].map((k) => (
              <div key={k.label} className="kpi-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>{k.label}</div>
                  <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '4px' }}>{k.value}</div>
                </div>
                <div className={k.pill} style={{ padding: '10px', borderRadius: '12px' }}>{k.icon}</div>
              </div>
            ))}
          </div>

          {/* Filter Bar */}
          <div className="tech-card" style={{ padding: '16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px', alignItems: 'end' }}>
              <div>
                <label className="form-label">Search</label>
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', left: '11px', top: '12px', color: 'var(--text-muted)' }} />
                  <input
                    className="form-input"
                    placeholder="Exam name or code..."
                    value={filters.search}
                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                    style={{ paddingLeft: '32px' }}
                  />
                </div>
              </div>
              <div>
                <label className="form-label">Academic Year</label>
                <select className="form-input" value={filters.academic_year} onChange={(e) => setFilters({ ...filters, academic_year: e.target.value })}>
                  <option value="">All Academic Years</option>
                  {(filterOpts.academic_years || []).map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Term</label>
                <select className="form-input" value={filters.term} onChange={(e) => setFilters({ ...filters, term: e.target.value })}>
                  <option value="">All Terms</option>
                  {(filterOpts.terms || []).map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Curriculum Level</label>
                <select className="form-input" value={filters.curriculum_level} onChange={(e) => setFilters({ ...filters, curriculum_level: e.target.value })}>
                  <option value="">All Levels</option>
                  {curriculumLevels.map((lvl) => <option key={lvl.id} value={lvl.name}>{lvl.name}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Class</label>
                <select className="form-input" value={filters.grade} onChange={(e) => setFilters({ ...filters, grade: e.target.value })}>
                  <option value="">All Classes</option>
                  {availableGrades.map((g) => <option key={g} value={g}>Class {g}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Section</label>
                <select className="form-input" value={filters.section} onChange={(e) => setFilters({ ...filters, section: e.target.value })}>
                  <option value="">All Sections</option>
                  {availableSections.map((s) => <option key={s} value={s}>Section {s}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Exam Type</label>
                <select className="form-input" value={filters.exam_type} onChange={(e) => setFilters({ ...filters, exam_type: e.target.value })}>
                  <option value="">All Types</option>
                  {(filterOpts.exam_types || []).map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Status</label>
                <select className="form-input" value={filters.lifecycle_status} onChange={(e) => setFilters({ ...filters, lifecycle_status: e.target.value })}>
                  <option value="">All Statuses</option>
                  {Object.entries(STATUS_BADGES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  className="btn-secondary"
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={() => setFilters({
                    academic_year: '', term: '', curriculum_level: '', grade: '',
                    section: '', exam_type: '', lifecycle_status: '', search: '',
                  })}
                >
                  Clear Filters
                </button>
                <button className="btn-secondary" onClick={loadExams} title="Refresh">
                  <RefreshCw size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Examination Cards Grid */}
          {loading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
              {[1, 2, 3].map((i) => (
                <div key={i} className="tech-card" style={{ height: '210px', background: '#f8fafc', opacity: 0.7 }} />
              ))}
            </div>
          ) : loadError ? (
            <div className="tech-card" style={{ textAlign: 'center', padding: '40px' }}>
              <AlertTriangle size={32} color="var(--accent-rose)" style={{ margin: '0 auto 10px' }} />
              <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Unable to load examinations</div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '6px 0 14px' }}>{loadError}</p>
              <button className="btn-primary" onClick={loadExams}><RefreshCw size={14} /> Retry</button>
            </div>
          ) : exams.length === 0 ? (
            <div className="tech-card" style={{ textAlign: 'center', padding: '48px' }}>
              <BookOpen size={36} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
              <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>No Examinations Found</div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '6px 0 18px' }}>
                Create a new examination or adjust your active filters.
              </p>
              <button className="btn-primary" onClick={openCreateModal}><Plus size={14} /> Create Examination</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
              {exams.map((ex) => {
                const st = ex.stats || {};
                return (
                  <div
                    key={ex.id}
                    className="tech-card"
                    style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px', cursor: 'pointer' }}
                    onClick={() => openWorkspace(ex.id)}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>{ex.name}</h3>
                            {ex.exam_code && <span className="pill pill-indigo">{ex.exam_code}</span>}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                            {ex.academic_year} • {ex.term} • {ex.exam_type}
                          </div>
                        </div>
                        {renderStatusPill(ex.lifecycle_status)}
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                        <span className="pill" style={{ background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                          <Layers size={12} /> Classes: {(ex.applicable_grades || [ex.grade]).join(', ')} ({(ex.applicable_sections || ['A']).join(', ')})
                        </span>
                        <span className="pill" style={{ background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                          <Calendar size={12} /> {ex.start_date}{ex.end_date && ex.end_date !== ex.start_date ? ` → ${ex.end_date}` : ''}
                        </span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginTop: '14px', padding: '10px', background: '#f8fafc', borderRadius: '10px', fontSize: '12px' }}>
                        <div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>Papers</div>
                          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{st.paper_count ?? 0}</div>
                        </div>
                        <div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>Expected Marks</div>
                          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{st.total_expected_marks ?? 0}</div>
                        </div>
                        <div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>Pending</div>
                          <div style={{ fontWeight: 700, color: (st.pending_count || 0) > 0 ? 'var(--accent-amber)' : 'var(--accent-emerald)' }}>
                            {st.pending_count ?? 0}
                          </div>
                        </div>
                      </div>

                      <div style={{ marginTop: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                          <span>Marks Entry Progress</span>
                          <span>{st.completion_pct || 0}%</span>
                        </div>
                        <div style={{ height: '7px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                          <div style={{
                            height: '100%',
                            width: `${st.completion_pct || 0}%`,
                            background: st.all_marks_complete ? 'var(--accent-emerald)' : 'var(--primary)',
                            transition: 'width 0.3s ease',
                          }} />
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-subtle)', paddingTop: '12px', gap: '8px' }}>
                      <span className={ex.is_published ? 'pill pill-emerald' : 'pill pill-amber'}>
                        {ex.is_published ? 'Published to Parents' : (ex.schedule_published ? 'Schedule Live' : 'Internal Draft')}
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          className="btn-secondary"
                          style={{ padding: '7px 10px', fontSize: '12px' }}
                          onClick={(e) => { e.stopPropagation(); openDuplicateModal(ex); }}
                          title="Duplicate Examination"
                        >
                          <Copy size={13} /> Duplicate
                        </button>
                        <button
                          className="btn-primary"
                          style={{ padding: '7px 14px', fontSize: '12.5px' }}
                          onClick={(e) => { e.stopPropagation(); openWorkspace(ex.id); }}
                        >
                          Manage Exam
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ── VIEW 2: DEDICATED EXAMINATION WORKSPACE (9 TABS) ── */}
      {selectedExamId && examDetail && (
        <>
          <div className="tech-card" style={{ padding: '18px 22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <button className="btn-secondary" style={{ padding: '7px 12px' }} onClick={() => { setSelectedExamId(null); setExamDetail(null); }}>
                  <ArrowLeft size={14} /> All Exams
                </button>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--text-primary)' }}>{examDetail.name}</h2>
                    {examDetail.exam_code && <span className="pill pill-indigo">{examDetail.exam_code}</span>}
                    {renderStatusPill(examDetail.lifecycle_status)}
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                    {examDetail.academic_year} • {examDetail.term} • Classes {(examDetail.applicable_grades || []).join(', ')} ({(examDetail.applicable_sections || []).join(', ')}) • {examDetail.start_date} to {examDetail.end_date}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button className="btn-secondary" style={{ padding: '8px 13px', fontSize: '12.5px' }} onClick={() => openDuplicateModal(examDetail)}>
                  <Copy size={14} /> Duplicate Exam
                </button>
                <button className="btn-secondary" style={{ padding: '8px 13px', fontSize: '12.5px' }} onClick={handlePrintDatesheet}>
                  <Printer size={14} /> Print Datesheet
                </button>
                {!examDetail.schedule_published && (
                  <button
                    className="btn-secondary"
                    style={{ padding: '8px 13px', fontSize: '12.5px' }}
                    onClick={() => handleLifecycleAction(() => api.publishExamSchedule(selectedExamId), 'Datesheet published to Parents & Teachers.')}
                  >
                    <Send size={14} /> Publish Schedule
                  </button>
                )}
                {examDetail.lifecycle_status !== 'MARKS_ENTRY_OPEN' && !examDetail.is_published && (
                  <button
                    className="btn-secondary"
                    style={{ padding: '8px 13px', fontSize: '12.5px' }}
                    onClick={() => handleLifecycleAction(() => api.openExamMarksEntry(selectedExamId), 'Marks entry opened for assigned teachers.')}
                  >
                    <Unlock size={14} /> Open Marks Entry
                  </button>
                )}
                {!examDetail.is_published ? (
                  <button
                    className="btn-primary"
                    style={{ padding: '8px 14px', fontSize: '12.5px' }}
                    onClick={() => setConfirmModal({
                      title: 'Publish Examination Results',
                      message: `Publish "${examDetail.name}" results to Parent Portal and generate report cards?`,
                      confirmLabel: 'Publish Results',
                      onConfirm: () => handleLifecycleAction(() => api.publishExamResults(selectedExamId, false, true), 'Results published successfully!'),
                    })}
                  >
                    <CheckCircle2 size={14} /> Publish Results
                  </button>
                ) : (
                  <button
                    className="btn-secondary"
                    style={{ padding: '8px 13px', fontSize: '12.5px' }}
                    onClick={() => {
                      setReasonText('');
                      setReasonModal({
                        title: 'Edit Published Results',
                        subtitle: 'Provide an audit reason to reopen published results for revision. Parents will temporarily see Results Pending.',
                        confirmLabel: 'Reopen for Editing',
                        onConfirm: (reason) => handleLifecycleAction(() => api.reopenExamResults(selectedExamId, reason), 'Results reopened for revision.'),
                      });
                    }}
                  >
                    <RotateCcw size={14} /> Edit Published Results
                  </button>
                )}
              </div>
            </div>

            {/* Lifecycle Stepper */}
            <div style={{ display: 'flex', gap: '6px', marginTop: '14px', overflowX: 'auto', paddingBottom: '4px' }}>
              {LIFECYCLE_STEPS.map((step, idx) => {
                const curIdx = LIFECYCLE_STEPS.indexOf(examDetail.lifecycle_status || 'DRAFT');
                const active = idx <= curIdx;
                return (
                  <div
                    key={step}
                    style={{
                      flex: '1 0 110px',
                      padding: '6px 10px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: 700,
                      textAlign: 'center',
                      background: active ? 'var(--primary-light)' : '#f8fafc',
                      color: active ? 'var(--primary)' : 'var(--text-muted)',
                      border: `1px solid ${active ? 'var(--primary-border)' : 'var(--border-subtle)'}`,
                    }}
                  >
                    {STATUS_BADGES[step]?.label || step}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 9-Tab Navigation */}
          <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
            {DETAIL_TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setDetailTab(t.id)}
                className={`nav-tab-item ${detailTab === t.id ? 'active' : ''}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB 1: SCHEDULE (Overview, Class-Wise Datesheet, Import, Advanced Exam Subjects) */}
          {detailTab === 'schedule' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                <div className="kpi-card">
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>Exam Subjects</div>
                  <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '4px' }}>{examDetail.stats?.paper_count || 0}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Approved: {examDetail.stats?.approved_papers || 0} • Awaiting Approval: {examDetail.stats?.submitted_papers || 0}
                  </div>
                </div>
                <div className="kpi-card">
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>Marks Completed</div>
                  <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '4px' }}>{examDetail.stats?.completion_pct || 0}%</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Entered: {examDetail.stats?.entered_count || 0} • Pending: {examDetail.stats?.pending_count || 0}
                  </div>
                </div>
                <div className="kpi-card">
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>Result Readiness</div>
                  <div style={{ fontSize: '16px', fontWeight: 800, marginTop: '8px', color: examDetail.is_published ? 'var(--accent-emerald)' : 'var(--accent-amber)' }}>
                    {examDetail.is_published ? 'Published to Parents' : (examDetail.stats?.all_marks_complete ? 'Ready for Approval/Publish' : 'Marks In Progress')}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Datesheet Published: {examDetail.schedule_published ? 'Yes' : 'No'}
                  </div>
                </div>
              </div>

              <div className="tech-card" style={{ padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px' }}>Class-Wise Datesheet & Exam Subjects</h3>
                  <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                    Classes: {(examDetail.applicable_grades || []).join(', ')} • Sections: {(examDetail.applicable_sections || []).join(', ')}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button className="btn-secondary" style={{ fontSize: '12.5px' }} onClick={() => setShowImportInSchedule(!showImportInSchedule)}>
                    <Upload size={14} /> {showImportInSchedule ? 'Hide Datesheet Import' : 'Import Datesheet'}
                  </button>
                  <button className="btn-secondary" style={{ fontSize: '12.5px' }} onClick={() => setShowScheduleAdvanced(!showScheduleAdvanced)}>
                    <ChevronDown size={14} /> {showScheduleAdvanced ? 'Hide Advanced Settings' : 'Advanced: Manage Exam Subjects'}
                  </button>
                  <button className="btn-primary" style={{ fontSize: '12.5px' }} onClick={openAddPaperModal}>
                    <Plus size={14} /> Add Exam Subject
                  </button>
                </div>
              </div>

              {showScheduleAdvanced && (
                <div className="tech-card" style={{ padding: '16px', background: '#f8fafc', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  <strong>Advanced Subject Schedule Management:</strong> Use Edit or Delete on any row below to adjust individual class/section dates, timings, or marking limits.
                </div>
              )}

              <div className="tech-card" style={{ padding: '0', overflowX: 'auto' }}>
                {!showScheduleAdvanced ? (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th>Applicable Classes & Sections</th>
                        <th>Date & Time</th>
                        <th>Max / Pass</th>
                        <th>Papers</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupedPapers.map((grp) => {
                        const firstItem = grp.items[0];
                        const allIds = grp.items.map((it) => it.id);
                        const hasPublished = grp.items.some((it) => it.paper_status === 'PUBLISHED');
                        return (
                        <tr key={grp.key}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{grp.subject_name}</div>
                            {grp.subject_code && <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{grp.subject_code}</div>}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                              {grp.applicable_classes.map((cls) => (
                                <span key={cls} className="pill pill-indigo" style={{ fontSize: '11px', padding: '2px 8px' }}>{cls}</span>
                              ))}
                            </div>
                          </td>
                          <td>
                            <div>{grp.exam_date}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{grp.start_time} – {grp.end_time}</div>
                          </td>
                          <td>{grp.max_marks} / {grp.passing_marks}</td>
                          <td><span className="pill pill-primary">{grp.items.length}</span></td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              {!hasPublished && firstItem && (
                                <button
                                  className="btn-secondary"
                                  style={{ padding: '6px 10px' }}
                                  onClick={() => openEditPaperModal(firstItem, allIds)}
                                  title="Edit Date, Timing & Marks"
                                >
                                  <Edit2 size={13} />
                                </button>
                              )}
                              {!hasPublished && firstItem && (
                                <button
                                  className="btn-secondary"
                                  style={{ padding: '6px 10px', color: 'var(--accent-rose)' }}
                                  onClick={() => {
                                    if (allIds.length === 1) {
                                      handleDeletePaper(firstItem);
                                    } else {
                                      setConfirmModal({
                                        title: 'Delete Grouped Subject Papers',
                                        message: `Remove "${grp.subject_name}" across ${allIds.length} class-section(s) from this datesheet?`,
                                        confirmLabel: 'Delete All',
                                        onConfirm: async () => {
                                          try {
                                            await Promise.all(allIds.map((pid) => api.deleteExamPaper(selectedExamId, pid)));
                                            notify(`Removed ${allIds.length} paper(s).`);
                                            await loadExamDetail(selectedExamId);
                                            loadExams();
                                          } catch (err) {
                                            notify(err.message || 'Failed to delete papers', 'error');
                                          }
                                        },
                                      });
                                    }
                                  }}
                                  title="Delete Subject from Schedule"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                        );
                      })}
                      {groupedPapers.length === 0 && (
                        <tr>
                          <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                            No exam subjects scheduled yet. Click <strong>Add Exam Subject</strong> or <strong>Import Datesheet</strong>.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Class</th>
                      <th>Subject</th>
                      <th>Date & Time</th>
                      <th>Marks (Pass / Max)</th>
                      <th>Assigned Teacher</th>
                      <th>Marks Completed</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {papers.map((p) => {
                      const ps = PAPER_PILLS[p.paper_status] || PAPER_PILLS.DRAFT;
                      const ms = p.marks_stats || {};
                      const teachersText = (p.assigned_teachers || []).map((t) => t.name).join(', ') || 'Unassigned';
                      return (
                        <tr key={p.id}>
                          <td style={{ fontWeight: 700 }}>{p.grade}-{p.section}</td>
                          <td>
                            <div style={{ fontWeight: 700 }}>{p.subject_name}</div>
                            {p.subject_code && <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{p.subject_code}</div>}
                          </td>
                          <td>
                            <div>{p.exam_date}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{p.start_time} – {p.end_time}</div>
                          </td>
                          <td>{p.passing_marks} / {p.max_marks}</td>
                          <td style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{teachersText}</td>
                          <td style={{ fontSize: '12.5px' }}>
                            {ms.total_students !== undefined ? `${ms.entered_count || 0}/${ms.total_students} (${ms.pending_count || 0} pending)` : '-'}
                          </td>
                          <td>
                            <span className="pill" style={ps}>{p.paper_status}</span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              {p.paper_status !== 'PUBLISHED' && (
                                <button className="btn-secondary" style={{ padding: '6px 10px' }} onClick={() => openEditPaperModal(p)} title="Edit Exam Subject">
                                  <Edit2 size={13} />
                                </button>
                              )}
                              {!['APPROVED', 'PUBLISHED'].includes(p.paper_status) && (
                                <button className="btn-secondary" style={{ padding: '6px 10px', color: 'var(--accent-rose)' }} onClick={() => handleDeletePaper(p)} title="Delete Exam Subject">
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {papers.length === 0 && (
                      <tr>
                        <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                          No exam subjects scheduled yet. Click <strong>Add Exam Subject</strong> or <strong>Import Datesheet</strong>.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
                )}
              </div>
            </div>
          )}

          {/* DATESHEET IMPORT PANEL (inside Schedule) */}
          {detailTab === 'schedule' && showImportInSchedule && (
            <div className="tech-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px' }}>Import Examination Schedule from Datesheet</h3>
                <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
                  Upload a PDF, PNG, JPG, or CSV datesheet. All extracted rows must be verified with explicit Maximum and Passing Marks before committing.
                </p>
              </div>

              {dsError && (
                <div style={{ padding: '10px 14px', borderRadius: '8px', background: '#fef2f2', color: '#991b1b', fontSize: '13px', fontWeight: 600 }}>
                  {dsError}
                </div>
              )}

              <label
                className="file-dropzone"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer?.files?.[0];
                  if (f) setDsFile(f);
                }}
              >
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.csv,.txt"
                  style={{ display: 'none' }}
                  onChange={(e) => setDsFile(e.target.files?.[0] || null)}
                />
                <Upload size={28} color="var(--primary)" style={{ margin: '0 auto 8px' }} />
                <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>
                  {dsFile ? `${dsFile.name} (${Math.max(1, Math.round(dsFile.size / 1024))} KB)` : 'Click or Drag & Drop Datesheet Document'}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Supported formats: PDF, PNG, JPG, JPEG, CSV, TXT
                </div>
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                {dsFile && (
                  <button className="btn-secondary" onClick={() => { setDsFile(null); setDsPreview(null); setDsError(''); }}>
                    Clear File
                  </button>
                )}
                <button className="btn-primary" onClick={handleParseDatesheet} disabled={dsParsing || !dsFile}>
                  <Upload size={14} /> {dsParsing ? 'Parsing Document...' : 'Preview Extracted Schedule'}
                </button>
              </div>

              {dsPreview && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <span className="pill pill-primary">Detected: {dsPreview.detected_count} row(s)</span>
                    <span className="pill pill-emerald">
                      Matched: {dsPreview.rows.filter((r) => r.matched_subject_id).length}
                    </span>
                    <span className="pill pill-amber">
                      Unmatched: {dsPreview.rows.filter((r) => !r.matched_subject_id).length}
                    </span>
                  </div>

                  {dsPreview.warnings?.map((w, i) => (
                    <div key={i} style={{ padding: '10px 14px', background: '#fffbeb', color: '#92400e', borderRadius: '8px', fontSize: '12.5px', border: '1px solid #fde68a' }}>
                      {w}
                    </div>
                  ))}

                  <div style={{ overflowX: 'auto' }}>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Include</th>
                          <th>Date</th>
                          <th>Start</th>
                          <th>End</th>
                          <th>Class</th>
                          <th>Sec</th>
                          <th>Detected / Curriculum Subject</th>
                          <th>Max Marks *</th>
                          <th>Passing Marks *</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dsPreview.rows.map((r, idx) => {
                          const updateRow = (patch) => {
                            const next = [...dsPreview.rows];
                            next[idx] = { ...next[idx], ...patch };
                            setDsPreview({ ...dsPreview, rows: next });
                          };
                          const unresolved = r.include && !r.matched_subject_id;
                          return (
                            <tr key={idx} style={{ background: unresolved ? '#fef2f2' : undefined }}>
                              <td>
                                <input
                                  type="checkbox"
                                  checked={Boolean(r.include)}
                                  onChange={(e) => updateRow({ include: e.target.checked })}
                                />
                              </td>
                              <td>
                                <input type="date" className="form-input" style={{ minWidth: '130px', padding: '6px 8px' }} value={r.exam_date} onChange={(e) => updateRow({ exam_date: e.target.value })} />
                              </td>
                              <td>
                                <input type="time" className="form-input" style={{ minWidth: '95px', padding: '6px 8px' }} value={r.start_time} onChange={(e) => updateRow({ start_time: e.target.value })} />
                              </td>
                              <td>
                                <input type="time" className="form-input" style={{ minWidth: '95px', padding: '6px 8px' }} value={r.end_time} onChange={(e) => updateRow({ end_time: e.target.value })} />
                              </td>
                              <td>
                                <select className="form-input" style={{ minWidth: '75px', padding: '6px 8px' }} value={r.grade} onChange={(e) => updateRow({ grade: e.target.value })}>
                                  {(availableGrades.length ? availableGrades : [r.grade]).map((g) => <option key={g} value={g}>{g}</option>)}
                                </select>
                              </td>
                              <td>
                                <select className="form-input" style={{ minWidth: '65px', padding: '6px 8px' }} value={r.section} onChange={(e) => updateRow({ section: e.target.value })}>
                                  {availableSections.map((s) => <option key={s} value={s}>{s}</option>)}
                                </select>
                              </td>
                              <td>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '3px' }}>Detected: {r.detected_subject}</div>
                                <select
                                  className="form-input"
                                  style={{ minWidth: '170px', padding: '6px 8px', borderColor: unresolved ? 'var(--accent-rose)' : undefined }}
                                  value={r.matched_subject_id || ''}
                                  onChange={(e) => updateRow({ matched_subject_id: e.target.value, needs_review: !e.target.value })}
                                >
                                  <option value="">-- Map Curriculum Subject --</option>
                                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name} {s.code ? `(${s.code})` : ''}</option>)}
                                </select>
                              </td>
                              <td>
                                <input
                                  type="number"
                                  min="1"
                                  placeholder="Required"
                                  className="form-input"
                                  style={{ width: '90px', padding: '6px 8px' }}
                                  value={r.max_marks}
                                  onChange={(e) => updateRow({ max_marks: e.target.value })}
                                />
                              </td>
                              <td>
                                <input
                                  type="number"
                                  min="0"
                                  placeholder="Required"
                                  className="form-input"
                                  style={{ width: '90px', padding: '6px 8px' }}
                                  value={r.passing_marks}
                                  onChange={(e) => updateRow({ passing_marks: e.target.value })}
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button className="btn-secondary" onClick={() => setDsPreview(null)}>Cancel</button>
                    <button className="btn-primary" onClick={handleCommitDatesheet} disabled={dsCommitting}>
                      <CheckCircle2 size={14} /> {dsCommitting ? 'Saving...' : 'Save Datesheet'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: MARKS */}
          {detailTab === 'marks' && (
            <div className="tech-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <select className="form-input" value={matrixGrade} onChange={(e) => setMatrixGrade(e.target.value)} style={{ width: '130px' }}>
                  {(examDetail.applicable_grades || availableGrades).map((g) => <option key={g} value={g}>Class {g}</option>)}
                </select>
                <select className="form-input" value={matrixSection} onChange={(e) => setMatrixSection(e.target.value)} style={{ width: '130px' }}>
                  {(examDetail.applicable_sections || availableSections).map((s) => <option key={s} value={s}>Section {s}</option>)}
                </select>
                <button className="btn-secondary" onClick={loadMatrix}><RefreshCw size={14} /> Load Roster</button>
                {matrixDirty && <span className="pill pill-amber">Unsaved Changes</span>}
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    className="btn-primary"
                    disabled={savingMatrix || examDetail.is_published}
                    onClick={handleSaveMatrixMarks}
                  >
                    <CheckCircle2 size={14} /> {savingMatrix ? 'Saving...' : 'Save Marks Draft'}
                  </button>
                </div>
              </div>

              {matrixData && (
                <div style={{ overflowX: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Roll</th>
                        <th>Student</th>
                        {(matrixData.subjects || []).map((sub) => (
                          <th key={sub.id} style={{ minWidth: '175px' }}>
                            <div>{sub.name}</div>
                            <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-muted)', marginTop: '2px' }}>
                              Max {sub.max_marks} • {sub.paper_status}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(matrixData.roster || []).map((st) => (
                        <tr key={st.student_id}>
                          <td style={{ fontWeight: 700, color: 'var(--text-muted)' }}>#{st.roll_no || '-'}</td>
                          <td>
                            <div style={{ fontWeight: 700 }}>{st.name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{st.admission_no}</div>
                          </td>
                          {(matrixData.subjects || []).map((sub) => {
                            const key = `${st.student_id}_${sub.id}`;
                            const d = matrixDrafts[key] || { entry_status: 'PENDING', marks_obtained: '' };
                            const es = (d.entry_status || 'PENDING').toUpperCase();
                            const isAbsent = es === 'ABSENT';
                            const isExempt = es === 'EXEMPTED';
                            const locked = examDetail.is_published || ['APPROVED', 'PUBLISHED'].includes(sub.paper_status);
                            return (
                              <td key={sub.id}>
                                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                  {isAbsent ? (
                                    <span className="pill pill-rose" style={{ fontSize: '11px', fontWeight: 700, minWidth: '72px', justifyContent: 'center' }}>
                                      Absent
                                    </span>
                                  ) : isExempt ? (
                                    <span className="pill pill-amber" style={{ fontSize: '11px', fontWeight: 700, minWidth: '72px', justifyContent: 'center' }}>
                                      Exempt
                                    </span>
                                  ) : (
                                    <input
                                      type="number"
                                      min="0"
                                      max={sub.max_marks}
                                      disabled={locked}
                                      placeholder="Pending"
                                      className="form-input"
                                      style={{ width: '80px', padding: '6px 8px', fontSize: '13px', fontWeight: 700 }}
                                      value={d.marks_obtained}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        const isBlank = val === '' || val === null || val === undefined;
                                        setMatrixDirty(true);
                                        setMatrixDrafts({
                                          ...matrixDrafts,
                                          [key]: {
                                            ...d,
                                            marks_obtained: val,
                                            entry_status: isBlank ? 'PENDING' : 'ENTERED',
                                          },
                                        });
                                      }}
                                    />
                                  )}
                                  {!locked && (
                                    <button
                                      type="button"
                                      title={isAbsent ? 'Clear Absent (set Pending)' : 'Mark Absent'}
                                      onClick={() => {
                                        setMatrixDirty(true);
                                        setMatrixDrafts({
                                          ...matrixDrafts,
                                          [key]: {
                                            ...d,
                                            entry_status: isAbsent ? 'PENDING' : 'ABSENT',
                                            marks_obtained: '',
                                          },
                                        });
                                      }}
                                      style={{
                                        padding: '5px 8px',
                                        borderRadius: '6px',
                                        border: `1px solid ${isAbsent ? '#dc2626' : '#cbd5e1'}`,
                                        background: isAbsent ? '#fee2e2' : '#f8fafc',
                                        color: isAbsent ? '#b91c1c' : '#475569',
                                        fontSize: '11px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      {isAbsent ? 'Undo AB' : 'Absent'}
                                    </button>
                                  )}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: RESULTS (Result Readiness, Approval Queue, Student Results & Report Cards) */}
          {detailTab === 'results' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="tech-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px' }}>Result Readiness</h3>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
                    {examDetail.stats?.all_marks_complete
                      ? 'All exam marks are entered. Ready to publish results directly.'
                      : `${examDetail.stats?.pending_count || 0} pending mark(s) remaining.`}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {!examDetail.is_published && (
                    <button
                      className="btn-primary"
                      disabled={!examDetail.stats?.all_marks_complete}
                      onClick={() => setConfirmModal({
                        title: 'Publish Official Results',
                        message: `Confirm publishing results for "${examDetail.name}"? Parents will immediately be able to view marks and download report cards.`,
                        confirmLabel: 'Publish Now',
                        onConfirm: () => handleLifecycleAction(() => api.publishExamResults(selectedExamId, false, true), 'Results published!'),
                      })}
                    >
                      <CheckCircle2 size={14} /> Publish Official Results
                    </button>
                  )}
                </div>
              </div>

              <div className="tech-card" style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Class</th>
                      <th>Subject</th>
                      <th>Assigned Teacher</th>
                      <th>Marks Progress</th>
                      <th>Status</th>
                      <th>Return Reason</th>
                      <th style={{ textAlign: 'right' }}>Verification</th>
                    </tr>
                  </thead>
                  <tbody>
                    {papers.map((p) => {
                      const ps = PAPER_PILLS[p.paper_status] || PAPER_PILLS.DRAFT;
                      const ms = p.marks_stats || {};
                      return (
                        <tr key={p.id}>
                          <td style={{ fontWeight: 700 }}>{p.grade}-{p.section}</td>
                          <td style={{ fontWeight: 700 }}>{p.subject_name}</td>
                          <td style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                            {(p.assigned_teachers || []).map((t) => t.name).join(', ') || 'Unassigned'}
                          </td>
                          <td style={{ fontSize: '12.5px' }}>
                            {ms.entered_count || 0} entered • {ms.pending_count || 0} pending
                          </td>
                          <td><span className="pill" style={ps}>{p.paper_status}</span></td>
                          <td style={{ color: 'var(--accent-rose)', fontSize: '12.5px' }}>{p.return_reason || '-'}</td>
                          <td style={{ textAlign: 'right' }}>
                            {!['APPROVED', 'PUBLISHED'].includes(p.paper_status) && (
                              <div style={{ display: 'inline-flex', gap: '8px' }}>
                                <button
                                  className="btn-secondary"
                                  style={{ padding: '6px 12px', fontSize: '12px' }}
                                  onClick={() => {
                                    setReasonText('');
                                    setReasonModal({
                                      title: `Return ${p.subject_name} (${p.grade}-${p.section})`,
                                      subtitle: 'Specify what the teacher needs to correct before resubmitting.',
                                      confirmLabel: 'Return to Teacher',
                                      onConfirm: (reason) => handleLifecycleAction(() => api.returnExamPaper(selectedExamId, p.id, reason), 'Paper returned to teacher.'),
                                    });
                                  }}
                                >
                                  Return
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="tech-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <select className="form-input" value={matrixGrade} onChange={(e) => setMatrixGrade(e.target.value)} style={{ width: '130px' }}>
                  {(examDetail.applicable_grades || availableGrades).map((g) => <option key={g} value={g}>Class {g}</option>)}
                </select>
                <select className="form-input" value={matrixSection} onChange={(e) => setMatrixSection(e.target.value)} style={{ width: '130px' }}>
                  {(examDetail.applicable_sections || availableSections).map((s) => <option key={s} value={s}>Section {s}</option>)}
                </select>
                <button className="btn-secondary" onClick={loadResults}><RefreshCw size={14} /> Refresh Results</button>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Class</th>
                      <th>Total Marks</th>
                      <th>Percentage</th>
                      <th>Result Status</th>
                      <th style={{ textAlign: 'right' }}>Report Card</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resultsData.map((r) => (
                      <tr key={r.student_id}>
                        <td style={{ fontWeight: 700 }}>{r.name}</td>
                        <td>{r.grade}-{r.section}</td>
                        <td>{r.total_obtained !== null ? `${r.total_obtained} / ${r.total_max}` : 'Pending'}</td>
                        <td>{r.percentage !== null ? `${r.percentage}%` : '-'}</td>
                        <td>
                          <span className={`pill ${r.result_status === 'PASS' ? 'pill-emerald' : (r.result_status === 'FAIL' ? 'pill-rose' : 'pill-amber')}`}>
                            {r.result_status}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {onOpenReportCard && (
                            <button
                              className="btn-secondary"
                              style={{ padding: '6px 12px', fontSize: '12px' }}
                              onClick={() => onOpenReportCard(r.student_id, r.name, selectedExamId)}
                            >
                              <FileText size={13} /> Report Card
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {resultsData.length === 0 && (
                      <tr><td colSpan="6" style={{ textAlign: 'center', padding: '28px', color: 'var(--text-muted)' }}>No student records found for this class.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              </div>
            </div>
          )}

          {/* TAB 4: REPORTS (Analytics & Academic Risk Insights) */}
          {detailTab === 'reports' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="tech-card" style={{ padding: '14px', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <select className="form-input" value={matrixGrade} onChange={(e) => setMatrixGrade(e.target.value)} style={{ width: '130px' }}>
                  {(examDetail.applicable_grades || availableGrades).map((g) => <option key={g} value={g}>Class {g}</option>)}
                </select>
                <select className="form-input" value={matrixSection} onChange={(e) => setMatrixSection(e.target.value)} style={{ width: '130px' }}>
                  {(examDetail.applicable_sections || availableSections).map((s) => <option key={s} value={s}>Section {s}</option>)}
                </select>
                <button className="btn-secondary" onClick={loadAnalytics}><BarChart3 size={14} /> Refresh Analytics</button>
              </div>

              {analyticsData.error ? (
                <div className="tech-card" style={{ textAlign: 'center', padding: '32px' }}>
                  <AlertTriangle size={28} color="var(--accent-rose)" style={{ margin: '0 auto 8px' }} />
                  <div style={{ fontWeight: 700 }}>{analyticsData.error}</div>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                  <div className="tech-card">
                    <h4 style={{ margin: '0 0 12px 0' }}>Subject Averages (Entered Marks)</h4>
                    {analyticsData.averages.length === 0 ? (
                      <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No entered marks available yet.</p>
                    ) : analyticsData.averages.map((a) => (
                      <div key={a.subject_id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                          <span style={{ fontWeight: 600 }}>{a.subject_name}</span>
                          <strong>{a.percentage}% ({a.student_count} students)</strong>
                        </div>
                        <div style={{ height: '6px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${a.percentage}%`, background: 'var(--primary)' }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="tech-card">
                    <h4 style={{ margin: '0 0 12px 0' }}>Performance Tiers</h4>
                    {!analyticsData.tiers || analyticsData.tiers.total_students === 0 ? (
                      <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No performance tiers computed yet.</p>
                    ) : Object.entries(analyticsData.tiers.tiers || {}).map(([key, tier]) => (
                      <div key={key} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                          <span>{tier.label}</span>
                          <strong>{tier.count} ({tier.percentage}%)</strong>
                        </div>
                        <div style={{ height: '6px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                          <div style={{
                            height: '100%', width: `${tier.percentage}%`,
                            background: key === 'distinction' ? 'var(--accent-emerald)' : (key === 'commendable' ? 'var(--primary)' : 'var(--accent-rose)'),
                          }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="tech-card">
                    <h4 style={{ margin: '0 0 12px 0' }}>Top Performers (Class {matrixGrade}-{matrixSection})</h4>
                    {analyticsData.toppers.length === 0 ? (
                      <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No toppers ranked yet.</p>
                    ) : analyticsData.toppers.map((t) => (
                      <div key={t.student_id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: '13px' }}>
                        <span><strong>#{t.rank}</strong> {t.name}</span>
                        <span className="pill pill-emerald">{t.percentage}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
              <div className="tech-card">
                <h4 style={{ margin: '0 0 6px 0' }}>Examination-Specific Risk Policy</h4>
                <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                  Only published, entered marks below passing thresholds trigger academic risk flags. Pending, Absent, and Exempted entries are never falsely classified as failures.
                </p>
                <div className="pill pill-primary">
                  Pending Marks Excluded: {examDetail.stats?.pending_count || 0}
                </div>
              </div>
              <div className="tech-card">
                <h4 style={{ margin: '0 0 10px 0' }}>School-Wide Active Risk Alerts</h4>
                {riskCases.length === 0 ? (
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No active risk alerts.</p>
                ) : riskCases.slice(0, 12).map((rc, idx) => (
                  <div key={rc.id || idx} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: '13px' }}>
                    <strong>{rc.student_name || rc.student_id}</strong> — <span className="pill pill-rose">{rc.risk_level}</span>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>{rc.reason}</div>
                  </div>
                ))}
              </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── 3-STEP INTELLIGENT EXAMINATION CREATION WIZARD ── */}
      {showCreateModal && (
        <ExamCreationWizard
          schoolAy={schoolAy}
          availableYears={filterOpts.academic_years || [schoolAy]}
          availableGrades={availableGrades}
          availableSections={availableSections}
          curriculumLevels={curriculumLevels}
          subjects={subjects}
          onClose={() => setShowCreateModal(false)}
          onCreated={async (exam, published) => {
            setShowCreateModal(false);
            notify(`Examination "${exam.name}" ${published ? 'created and datesheet published!' : 'saved as Draft.'}`);
            await loadExams();
            openWorkspace(exam.id, 'schedule');
          }}
        />
      )}

      {/* ── DUPLICATE EXAMINATION MODAL ── */}
      {duplicateTarget && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(10, 37, 64, 0.55)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1050, padding: '16px',
        }}>
          <form onSubmit={handleDuplicateSubmit} className="tech-card" style={{ width: '100%', maxWidth: '500px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '18px' }}>Duplicate Examination</h3>
              <button type="button" className="btn-secondary" style={{ padding: '6px' }} onClick={() => setDuplicateTarget(null)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--text-secondary)' }}>
              Reuses classes, sections, and revalidated curriculum subjects from <strong>{duplicateTarget.name}</strong>. Marks, approvals, and results are never copied.
            </p>
            {dupError && (
              <div style={{ padding: '10px 14px', borderRadius: '8px', background: '#fef2f2', color: '#991b1b', fontSize: '13px', fontWeight: 600 }}>
                {dupError}
              </div>
            )}
            <div>
              <label className="form-label">New Examination Name *</label>
              <input className="form-input" value={dupForm.name} onChange={(e) => setDupForm({ ...dupForm, name: e.target.value })} required />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label className="form-label">Academic Year</label>
                <select className="form-input" value={dupForm.academic_year} onChange={(e) => setDupForm({ ...dupForm, academic_year: e.target.value })}>
                  {(filterOpts.academic_years || [schoolAy]).map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Term</label>
                <select className="form-input" value={dupForm.term} onChange={(e) => setDupForm({ ...dupForm, term: e.target.value })}>
                  {(filterOpts.terms || ['Term 1', 'Term 2', 'Annual']).map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label className="form-label">New Start Date *</label>
                <input type="date" className="form-input" value={dupForm.start_date} onChange={(e) => setDupForm({ ...dupForm, start_date: e.target.value })} required />
              </div>
              <div>
                <label className="form-label">New End Date *</label>
                <input type="date" className="form-input" value={dupForm.end_date} onChange={(e) => setDupForm({ ...dupForm, end_date: e.target.value })} required />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" className="btn-secondary" onClick={() => setDuplicateTarget(null)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={duplicating}>
                <Copy size={14} /> {duplicating ? 'Duplicating...' : 'Create Duplicate Draft'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── ADD / EDIT SUBJECT PAPER MODAL ── */}
      {showPaperModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(10, 37, 64, 0.55)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px',
        }}>
          <form onSubmit={handleSavePaper} className="tech-card" style={{ width: '100%', maxWidth: '560px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '18px' }}>{editingPaperId ? 'Edit Subject Paper' : 'Add Subject Paper'}</h3>
              <button type="button" className="btn-secondary" style={{ padding: '6px' }} onClick={() => setShowPaperModal(false)}>
                <X size={16} />
              </button>
            </div>

            {paperError && (
              <div style={{ padding: '10px 14px', borderRadius: '8px', background: '#fef2f2', color: '#991b1b', fontSize: '13px', fontWeight: 600 }}>
                {paperError}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr', gap: '10px' }}>
              <div>
                <label className="form-label">Class *</label>
                <select className="form-input" value={paperForm.grade} onChange={(e) => setPaperForm({ ...paperForm, grade: e.target.value })} required>
                  {(examDetail?.applicable_grades || availableGrades).map((g) => <option key={g} value={g}>Class {g}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Section *</label>
                <select className="form-input" value={paperForm.section} onChange={(e) => setPaperForm({ ...paperForm, section: e.target.value })} required>
                  {(examDetail?.applicable_sections || availableSections).map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Subject *</label>
                <select className="form-input" value={paperForm.subject_id} onChange={(e) => setPaperForm({ ...paperForm, subject_id: e.target.value })} required>
                  <option value="">-- Select Subject --</option>
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name} {s.code ? `(${s.code})` : ''}</option>)}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              <div>
                <label className="form-label">Exam Date *</label>
                <input type="date" className="form-input" value={paperForm.exam_date} onChange={(e) => setPaperForm({ ...paperForm, exam_date: e.target.value })} required />
              </div>
              <div>
                <label className="form-label">Start Time *</label>
                <input type="time" className="form-input" value={paperForm.start_time} onChange={(e) => setPaperForm({ ...paperForm, start_time: e.target.value })} required />
              </div>
              <div>
                <label className="form-label">End Time *</label>
                <input type="time" className="form-input" value={paperForm.end_time} onChange={(e) => setPaperForm({ ...paperForm, end_time: e.target.value })} required />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
              <div>
                <label className="form-label">Max Marks *</label>
                <input type="number" min="1" className="form-input" value={paperForm.max_marks} onChange={(e) => setPaperForm({ ...paperForm, max_marks: e.target.value })} required />
              </div>
              <div>
                <label className="form-label">Passing *</label>
                <input type="number" min="0" className="form-input" value={paperForm.passing_marks} onChange={(e) => setPaperForm({ ...paperForm, passing_marks: e.target.value })} required />
              </div>
              <div>
                <label className="form-label">Theory Max</label>
                <input type="number" min="0" className="form-input" value={paperForm.theory_max_marks} onChange={(e) => setPaperForm({ ...paperForm, theory_max_marks: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Practical Max</label>
                <input type="number" min="0" className="form-input" value={paperForm.practical_max_marks} onChange={(e) => setPaperForm({ ...paperForm, practical_max_marks: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="form-label">Room / Venue (optional)</label>
              <input className="form-input" placeholder="e.g. Exam Hall A" value={paperForm.room} onChange={(e) => setPaperForm({ ...paperForm, room: e.target.value })} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" className="btn-secondary" onClick={() => setShowPaperModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={savingPaper}>
                {savingPaper ? 'Saving...' : (editingPaperId ? 'Save Changes' : 'Schedule Paper')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── STYLED REASON MODAL (RETURN PAPER / REOPEN RESULTS) ── */}
      {reasonModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(10, 37, 64, 0.55)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '16px',
        }}>
          <div className="tech-card" style={{ width: '100%', maxWidth: '460px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 style={{ margin: 0, fontSize: '17px' }}>{reasonModal.title}</h3>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>{reasonModal.subtitle}</p>
            <textarea
              className="form-input"
              rows="3"
              placeholder="Enter required reason..."
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button className="btn-secondary" onClick={() => setReasonModal(null)}>Cancel</button>
              <button
                className="btn-primary"
                disabled={!reasonText.trim()}
                onClick={() => {
                  const fn = reasonModal.onConfirm;
                  const val = reasonText.trim();
                  setReasonModal(null);
                  fn(val);
                }}
              >
                {reasonModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── STYLED CONFIRMATION MODAL ── */}
      {confirmModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(10, 37, 64, 0.55)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '16px',
        }}>
          <div className="tech-card" style={{ width: '100%', maxWidth: '440px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 style={{ margin: 0, fontSize: '17px' }}>{confirmModal.title}</h3>
            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)' }}>{confirmModal.message}</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button className="btn-secondary" onClick={() => setConfirmModal(null)}>Cancel</button>
              <button
                className="btn-primary"
                onClick={() => {
                  const fn = confirmModal.onConfirm;
                  setConfirmModal(null);
                  fn();
                }}
              >
                {confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
