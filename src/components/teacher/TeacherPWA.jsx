import React, { useState, useEffect } from 'react';
import { api } from '../../api';
import TeacherSchedule from './TeacherSchedule';
import TeacherHomework from './TeacherHomework';
import TeacherDatesheet from './TeacherDatesheet';
import TeacherActivities from './TeacherActivities';
import TeacherGallery from './TeacherGallery';
import TeacherGatePass from './TeacherGatePass';
import LeaveManager from '../admin/LeaveManager';
import ChatDrawer from '../communication/ChatDrawer';
import StudentProgressAnalytics from '../analytics/StudentProgressAnalytics';
import TeacherAnalyticsDashboard from './TeacherAnalyticsDashboard';
import {
  Calendar, Check, X, Clock, Save, Sparkles, UserCheck,
  FileText, ArrowRight, Award, MessageSquare, AlertCircle,
  CheckCircle2, BookOpen, RefreshCw, BarChart3, Edit3,
  CalendarDays, FileCheck, Camera, ShieldAlert
} from 'lucide-react';

export default function TeacherPWA({
  user,
  onOpenReportCard,
  initialSubTab = 'attendance',
  externalSubTab,
  onSubTabChange,
  externalInsightsMode,
  onInsightsModeChange,
}) {
  const schoolId = user?.school_id;
  const [activeSubTab, setActiveSubTabRaw] = useState(externalSubTab || initialSubTab);
  const [showChatDrawer, setShowChatDrawer] = useState(false);

  const setActiveSubTab = (tab) => {
    setActiveSubTabRaw(tab);
    if (onSubTabChange) onSubTabChange(tab);
  };

  useEffect(() => {
    if (externalSubTab && externalSubTab !== activeSubTab) {
      setActiveSubTabRaw(externalSubTab);
    } else if (!externalSubTab && initialSubTab) {
      setActiveSubTabRaw(initialSubTab);
    }
  }, [externalSubTab, initialSubTab]);

  useEffect(() => {
    const applyPending = (detail) => {
      if (detail?.role === 'teacher' && detail?.subTab) {
        setActiveSubTab(detail.subTab);
        if (detail.subTab === 'messages') setShowChatDrawer(true);
        window.__eduflowPendingNav = null;
      }
    };
    if (window.__eduflowPendingNav) applyPending(window.__eduflowPendingNav);
    const handler = (e) => applyPending(e?.detail);
    window.addEventListener('eduflow:navigate', handler);
    return () => window.removeEventListener('eduflow:navigate', handler);
  }, []);

  // Exams list for marks & feedback
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');

  // Attendance state
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const assignedClasses = user?.assignments || [];
  const [authorizedAttendanceClasses, setAuthorizedAttendanceClasses] = useState([]);
  const [attendanceSchoolWide, setAttendanceSchoolWide] = useState(false);
  const [loadingAuthorizedClasses, setLoadingAuthorizedClasses] = useState(true);
  const [attendanceError, setAttendanceError] = useState(null);
  const [grade, setGrade] = useState('');
  const [section, setSection] = useState('');

  const [roster, setRoster] = useState([]);
  const [loadingAtt, setLoadingAtt] = useState(false);
  const [savingAtt, setSavingAtt] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [quickFlipMode, setQuickFlipMode] = useState(false);
  const [templateMsg, setTemplateMsg] = useState(null);

  // Class Diary state (Feature 7)
  const [diaryEntries, setDiaryEntries] = useState([]);
  const [loadingDiary, setLoadingDiary] = useState(false);
  const [selectedDiaryStudentId, setSelectedDiaryStudentId] = useState('');
  const [diaryCategory, setDiaryCategory] = useState('APPRECIATION');
  const [diaryTitle, setDiaryTitle] = useState('');
  const [diaryRemark, setDiaryRemark] = useState('');
  const [diaryActionRequired, setDiaryActionRequired] = useState(false);
  const [savingDiary, setSavingDiary] = useState(false);
  const [diarySuccess, setDiarySuccess] = useState(null);

  // Class Insights & AI Analytics state
  const [insightsData, setInsightsData] = useState(null);
  const [aiPerformance, setAiPerformance] = useState(null);
  const [insightsViewMode, setInsightsViewModeRaw] = useState(externalInsightsMode || 'classwise');
  const setInsightsViewMode = (m) => {
    setInsightsViewModeRaw(m);
    if (onInsightsModeChange) onInsightsModeChange(m);
  };
  useEffect(() => {
    if (externalInsightsMode && externalInsightsMode !== insightsViewMode) {
      setInsightsViewModeRaw(externalInsightsMode);
    }
  }, [externalInsightsMode]);
  const [insightsAcademicYear, setInsightsAcademicYear] = useState('');
  const [insightsSubjectId, setInsightsSubjectId] = useState('');
  const [loadingInsights, setLoadingInsights] = useState(false);

  // Marks Matrix state
  const [matrixData, setMatrixData] = useState({ subjects: [], roster: [] });
  const [loadingMatrix, setLoadingMatrix] = useState(false);
  const [savingMarks, setSavingMarks] = useState(false);
  const [marksSuccess, setMarksSuccess] = useState(false);

  // Exam Results state (visible to Class Teacher & Subject Teacher)
  const [resultsData, setResultsData] = useState([]);
  const [resultsExamMeta, setResultsExamMeta] = useState(null);
  const [loadingResults, setLoadingResults] = useState(false);
  const [resultsGradeFilter, setResultsGradeFilter] = useState('');
  const [resultsSectionFilter, setResultsSectionFilter] = useState('');
  const [expandedResultId, setExpandedResultId] = useState(null);

  // Feedback state
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [strengths, setStrengths] = useState('');
  const [needsWork, setNeedsWork] = useState('');
  const [generatingAi, setGeneratingAi] = useState(false);
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  // Load exams
  useEffect(() => {
    api.listExamsV2().then(res => {
      const list = res?.exams || (Array.isArray(res) ? res : []);
      setExams(list);
      if (list.length > 0) {
        setSelectedExamId(list[0].id);
      }
    }).catch(() => {
      api.adminListExams().then(data => {
        const list = Array.isArray(data) ? data : [];
        setExams(list);
        if (list.length > 0) setSelectedExamId(list[0].id);
      }).catch(console.error);
    });
  }, [schoolId]);

  // Load authorized attendance classes from backend
  useEffect(() => {
    let active = true;
    setLoadingAuthorizedClasses(true);
    api.getAuthorizedAttendanceClasses()
      .then((res) => {
        if (!active) return;
        const classes = res?.classes || [];
        setAuthorizedAttendanceClasses(classes);
        setAttendanceSchoolWide(Boolean(res?.school_wide));
        if (classes.length > 0) {
          setGrade((prevG) => {
            const exists = classes.some((c) => c.grade === prevG);
            return exists ? prevG : classes[0].grade;
          });
          setSection((prevS) => {
            const exists = classes.some((c) => c.section === prevS);
            return exists ? prevS : classes[0].section;
          });
        } else {
          setGrade('');
          setSection('');
          setRoster([]);
        }
      })
      .catch(() => {
        if (!active) return;
        setAuthorizedAttendanceClasses([]);
        setGrade('');
        setSection('');
      })
      .finally(() => {
        if (active) setLoadingAuthorizedClasses(false);
      });
    return () => { active = false; };
  }, [schoolId, activeSubTab]);

  // Load Attendance sheet
  const loadAttendance = async () => {
    if (!grade || !section) {
      setRoster([]);
      return;
    }
    const isAuthorized = attendanceSchoolWide || authorizedAttendanceClasses.some(
      (c) => c.grade === grade && c.section === section
    );
    if (!isAuthorized) {
      setRoster([]);
      return;
    }
    setLoadingAtt(true);
    setSaveSuccess(false);
    setAttendanceError(null);
    try {
      const data = await api.getClassAttendance(schoolId, grade, section, selectedDate);
      const initialRoster = (data.students || []).map(s => ({
        ...s,
        status: s.status || 'Present',
      }));
      setRoster(initialRoster);
    } catch (e) {
      console.error('Failed to load attendance roster', e);
      setAttendanceError(e.message || 'You are not authorized to access this class attendance.');
      setRoster([]);
    } finally {
      setLoadingAtt(false);
    }
  };

  useEffect(() => {
    if (!loadingAuthorizedClasses && grade && section) {
      loadAttendance();
    }
  }, [selectedDate, grade, section, loadingAuthorizedClasses, authorizedAttendanceClasses]);

  // Load authorized marks scope when opening Marks tab (supports SubjectTeachers without attendance access)
  const [authorizedMarksScope, setAuthorizedMarksScope] = useState([]);
  useEffect(() => {
    if (activeSubTab !== 'marks') return;
    let active = true;
    api.getAuthorizedMarksScope()
      .then((res) => {
        if (!active) return;
        const list = res?.assignments || [];
        setAuthorizedMarksScope(list);
        if (!res?.school_wide && list.length > 0) {
          const matchesCurrent = list.some((a) => a.grade === grade && a.section === section);
          if (!matchesCurrent) {
            setGrade(list[0].grade);
            setSection(list[0].section);
          }
        }
      })
      .catch(() => {
        if (active) setAuthorizedMarksScope([]);
      });
    return () => { active = false; };
  }, [activeSubTab, schoolId]);

  // Load Marks Matrix
  const loadMarksMatrix = async () => {
    if (!selectedExamId || !grade || !section) return;
    setLoadingMatrix(true);
    setMarksSuccess(false);
    try {
      const data = await api.getMarksMatrix(schoolId, selectedExamId, grade, section);
      setMatrixData(data || { subjects: [], roster: [] });
    } catch (e) {
      console.error('Failed to load marks matrix', e);
      setMatrixData({ subjects: [], roster: [] });
    } finally {
      setLoadingMatrix(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'marks' && selectedExamId && grade && section) {
      loadMarksMatrix();
    }
  }, [activeSubTab, selectedExamId, grade, section]);

  const loadExamResults = async () => {
    if (!selectedExamId) return;
    setLoadingResults(true);
    try {
      const res = await api.getExamResultsV2(selectedExamId, resultsGradeFilter, resultsSectionFilter);
      setResultsData(res?.results || []);
      setResultsExamMeta(res?.exam || null);
    } catch (e) {
      console.error('Failed to load exam results', e);
      setResultsData([]);
    } finally {
      setLoadingResults(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'results' && selectedExamId) {
      loadExamResults();
    }
  }, [activeSubTab, selectedExamId, resultsGradeFilter, resultsSectionFilter]);

  const handleStatusChange = (studentId, newStatus) => {
    setRoster(prev => prev.map(s => s.student_id === studentId ? { ...s, status: newStatus } : s));
  };

  const handleMarkAllPresent = () => {
    setRoster(prev => prev.map(s => ({ ...s, status: 'Present' })));
  };

  const handleSaveAttendance = async () => {
    setSavingAtt(true);
    setSaveSuccess(false);
    try {
      await api.markBatchAttendance({
        school_id: schoolId,
        date: selectedDate,
        records: roster.map(r => ({
          student_id: r.student_id,
          status: r.status,
          reason: r.reason || null,
        })),
        marked_by: user?.id,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e) {
      alert('Failed to save attendance');
    } finally {
      setSavingAtt(false);
    }
  };

  // Feature 3: Carry forward yesterday's attendance template
  const handleCarryForwardYesterday = async () => {
    try {
      const res = await api.getPreviousSessionAttendance(schoolId, grade, section, selectedDate);
      if (res && res.found && res.records?.length > 0) {
        const statusMap = {};
        res.records.forEach(r => { statusMap[r.student_id] = r; });
        setRoster(prev => prev.map(s => {
          const match = statusMap[s.student_id];
          return match ? { ...s, status: match.status, reason: match.reason } : s;
        }));
        setTemplateMsg(`Attendance template copied from session: ${res.session_date}`);
        setTimeout(() => setTemplateMsg(null), 4000);
      } else {
        alert(`No previous attendance session found prior to ${selectedDate}`);
      }
    } catch (e) {
      console.error('Failed to carry forward attendance', e);
      alert('Could not fetch previous session');
    }
  };

  // Feature 7: Class Diary Handlers
  const loadClassDiary = async () => {
    setLoadingDiary(true);
    try {
      const data = await api.getClassDiaryEntries(schoolId, grade, section);
      setDiaryEntries(data || []);
    } catch (e) {
      console.error('Failed to load class diary entries', e);
    } finally {
      setLoadingDiary(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'diary') {
      loadClassDiary();
    }
  }, [activeSubTab, grade, section]);

  const handleCreateDiaryEntry = async (e) => {
    e?.preventDefault();
    if (!selectedDiaryStudentId || !diaryRemark.trim()) {
      alert('Please select a student and write a remark');
      return;
    }
    setSavingDiary(true);
    try {
      await api.createDiaryEntry({
        school_id: schoolId,
        student_id: selectedDiaryStudentId,
        teacher_user_id: user?.id,
        category: diaryCategory,
        title: diaryTitle.trim() || undefined,
        remark: diaryRemark.trim(),
        action_required: diaryActionRequired,
        is_parent_visible: true,
      });
      setDiaryRemark('');
      setDiaryTitle('');
      setDiarySuccess('Diary remark logged and broadcasted successfully!');
      setTimeout(() => setDiarySuccess(null), 3500);
      loadClassDiary();
    } catch (err) {
      console.error('Failed to create diary entry', err);
      alert('Failed to publish diary entry');
    } finally {
      setSavingDiary(false);
    }
  };

  const handleDeleteDiary = async (entryId) => {
    if (!confirm('Are you sure you want to delete this diary remark?')) return;
    try {
      await api.deleteDiaryEntry(entryId);
      loadClassDiary();
    } catch (err) {
      alert('Failed to delete entry');
    }
  };

  // Feature 8: Class & Subject AI Insights Handlers
  const loadClassInsights = async () => {
    setLoadingInsights(true);
    try {
      const aiData = await api.getTeacherAiPerformance({
        examId: selectedExamId,
        grade,
        section,
        subjectId: insightsSubjectId,
        academicYear: insightsAcademicYear,
      }).catch(() => null);
      setAiPerformance(aiData || null);
      if (aiData?.academic_year && !insightsAcademicYear) {
        setInsightsAcademicYear(aiData.academic_year);
      }
      if (aiData?.exam_id && !selectedExamId) {
        setSelectedExamId(aiData.exam_id);
      }
      if (aiData?.selected_class_summary && (!grade || !section)) {
        setGrade(aiData.selected_class_summary.grade);
        setSection(aiData.selected_class_summary.section);
      }
    } catch (e) {
      console.error('Failed to load class insights', e);
    } finally {
      setLoadingInsights(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'insights') {
      loadClassInsights();
    }
  }, [activeSubTab, grade, section, selectedExamId, insightsSubjectId, insightsAcademicYear]);

  // Marks editing
  const handleScoreChange = (studentId, subjectId, newScore, maxMarks = 100) => {
    setMatrixData(prev => {
      const updatedRoster = prev.roster.map(st => {
        if (st.student_id === studentId) {
          const isBlank = newScore === '' || newScore === null || newScore === undefined;
          const parsed = isBlank ? null : Math.max(0, Math.min(maxMarks, parseFloat(newScore) || 0));
          const updatedMarks = {
            ...st.marks,
            [subjectId]: {
              ...(st.marks[subjectId] || {}),
              obtained: parsed,
              marks_obtained: parsed,
              entry_status: isBlank ? 'PENDING' : 'ENTERED',
              max: maxMarks,
              max_marks: maxMarks,
            }
          };
          return { ...st, marks: updatedMarks };
        }
        return st;
      });
      return { ...prev, roster: updatedRoster };
    });
  };

  const handleEntryStatusChange = (studentId, subjectId, newStatus) => {
    setMatrixData(prev => {
      const updatedRoster = prev.roster.map(st => {
        if (st.student_id === studentId) {
          const cur = st.marks[subjectId] || {};
          const updatedMarks = {
            ...st.marks,
            [subjectId]: {
              ...cur,
              entry_status: newStatus,
              obtained: newStatus === 'ENTERED' ? cur.obtained : null,
              marks_obtained: newStatus === 'ENTERED' ? cur.marks_obtained : null,
            }
          };
          return { ...st, marks: updatedMarks };
        }
        return st;
      });
      return { ...prev, roster: updatedRoster };
    });
  };

  const collectEditableMarkEntries = (onlySubjectId = null) => {
    const lockedSubIds = new Set(
      (matrixData.subjects || [])
        .filter(s => ['APPROVED', 'PUBLISHED'].includes((s.paper_status || '').toUpperCase()))
        .map(s => s.id)
    );
    const markEntries = [];
    matrixData.roster.forEach(st => {
      Object.entries(st.marks || {}).forEach(([subId, m]) => {
        if (onlySubjectId && subId !== onlySubjectId) return;
        if (lockedSubIds.has(subId)) return;
        const status = (m.entry_status || (m.obtained !== null && m.obtained !== undefined ? 'ENTERED' : 'PENDING')).toUpperCase();
        if (status === 'NOT_APPLICABLE') return;
        if (status === 'ENTERED' && (m.obtained === null || m.obtained === undefined || m.obtained === '')) {
          return;
        }
        markEntries.push({
          student_id: st.student_id,
          subject_id: subId,
          paper_id: m.paper_id || null,
          marks_obtained: status === 'ENTERED' ? parseFloat(m.obtained) : null,
          max_marks: parseFloat(m.max_marks || m.max) || 100,
          entry_status: status,
          expected_updated_at: m.updated_at || null,
        });
      });
    });
    return markEntries;
  };

  const handleSaveMarksMatrix = async () => {
    if (!selectedExamId) return;
    setSavingMarks(true);
    setMarksSuccess(false);

    try {
      const markEntries = collectEditableMarkEntries();

      if (markEntries.length === 0) {
        alert('No editable marks to save.');
        return;
      }

      await api.saveBatchMarks({
        exam_id: selectedExamId,
        marks: markEntries,
      });

      setMarksSuccess(true);
      await loadMarksMatrix();
      setTimeout(() => setMarksSuccess(false), 3000);
    } catch (e) {
      alert(e.message || 'Failed to save marks draft');
    } finally {
      setSavingMarks(false);
    }
  };

  const handleSubmitClassReady = async () => {
    if (!selectedExamId || !grade || !section) return;
    try {
      const markEntries = collectEditableMarkEntries();
      if (markEntries.length > 0) {
        await api.saveBatchMarks({ exam_id: selectedExamId, marks: markEntries });
      }
      const res = await api.submitClassReadyPapers(selectedExamId, grade, section);
      alert(`Submitted ${res.submitted_count} complete subject(s) for review.${res.skipped_incomplete?.length ? ` (${res.skipped_incomplete.length} skipped due to pending marks)` : ''}`);
      await loadMarksMatrix();
    } catch (e) {
      alert(e.message || 'Failed to submit class papers');
    }
  };

  const handleSubmitPaperForReview = async (paperId, subjectName) => {
    if (!selectedExamId || !paperId) return;
    try {
      const subObj = (matrixData.subjects || []).find(s => s.paper_id === paperId);
      const markEntries = collectEditableMarkEntries(subObj?.id || null);
      if (markEntries.length > 0) {
        await api.saveBatchMarks({ exam_id: selectedExamId, marks: markEntries });
      }
      await api.submitExamPaper(selectedExamId, paperId);
      alert(`Saved & submitted "${subjectName}" marks for Admin review.`);
      await loadMarksMatrix();
    } catch (e) {
      alert(e.message || 'Failed to submit paper for review');
    }
  };

  // Feedback management
  const handleSelectStudentForFeedback = async (student) => {
    setSelectedStudent(student);
    setFeedbackSuccess(false);

    // Try loading existing feedback from backend
    if (selectedExamId) {
      try {
        const existing = await api.getFeedback(student.student_id, selectedExamId);
        if (existing && existing.exists) {
          setFeedbackText(existing.feedback || '');
          setStrengths(existing.strengths || '');
          setNeedsWork(existing.needs_work || '');
          return;
        }
      } catch (e) {
        // ignore
      }
    }

    // Default template if not saved yet
    setFeedbackText(`${student.name} is making steady progress and actively contributes to classroom discussions.`);
    setStrengths('Class Participation, Punctuality');
    setNeedsWork('Regular revision in core subject topics');
  };

  const handleSynthesizeAiRemarks = async () => {
    if (!selectedStudent || !selectedExamId) return;
    setGeneratingAi(true);
    try {
      const res = await api.generateAiFeedback({
        student_id: selectedStudent.student_id,
        exam_id: selectedExamId,
        school_id: schoolId,
      });

      setStrengths(res.strengths || '');
      setNeedsWork(res.needs_work || '');
      setFeedbackText(res.feedback || '');
    } catch (e) {
      alert('Could not generate remarks. Please enter evaluation remarks manually.');
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleSaveFeedback = async () => {
    if (!selectedStudent || !selectedExamId) return;
    setSavingFeedback(true);
    try {
      await api.saveFeedback({
        student_id: selectedStudent.student_id,
        exam_id: selectedExamId,
        school_id: schoolId,
        feedback: feedbackText,
        strengths: strengths,
        needs_work: needsWork,
      });
      setFeedbackSuccess(true);
      setTimeout(() => setFeedbackSuccess(false), 3500);
    } catch (e) {
      alert('Failed to save remarks');
    } finally {
      setSavingFeedback(false);
    }
  };

  const presentCount = roster.filter(r => r.status === 'Present').length;
  const absentCount = roster.filter(r => r.status === 'Absent').length;
  const lateCount = roster.filter(r => r.status === 'Late').length;

  const sectionTitles = {
    workspace: 'Teacher Workspace',
    schedule: "Today's Schedule",
    attendance: 'Daily Attendance',
    leaves: 'Leave Requests',
    diary: 'Class Diary',
    homework: 'Homework Diary',
    datesheet: 'Examination Datesheet',
    marks: 'Gradebook & Marks',
    results: 'Exam Results',
    feedback: 'Evaluation Remarks',
    insights: 'AI Analytics',
    messages: 'Parent Messages',
    activities: 'Activities',
    gallery: 'School Gallery',
    gatepass: 'Class Gate Pass',
  };

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '20px 16px' }}>
      {/* Compact Light-Mode Contextual Header */}
      <div className="tech-card" style={{
        padding: '16px 20px',
        marginBottom: '20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#6550D9', background: '#EEEBFC', padding: '2px 8px', borderRadius: '6px' }}>
              Grade {grade}-{section}
            </span>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>
              {user?.school_name || 'Technula EduFlow'}
            </span>
          </div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, letterSpacing: '-0.02em', margin: 0, color: 'var(--text-primary)' }}>
            {sectionTitles[activeSubTab] || 'Teacher Workspace'}
          </h2>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setShowChatDrawer(true)}
            className="btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '6px 12px' }}
          >
            <MessageSquare size={14} /> Messages
          </button>
          <span className="pill" style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', fontSize: '11.5px', fontWeight: 700 }}>
            ● Live Sync Connected
          </span>
        </div>
      </div>

      {/* ══════════════════════════════════════════
          PWA TAB 0: TEACHER WORKSPACE OVERVIEW
      ══════════════════════════════════════════ */}
      {activeSubTab === 'workspace' && (
        <div className="tech-card" style={{ padding: '24px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>
                Welcome, {user?.full_name || 'Educator'}
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
                Active Class Context: Grade {grade}-{section} • {authorizedAttendanceClasses.length} Class Teacher Assignment(s)
              </p>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
            {[
              { id: 'schedule', title: "Today's Schedule", desc: 'View daily periods & class timetable' },
              { id: 'attendance', title: 'Daily Attendance', desc: 'Mark present, absent & late status' },
              { id: 'marks', title: 'Gradebook & Marks', desc: 'Enter & review subject exam scores' },
              { id: 'insights', title: 'AI Analytics', desc: 'Class & subject performance insights' },
            ].map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => setActiveSubTab(card.id)}
                className="tech-card"
                style={{
                  padding: '16px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  border: '1px solid var(--border-color)',
                  background: '#F8FAFC',
                }}
              >
                <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>{card.title}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{card.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          PWA TAB 1: ATTENDANCE
      ══════════════════════════════════════════ */}
      {activeSubTab === 'attendance' && (
        <div>
          {!loadingAuthorizedClasses && authorizedAttendanceClasses.length === 0 ? (
            <div className="tech-card" style={{ padding: '32px', textAlign: 'center', marginBottom: '20px' }}>
              <ShieldAlert size={36} color="#ef4444" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '6px' }}>
                No Daily Attendance Class Assigned
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '460px', margin: '0 auto' }}>
                You do not currently have an active Class Teacher assignment for daily attendance. Subject teacher assignments do not grant class-wide daily attendance permissions.
              </p>
            </div>
          ) : (
          <>
          {attendanceError && (
            <div style={{ padding: '12px 16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', color: '#b91c1c', fontSize: '13px', fontWeight: 600, marginBottom: '14px' }}>
              {attendanceError}
            </div>
          )}
          {/* Controls Bar */}
          <div className="tech-card" style={{
            padding: '16px 20px',
            marginBottom: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '14px',
          }}>
            {authorizedAttendanceClasses.length > 0 && (
              <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', paddingBottom: '10px', borderBottom: '1px solid #f1f5f9', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)' }}>
                  Authorized Classes:
                </span>
                {authorizedAttendanceClasses.map((ac, idx) => {
                  const isSelected = ac.grade === grade && ac.section === section;
                  return (
                    <button
                      key={`${ac.grade}-${ac.section}-${idx}`}
                      type="button"
                      onClick={() => { setGrade(ac.grade); setSection(ac.section); }}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '6px',
                        border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                        background: isSelected ? 'rgba(99, 91, 255, 0.08)' : '#fff',
                        color: isSelected ? 'var(--primary)' : 'var(--text-primary)',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                      }}
                    >
                      <span>Class {ac.grade}-{ac.section}</span>
                      <span style={{
                        fontSize: '10px',
                        background: isSelected ? 'var(--primary)' : '#f1f5f9',
                        color: isSelected ? '#fff' : 'var(--text-secondary)',
                        padding: '1px 5px',
                        borderRadius: '4px',
                      }}>
                        {attendanceSchoolWide ? 'School Admin' : 'Class Teacher'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '3px' }}>
                  CLASS / GRADE
                </label>
                <select
                  value={grade}
                  onChange={(e) => {
                    const nextGrade = e.target.value;
                    setGrade(nextGrade);
                    const matchingSections = authorizedAttendanceClasses.filter((c) => c.grade === nextGrade).map((c) => c.section);
                    if (matchingSections.length > 0 && !matchingSections.includes(section)) {
                      setSection(matchingSections[0]);
                    }
                  }}
                  className="form-input"
                  style={{ width: '110px', height: '36px', fontSize: '13px', fontWeight: 700 }}
                >
                  {[...new Set(authorizedAttendanceClasses.map((c) => c.grade))].map(g => (
                    <option key={g} value={g}>Grade {g}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '3px' }}>
                  SECTION
                </label>
                <select
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="form-input"
                  style={{ width: '80px', height: '36px', fontSize: '13px', fontWeight: 700 }}
                >
                  {[...new Set(authorizedAttendanceClasses.filter((c) => c.grade === grade).map((c) => c.section))].map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '3px' }}>
                  SESSION DATE
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="form-input"
                  style={{ width: '150px', height: '36px', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                <span className="pill pill-emerald" style={{ fontSize: '12px' }}>
                  ✓ {presentCount} Present
                </span>
                <span className="pill pill-rose" style={{ fontSize: '12px' }}>
                  ✗ {absentCount} Absent
                </span>
                {lateCount > 0 && (
                  <span className="pill pill-amber" style={{ fontSize: '12px' }}>
                    ⏱ {lateCount} Late
                  </span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleCarryForwardYesterday}
                className="btn-secondary"
                style={{ fontSize: '12.5px', padding: '7px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                title="Pre-fill roster with statuses from the most recent prior session"
              >
                <RefreshCw size={13} /> Carry Forward Yesterday
              </button>
              <button
                type="button"
                onClick={() => setQuickFlipMode(prev => !prev)}
                className="btn-secondary"
                style={{
                  fontSize: '12.5px',
                  padding: '7px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: quickFlipMode ? 'var(--primary)' : undefined,
                  color: quickFlipMode ? '#ffffff' : undefined,
                  border: quickFlipMode ? '1px solid var(--primary)' : undefined,
                }}
                title="Enable 1-tap touch flip between Present and Absent"
              >
                <CheckCircle2 size={13} /> Quick-Flip Mode {quickFlipMode ? '(ON)' : ''}
              </button>
              <button
                onClick={handleMarkAllPresent}
                className="btn-secondary"
                style={{ fontSize: '12.5px', padding: '7px 12px' }}
              >
                Mark All Present
              </button>
              <button
                onClick={handleSaveAttendance}
                disabled={savingAtt}
                className="btn-primary"
                style={{ fontSize: '12.5px', padding: '7px 16px' }}
              >
                <Save size={14} />
                {savingAtt ? 'Saving...' : 'Sync Attendance'}
              </button>
            </div>
          </div>

          {templateMsg && (
            <div style={{
              background: 'rgba(99, 102, 241, 0.12)',
              color: 'var(--primary)',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              padding: '10px 16px',
              borderRadius: '8px',
              marginBottom: '16px',
              fontSize: '13px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <RefreshCw size={15} /> {templateMsg}
            </div>
          )}

          {saveSuccess && (
            <div style={{
              background: 'var(--accent-emerald-light)',
              color: 'var(--accent-emerald)',
              padding: '12px 18px',
              borderRadius: '10px',
              marginBottom: '20px',
              fontSize: '14px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <CheckCircle2 size={18} /> Attendance synced successfully! Live WhatsApp alerts dispatched to absentees' parents.
            </div>
          )}

          {/* Touch Roster */}
          <div className="tech-card" style={{ padding: '16px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {roster.map((s, idx) => {
                const isPresent = s.status === 'Present';
                const isAbsent = s.status === 'Absent';
                const isLate = s.status === 'Late';

                return (
                  <div
                    key={s.student_id}
                    onClick={() => {
                      if (quickFlipMode) {
                        handleStatusChange(s.student_id, isPresent ? 'Absent' : 'Present');
                      }
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 16px',
                      background: isAbsent ? '#fef2f2' : (isLate ? '#fffbeb' : '#ffffff'),
                      border: `1px solid ${isAbsent ? '#fecaca' : (isLate ? '#fde68a' : '#e2e8f0')}`,
                      borderRadius: '10px',
                      flexWrap: 'wrap',
                      gap: '10px',
                      cursor: quickFlipMode ? 'pointer' : 'default',
                      userSelect: quickFlipMode ? 'none' : 'auto',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <span style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: '#f1f5f9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '13px',
                        fontWeight: 700,
                        color: 'var(--text-secondary)'
                      }}>
                        {s.roll_no || idx + 1}
                      </span>
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '15px' }}>
                          {s.name}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {s.admission_no} • Grade 10-A
                        </div>
                      </div>
                    </div>

                    {/* Quick 3-State Toggle */}
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => handleStatusChange(s.student_id, 'Present')}
                        style={{
                          border: 'none',
                          background: isPresent ? 'var(--accent-emerald)' : '#f1f5f9',
                          color: isPresent ? '#ffffff' : 'var(--text-secondary)',
                          padding: '7px 14px',
                          borderRadius: '8px',
                          fontWeight: 700,
                          fontSize: '13px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Check size={14} /> Present
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStatusChange(s.student_id, 'Absent')}
                        style={{
                          border: 'none',
                          background: isAbsent ? 'var(--accent-rose)' : '#f1f5f9',
                          color: isAbsent ? '#ffffff' : 'var(--text-secondary)',
                          padding: '7px 14px',
                          borderRadius: '8px',
                          fontWeight: 700,
                          fontSize: '13px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <X size={14} /> Absent
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStatusChange(s.student_id, 'Late')}
                        style={{
                          border: 'none',
                          background: isLate ? 'var(--accent-amber)' : '#f1f5f9',
                          color: isLate ? '#ffffff' : 'var(--text-secondary)',
                          padding: '7px 12px',
                          borderRadius: '8px',
                          fontWeight: 700,
                          fontSize: '13px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Clock size={14} /> Late
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          </>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════
          PWA TAB 2: MARKS MATRIX
      ══════════════════════════════════════════ */}
      {activeSubTab === 'marks' && (
        <div className="tech-card" style={{ padding: '24px' }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
            flexWrap: 'wrap',
            gap: '14px',
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                  Class {grade}-{section} • Enter Marks
                </h3>
                {matrixData.authorization_role && (
                  <span className="pill pill-primary" style={{ fontSize: '11px' }}>
                    {matrixData.authorization_role === 'ClassTeacher' ? 'Class Teacher (All Subjects)' : (matrixData.authorization_role === 'SubjectTeacher' ? 'Subject Teacher' : matrixData.authorization_role)}
                  </span>
                )}
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', margin: '4px 0 0' }}>
                Save draft marks (Pending / Entered / Absent / Exempted) and submit completed subjects for approval.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              {authorizedMarksScope.length > 0 && (
                <select
                  value={`${grade}::${section}`}
                  onChange={(e) => {
                    const [g, s] = e.target.value.split('::');
                    setGrade(g);
                    setSection(s);
                  }}
                  className="form-input"
                  style={{ height: '38px', fontSize: '13px', fontWeight: 600 }}
                  title="My Classes"
                >
                  {Array.from(new Map(authorizedMarksScope.map(a => [`${a.grade}::${a.section}`, a])).values()).map(a => (
                    <option key={`${a.grade}-${a.section}`} value={`${a.grade}::${a.section}`}>
                      Class {a.grade}-{a.section} ({a.role_type === 'ClassTeacher' ? 'Class Teacher' : 'Subject'})
                    </option>
                  ))}
                </select>
              )}

              <select
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className="form-input"
                style={{ height: '38px', fontSize: '13px', fontWeight: 600 }}
                title="My Examinations"
              >
                {exams.map(ex => (
                  <option key={ex.id} value={ex.id}>{ex.name} ({ex.academic_year || ex.term})</option>
                ))}
              </select>

              <button
                onClick={loadMarksMatrix}
                className="btn-secondary"
                style={{ fontSize: '13px', padding: '9px 12px' }}
                title="Refresh latest marks"
              >
                Refresh
              </button>

              <button
                type="button"
                onClick={() => {
                  const rows = [['admission_no', 'roll_no', 'student_name', 'subject_code', 'subject_name', 'marks_obtained', 'remarks']];
                  (matrixData.roster || []).forEach((st) => {
                    (matrixData.subjects || []).forEach((sub) => {
                      const m = st.marks?.[sub.id] || {};
                      if ((m.entry_status || '').toUpperCase() === 'NOT_APPLICABLE') return;
                      const score = m.entry_status === 'ABSENT' ? 'AB' : (m.entry_status === 'EXEMPTED' ? 'EX' : (m.obtained ?? ''));
                      rows.push([
                        st.admission_no || '',
                        st.roll_no ?? '',
                        `"${String(st.name || '').replace(/"/g, '""')}"`,
                        sub.code || '',
                        `"${String(sub.name || '').replace(/"/g, '""')}"`,
                        score,
                        `"${String(m.remarks || '').replace(/"/g, '""')}"`,
                      ]);
                    });
                  });
                  const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `marks_${grade}_${section}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="btn-secondary"
                style={{ fontSize: '13px', padding: '9px 12px' }}
                title="Download CSV template for this class"
              >
                CSV Template
              </button>

              <label
                className="btn-secondary"
                style={{ fontSize: '13px', padding: '9px 12px', cursor: 'pointer', margin: 0 }}
                title="Upload CSV or Excel (.xlsx) marks sheet"
              >
                Upload CSV/Excel
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  style={{ display: 'none' }}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file || !selectedExamId) return;
                    try {
                      setSavingMarks(true);
                      const fd = new FormData();
                      fd.append('exam_id', selectedExamId);
                      fd.append('grade', grade);
                      fd.append('section', section);
                      if (matrixData.subjects?.length === 1) {
                        fd.append('subject_id', matrixData.subjects[0].id);
                      }
                      fd.append('file', file);
                      const res = await api.importMarksSheet(fd);
                      await loadMarksMatrix();
                      alert(`Imported ${res.saved_count} mark record(s).${res.skipped_count ? ` (${res.skipped_count} row(s) skipped)` : ''}`);
                    } catch (err) {
                      alert(err.message || 'Failed to import marks file');
                    } finally {
                      setSavingMarks(false);
                    }
                  }}
                />
              </label>

              <button
                onClick={handleSaveMarksMatrix}
                disabled={savingMarks}
                className="btn-primary"
                style={{ fontSize: '13px', padding: '9px 18px' }}
              >
                <Save size={15} />
                {savingMarks ? 'Saving...' : 'Save Draft'}
              </button>

              {['ClassTeacher', 'Admin'].includes(matrixData.authorization_role) && matrixData.subjects?.some(s => s.paper_id && !['SUBMITTED', 'APPROVED', 'PUBLISHED'].includes(s.paper_status)) && (
                <button
                  onClick={handleSubmitClassReady}
                  className="btn-secondary"
                  style={{ fontSize: '13px', padding: '9px 14px' }}
                >
                  Submit Ready Subjects
                </button>
              )}
            </div>
          </div>

          {matrixData.subjects?.some(s => s.paper_id) && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
              {matrixData.subjects.filter(s => s.paper_id).map(sub => (
                <div key={sub.paper_id} style={{
                  padding: '8px 12px', borderRadius: '8px', border: '1px solid #e2e8f0',
                  background: sub.paper_status === 'RETURNED' ? '#fef2f2' : '#f8fafc',
                  fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px'
                }}>
                  <span style={{ fontWeight: 700 }}>{sub.name}</span>
                  <span className="pill pill-primary" style={{ fontSize: '10px' }}>{sub.paper_status}</span>
                  {sub.return_reason && <span style={{ color: '#b91c1c' }}>({sub.return_reason})</span>}
                  {!['SUBMITTED', 'APPROVED', 'PUBLISHED'].includes(sub.paper_status) && (
                    <button
                      onClick={() => handleSubmitPaperForReview(sub.paper_id, sub.name)}
                      className="btn-secondary"
                      style={{ padding: '3px 8px', fontSize: '11px' }}
                    >
                      Submit for Review
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {marksSuccess && (
            <div style={{
              background: 'var(--accent-emerald-light)',
              color: 'var(--accent-emerald)',
              padding: '12px 18px',
              borderRadius: '10px',
              marginBottom: '20px',
              fontSize: '14px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <CheckCircle2 size={18} /> Marks draft saved! Submit paper for Admin verification when complete.
            </div>
          )}

          {/* Marks Table */}
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '5%' }}>Roll</th>
                  <th style={{ width: '20%' }}>Student Name</th>
                  {matrixData.subjects.map(sub => (
                    <th key={sub.id} style={{ textAlign: 'center', minWidth: '130px' }}>
                      {sub.name.split(' ')[0]} <span style={{ fontWeight: 400, fontSize: '11px' }}>/{sub.max_marks || 100}</span>
                    </th>
                  ))}
                  <th style={{ width: '10%', textAlign: 'center' }}>Total %</th>
                </tr>
              </thead>
              <tbody>
                {matrixData.roster.map((st) => {
                  let totalObt = 0;
                  let totalMax = 0;
                  let enteredCnt = 0;
                  matrixData.subjects.forEach(sub => {
                    const m = st.marks?.[sub.id];
                    const es = (m?.entry_status || 'PENDING').toUpperCase();
                    if (m && es === 'ENTERED' && m.obtained !== null && m.obtained !== undefined) {
                      enteredCnt += 1;
                      totalObt += parseFloat(m.obtained) || 0;
                      totalMax += parseFloat(m.max_marks || m.max || sub.max_marks) || 100;
                    }
                  });
                  const overallPct = (enteredCnt > 0 && totalMax > 0) ? (totalObt / totalMax * 100).toFixed(1) : null;

                  return (
                    <tr key={st.student_id}>
                      <td style={{ fontWeight: 700, color: 'var(--text-muted)' }}>
                        #{st.roll_no}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '14px' }}>
                          {st.name}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {st.admission_no}
                        </div>
                      </td>

                      {matrixData.subjects.map(sub => {
                        const maxM = sub.max_marks || 100;
                        const m = st.marks?.[sub.id] || { obtained: null, max_marks: maxM, entry_status: 'PENDING' };
                        const es = (m.entry_status || 'PENDING').toUpperCase();
                        const locked = ['APPROVED', 'PUBLISHED'].includes((sub.paper_status || '').toUpperCase());
                        if (es === 'NOT_APPLICABLE') {
                          return (
                            <td key={sub.id} style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '11.5px' }}>
                              Not Applicable
                            </td>
                          );
                        }
                        const isAbsent = es === 'ABSENT';
                        const isExempt = es === 'EXEMPTED';
                        return (
                          <td key={sub.id} style={{ textAlign: 'center' }}>
                            <div style={{ display: 'flex', gap: '5px', justifyContent: 'center', alignItems: 'center' }}>
                              {isAbsent ? (
                                <span className="pill pill-rose" style={{ fontSize: '11px', fontWeight: 700, minWidth: '64px', justifyContent: 'center' }}>
                                  Absent
                                </span>
                              ) : isExempt ? (
                                <span className="pill pill-amber" style={{ fontSize: '11px', fontWeight: 700, minWidth: '64px', justifyContent: 'center' }}>
                                  Exempt
                                </span>
                              ) : (
                                <input
                                  type="number"
                                  min="0"
                                  max={maxM}
                                  disabled={locked}
                                  placeholder="Pending"
                                  value={m.obtained ?? ''}
                                  onChange={(e) => handleScoreChange(st.student_id, sub.id, e.target.value, maxM)}
                                  className="form-input"
                                  style={{
                                    width: '74px',
                                    textAlign: 'center',
                                    padding: '5px 6px',
                                    fontSize: '13px',
                                    fontWeight: 700,
                                  }}
                                />
                              )}
                              {!locked && (
                                <button
                                  type="button"
                                  title={isAbsent ? 'Clear Absent (set Pending)' : 'Mark Absent'}
                                  onClick={() => handleEntryStatusChange(st.student_id, sub.id, isAbsent ? 'PENDING' : 'ABSENT')}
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
                            {m.updated_by_name && (
                              <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                                By {m.updated_by_name}
                              </div>
                            )}
                          </td>
                        );
                      })}

                      <td style={{ textAlign: 'center' }}>
                        {overallPct !== null ? (
                          <span
                            className={`pill ${parseFloat(overallPct) >= 75 ? 'pill-emerald' : (parseFloat(overallPct) >= 50 ? 'pill-primary' : 'pill-rose')}`}
                            style={{ fontWeight: 800 }}
                          >
                            {overallPct}%
                          </span>
                        ) : (
                          <span className="pill" style={{ background: '#fef3c7', color: '#92400e', fontWeight: 700 }}>
                            Pending
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          PWA TAB: EXAM RESULTS (ALL STUDENTS)
      ══════════════════════════════════════════ */}
      {activeSubTab === 'results' && (
        <div className="tech-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                  Examination Results
                </h3>
                {resultsExamMeta && (
                  <span className={`pill ${resultsExamMeta.is_published ? 'pill-emerald' : 'pill-amber'}`} style={{ fontSize: '11px' }}>
                    {resultsExamMeta.is_published ? 'Published' : (resultsExamMeta.lifecycle_status || 'In Progress')}
                  </span>
                )}
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', margin: '4px 0 0' }}>
                View results for all students across classes or filter by class and section.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className="form-input"
                style={{ height: '38px', fontSize: '13px', fontWeight: 600 }}
              >
                {exams.map(ex => (
                  <option key={ex.id} value={ex.id}>{ex.name} ({ex.academic_year || ex.term})</option>
                ))}
              </select>

              <select
                value={resultsGradeFilter}
                onChange={(e) => setResultsGradeFilter(e.target.value)}
                className="form-input"
                style={{ height: '38px', fontSize: '13px', width: '130px' }}
              >
                <option value="">All Classes</option>
                {(resultsExamMeta?.applicable_grades || []).map(g => (
                  <option key={g} value={g}>Class {g}</option>
                ))}
              </select>

              <select
                value={resultsSectionFilter}
                onChange={(e) => setResultsSectionFilter(e.target.value)}
                className="form-input"
                style={{ height: '38px', fontSize: '13px', width: '130px' }}
              >
                <option value="">All Sections</option>
                {(resultsExamMeta?.applicable_sections || []).map(s => (
                  <option key={s} value={s}>Section {s}</option>
                ))}
              </select>

              <button
                type="button"
                onClick={loadExamResults}
                className="btn-secondary"
                style={{ fontSize: '13px', padding: '8px 14px' }}
              >
                Refresh
              </button>
            </div>
          </div>

          {loadingResults ? (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading student results...</div>
          ) : resultsData.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No exam created or student results found for this class/section.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="tech-table">
                <thead>
                  <tr>
                    <th>Roll</th>
                    <th>Student</th>
                    <th>Class</th>
                    <th style={{ textAlign: 'center' }}>Score</th>
                    <th style={{ textAlign: 'center' }}>Percentage</th>
                    <th style={{ textAlign: 'center' }}>Grade</th>
                    <th style={{ textAlign: 'center' }}>Status</th>
                    <th style={{ textAlign: 'right' }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {resultsData.map((r) => {
                    const isExpanded = expandedResultId === r.student_id;
                    return (
                      <React.Fragment key={r.student_id}>
                        <tr>
                          <td style={{ fontWeight: 700, color: 'var(--text-muted)' }}>#{r.roll_no || '-'}</td>
                          <td>
                            <div style={{ fontWeight: 700 }}>{r.name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{r.admission_no}</div>
                          </td>
                          <td>{r.grade}-{r.section}</td>
                          <td style={{ textAlign: 'center', fontWeight: 700 }}>
                            {r.total_obtained !== null && r.total_obtained !== undefined ? `${r.total_obtained} / ${r.total_max}` : 'Pending'}
                          </td>
                          <td style={{ textAlign: 'center', fontWeight: 700 }}>
                            {r.percentage !== null && r.percentage !== undefined ? `${r.percentage}%` : '-'}
                          </td>
                          <td style={{ textAlign: 'center', fontWeight: 700 }}>{r.grade_letter}</td>
                          <td style={{ textAlign: 'center' }}>
                            <span className={`pill ${r.result_status === 'PASS' ? 'pill-emerald' : r.result_status === 'FAIL' ? 'pill-rose' : 'pill-amber'}`}>
                              {r.result_status}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ fontSize: '11px', padding: '4px 10px' }}
                                onClick={() => setExpandedResultId(isExpanded ? null : r.student_id)}
                              >
                                {isExpanded ? 'Hide' : 'Subjects'}
                              </button>
                              {onOpenReportCard && (
                                <button
                                  type="button"
                                  className="btn-secondary"
                                  style={{ fontSize: '11px', padding: '4px 10px' }}
                                  onClick={() => onOpenReportCard(r.student_id, r.name, selectedExamId)}
                                >
                                  Report Card
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr>
                            <td colSpan={8} style={{ background: '#f8fafc', padding: '12px 16px' }}>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                {(r.subjects || []).map((sub) => (
                                  <div
                                    key={sub.subject_id}
                                    style={{
                                      padding: '6px 10px',
                                      borderRadius: '8px',
                                      background: '#fff',
                                      border: '1px solid #e2e8f0',
                                      fontSize: '12px',
                                    }}
                                  >
                                    <strong>{sub.subject_name}:</strong>{' '}
                                    {sub.entry_status === 'ENTERED'
                                      ? `${sub.marks_obtained}/${sub.max_marks} (${sub.grade_letter})`
                                      : sub.entry_status}
                                  </div>
                                ))}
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
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════
          PWA TAB 3: AI REMARKS SYNTHESIZER
      ══════════════════════════════════════════ */}
      {activeSubTab === 'feedback' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          {/* Student Selector */}
          <div className="tech-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                Select Student for Evaluation
              </h3>
              <select
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className="form-input"
                style={{ height: '32px', fontSize: '12px' }}
              >
                {exams.map(ex => (
                  <option key={ex.id} value={ex.id}>{ex.name}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {roster.map((s) => {
                const isSelected = selectedStudent?.student_id === s.student_id;
                return (
                  <div
                    key={s.student_id}
                    onClick={() => handleSelectStudentForFeedback(s)}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '10px',
                      background: isSelected ? 'var(--primary-light)' : '#ffffff',
                      border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border-subtle)'}`,
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      transition: 'all 0.15s',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '14px' }}>
                        {s.name}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        Roll #{s.roll_no} • {s.admission_no}
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenReportCard(s.student_id, s.name);
                      }}
                      className="btn-secondary"
                      style={{ padding: '5px 8px', fontSize: '12px', gap: '4px' }}
                    >
                      <FileText size={13} color="var(--primary)" /> Card
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* AI Feedback Form */}
          <div className="tech-card" style={{ padding: '24px' }}>
            {selectedStudent ? (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      Report Card Remarks for {selectedStudent.name}
                    </h3>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Grade 10-A • Formal Academic Record</p>
                  </div>

                  <button
                    onClick={handleSynthesizeAiRemarks}
                    disabled={generatingAi}
                    className="btn-secondary"
                    style={{ borderColor: 'var(--primary-border)', color: 'var(--primary)', fontWeight: 700, fontSize: '12px' }}
                  >
                    <Sparkles size={14} className={generatingAi ? 'animate-spin' : ''} />
                    {generatingAi ? 'Generating...' : 'Auto-Generate Remarks'}
                  </button>
                </div>

                {/* Authorized Student Progress Analytics */}
                <div style={{ marginBottom: '18px' }}>
                  <StudentProgressAnalytics studentId={selectedStudent.student_id} />
                </div>

                {feedbackSuccess && (
                  <div style={{
                    background: 'var(--accent-emerald-light)',
                    color: 'var(--accent-emerald)',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    marginBottom: '16px',
                    fontSize: '13px',
                    fontWeight: 700,
                  }}>
                    ✓ Remarks saved and synced to Report Card!
                  </div>
                )}

                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Key Strengths
                  </label>
                  <input
                    type="text"
                    value={strengths}
                    onChange={(e) => setStrengths(e.target.value)}
                    className="form-input"
                    placeholder="e.g. Conceptual Clarity, Math Problem Solving"
                  />
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Areas for Growth
                  </label>
                  <input
                    type="text"
                    value={needsWork}
                    onChange={(e) => setNeedsWork(e.target.value)}
                    className="form-input"
                    placeholder="e.g. Descriptive writing speed, Regular attendance"
                  />
                </div>

                <div style={{ marginBottom: '18px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Teacher Narrative Evaluation
                  </label>
                  <textarea
                    rows={4}
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    className="form-input"
                    placeholder="Constructive evaluation notes that will appear on the final report card..."
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    onClick={() => onOpenReportCard(selectedStudent.student_id, selectedStudent.name)}
                    className="btn-secondary"
                    style={{ fontSize: '13px' }}
                  >
                    <FileText size={15} /> Preview Report Card
                  </button>

                  <button
                    onClick={handleSaveFeedback}
                    disabled={savingFeedback}
                    className="btn-primary"
                    style={{ fontSize: '13px' }}
                  >
                    <Save size={15} />
                    {savingFeedback ? 'Saving...' : 'Save & Sync Remarks'}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
                <MessageSquare size={36} style={{ margin: '0 auto 12px auto', opacity: 0.4 }} />
                <h4 style={{ color: 'var(--text-primary)', marginBottom: '6px' }}>No Student Selected</h4>
                <p style={{ fontSize: '13px' }}>Click on a student from the left roster to edit evaluation remarks.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          PWA TAB: CLASS DIARY (Feature 7)
      ══════════════════════════════════════════ */}
      {activeSubTab === 'diary' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1fr) 1.5fr', gap: '20px' }}>
          {/* Create Entry Form */}
          <div className="tech-card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Edit3 size={18} color="var(--primary)" /> Log Student Diary Remark
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '18px' }}>
              Record official observations, appreciations, and concerns visible to parents.
            </p>

            {diarySuccess && (
              <div style={{
                background: 'var(--accent-emerald-light)',
                color: 'var(--accent-emerald)',
                padding: '10px 14px',
                borderRadius: '8px',
                marginBottom: '16px',
                fontSize: '13px',
                fontWeight: 700,
              }}>
                ✓ {diarySuccess}
              </div>
            )}

            <form onSubmit={handleCreateDiaryEntry}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  SELECT STUDENT
                </label>
                <select
                  value={selectedDiaryStudentId}
                  onChange={(e) => setSelectedDiaryStudentId(e.target.value)}
                  className="form-input"
                  required
                >
                  <option value="">-- Choose Student ({roster.length} in class) --</option>
                  {roster.map(s => (
                    <option key={s.student_id} value={s.student_id}>
                      {s.roll_no ? `#${s.roll_no} ` : ''}{s.name} ({s.admission_no})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  CATEGORY
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {[
                    { id: 'APPRECIATION', label: '🌟 Appreciation', color: '#10b981', bg: '#ecfdf5' },
                    { id: 'NEEDS_ATTENTION', label: '⚠️ Needs Attention', color: '#ef4444', bg: '#fef2f2' },
                    { id: 'ACADEMIC', label: '📚 Academic', color: '#3b82f6', bg: '#eff6ff' },
                    { id: 'HEALTH', label: '🏥 Health', color: '#8b5cf6', bg: '#f5f3ff' },
                    { id: 'DISCIPLINE', label: '📋 Discipline', color: '#f59e0b', bg: '#fffbeb' },
                  ].map(cat => {
                    const isSel = diaryCategory === cat.id;
                    return (
                      <button
                        type="button"
                        key={cat.id}
                        onClick={() => setDiaryCategory(cat.id)}
                        style={{
                          padding: '5px 11px',
                          borderRadius: '16px',
                          border: `1.5px solid ${isSel ? cat.color : '#e2e8f0'}`,
                          background: isSel ? cat.bg : '#ffffff',
                          color: isSel ? cat.color : 'var(--text-secondary)',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s',
                        }}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  TITLE / SUBJECT (OPTIONAL)
                </label>
                <input
                  type="text"
                  value={diaryTitle}
                  onChange={(e) => setDiaryTitle(e.target.value)}
                  className="form-input"
                  placeholder="e.g. Outstanding Science Project, Incomplete Notes"
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  REMARK & OBSERVATION *
                </label>
                <textarea
                  value={diaryRemark}
                  onChange={(e) => setDiaryRemark(e.target.value)}
                  className="form-input"
                  rows={4}
                  placeholder="Describe your observation, recommendation, or note for the parent..."
                  required
                />
              </div>

              <div style={{ marginBottom: '18px', background: '#f8fafc', padding: '10px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  <input
                    type="checkbox"
                    checked={diaryActionRequired}
                    onChange={(e) => setDiaryActionRequired(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                  />
                  <span>Requires Parent Acknowledgement & Instant WhatsApp Alert</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={savingDiary}
                className="btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <Save size={15} />
                {savingDiary ? 'Publishing Entry...' : 'Publish Diary Entry'}
              </button>
            </form>
          </div>

          {/* Diary Feed */}
          <div className="tech-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Class Diary Feed — Grade {grade}-{section}
                </h3>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {diaryEntries.length} remarks published this term
                </p>
              </div>
              <button
                type="button"
                onClick={loadClassDiary}
                className="btn-secondary"
                style={{ padding: '6px 12px', fontSize: '12px' }}
              >
                <RefreshCw size={13} className={loadingDiary ? 'animate-spin' : ''} /> Refresh
              </button>
            </div>

            {loadingDiary ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Loading diary entries...</div>
            ) : diaryEntries.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                <Edit3 size={32} style={{ opacity: 0.3, margin: '0 auto 8px' }} />
                <p style={{ fontSize: '13px' }}>No diary remarks recorded yet for Grade {grade}-{section}. Use the form on the left to publish remarks.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '550px', overflowY: 'auto' }}>
                {diaryEntries.map(entry => {
                  const catColors = {
                    APPRECIATION: { color: '#10b981', bg: '#ecfdf5', label: '🌟 Appreciation' },
                    NEEDS_ATTENTION: { color: '#ef4444', bg: '#fef2f2', label: '⚠️ Needs Attention' },
                    ACADEMIC: { color: '#3b82f6', bg: '#eff6ff', label: '📚 Academic' },
                    HEALTH: { color: '#8b5cf6', bg: '#f5f3ff', label: '🏥 Health' },
                    DISCIPLINE: { color: '#f59e0b', bg: '#fffbeb', label: '📋 Discipline' },
                  };
                  const cInfo = catColors[entry.category] || catColors.APPRECIATION;

                  return (
                    <div
                      key={entry.id}
                      style={{
                        padding: '14px 16px',
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '10px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-primary)' }}>
                            {entry.student_name}
                          </span>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            (Roll #{entry.roll_no})
                          </span>
                          <span style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '12px',
                            background: cInfo.bg,
                            color: cInfo.color,
                          }}>
                            {cInfo.label}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            📅 {entry.entry_date}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteDiary(entry.id)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#ef4444',
                              cursor: 'pointer',
                              fontSize: '12px',
                              padding: '2px 6px',
                            }}
                            title="Delete entry"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </div>

                      {entry.title && (
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {entry.title}
                        </div>
                      )}

                      <div style={{ fontSize: '13px', color: '#334155', lineHeight: 1.5 }}>
                        {entry.remark}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                        <span>Logged by: <strong>{entry.teacher_name}</strong></span>
                        {entry.action_required ? (
                          entry.acknowledged_by_parent ? (
                            <span style={{ color: '#10b981', fontWeight: 700 }}>✓ Acknowledged by Parent</span>
                          ) : (
                            <span style={{ color: '#f59e0b', fontWeight: 700 }}>⏳ Awaiting Parent Acknowledgment</span>
                          )
                        ) : (
                          <span style={{ color: '#64748b' }}>Informational Note</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          PWA TAB: CLASS INSIGHTS (Feature 8)
      ══════════════════════════════════════════ */}
      {activeSubTab === 'insights' && (
        <TeacherAnalyticsDashboard
          data={aiPerformance}
          loading={loadingInsights}
          viewMode={insightsViewMode}
          setViewMode={setInsightsViewMode}
          academicYear={insightsAcademicYear}
          setAcademicYear={setInsightsAcademicYear}
          grade={grade}
          setGrade={setGrade}
          section={section}
          setSection={setSection}
          selectedExamId={selectedExamId}
          setSelectedExamId={setSelectedExamId}
          selectedSubjectId={insightsSubjectId}
          setSelectedSubjectId={setInsightsSubjectId}
          onRefresh={loadClassInsights}
          onOpenDetailedMarks={({ grade: g, section: sec, examId }) => {
            if (g) setGrade(g);
            if (sec) setSection(sec);
            if (examId) setSelectedExamId(examId);
            setActiveSubTab('marks');
          }}
        />
      )}
      {/* ══════════════════════════════════════════
          PWA TAB: CLASS DATESHEET
      ══════════════════════════════════════════ */}
      {activeSubTab === 'datesheet' && (
        <TeacherDatesheet schoolId={schoolId} user={user} grade={grade} section={section} />
      )}

      {/* ══════════════════════════════════════════
          PWA TAB: ACTIVITIES TIMELINE
      ══════════════════════════════════════════ */}
      {activeSubTab === 'activities' && (
        <TeacherActivities schoolId={schoolId} user={user} grade={grade} section={section} />
      )}

      {/* ══════════════════════════════════════════
          PWA TAB: PHOTO GALLERY
      ══════════════════════════════════════════ */}
      {activeSubTab === 'gallery' && (
        <TeacherGallery schoolId={schoolId} user={user} />
      )}

      {/* ══════════════════════════════════════════
          PWA TAB: CLASS GATE PASS MONITOR
      ══════════════════════════════════════════ */}
      {activeSubTab === 'gatepass' && (
        <TeacherGatePass schoolId={schoolId} user={user} grade={grade} section={section} />
      )}

      {/* ══════════════════════════════════════════
          PWA TAB 4: TODAY'S CLASS SCHEDULE
      ══════════════════════════════════════════ */}
      {activeSubTab === 'schedule' && (
        <TeacherSchedule
          schoolId={schoolId}
          grade={grade}
          section={section}
          user={user}
          onSelectLecture={(g, s, tab) => {
            setGrade(g);
            setSection(s);
            if (tab) setActiveSubTab(tab);
          }}
        />
      )}


      {/* ══════════════════════════════════════════
          PWA TAB 5: HOMEWORK DIARY
      ══════════════════════════════════════════ */}
      {activeSubTab === 'homework' && (
        <TeacherHomework schoolId={schoolId} user={user} grade={grade} section={section} />
      )}

      {/* ══════════════════════════════════════════
          PWA TAB 6: STUDENT LEAVE REQUESTS
      ══════════════════════════════════════════ */}
      {activeSubTab === 'leaves' && (
        <LeaveManager schoolId={schoolId} />
      )}

      {/* ══════════════════════════════════════════
          PWA TAB 7: PARENT MESSAGING
      ══════════════════════════════════════════ */}
      {activeSubTab === 'messages' && (
        <div className="tech-card" style={{ padding: '32px', textAlign: 'center' }}>
          <MessageSquare size={44} color="var(--primary)" style={{ marginBottom: '12px' }} />
          <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
            Parent-Teacher Direct Messages
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '500px', margin: '0 auto 16px' }}>
            Communicate with parents of students in your class. Send announcements, upload homework sheets, voice notes, and photos.
          </p>
          <button
            onClick={() => setShowChatDrawer(true)}
            className="btn-primary"
            style={{ margin: '0 auto' }}
          >
            <MessageSquare size={16} /> Launch Conversations Drawer
          </button>
        </div>
      )}

      {/* Slide-out Chat Drawer */}
      {(showChatDrawer || activeSubTab === 'messages') && (
        <ChatDrawer
          user={user}
          onClose={() => {
            setShowChatDrawer(false);
            if (activeSubTab === 'messages') setActiveSubTab('attendance');
          }}
        />
      )}
    </div>
  );
}
