import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Sparkles, RefreshCw, ChevronDown, ChevronUp, TrendingUp, TrendingDown,
  Users, AlertCircle, Award, BookOpen, ArrowRight, X, Calendar, CheckCircle2,
} from 'lucide-react';
import SmoothAreaChart from '../analytics/SmoothAreaChart';
import StudentProgressAnalytics from '../analytics/StudentProgressAnalytics';

export default function TeacherAnalyticsDashboard({
  data,
  loading,
  viewMode,
  setViewMode,
  academicYear,
  setAcademicYear,
  grade,
  setGrade,
  section,
  setSection,
  selectedExamId,
  setSelectedExamId,
  selectedSubjectId,
  setSelectedSubjectId,
  onRefresh,
  onOpenDetailedMarks,
}) {
  const [showMoreStats, setShowMoreStats] = useState(false);
  const [highlightTab, setHighlightTab] = useState('needing_support');
  const [showAllStudents, setShowAllStudents] = useState(false);
  const [dossierStudent, setDossierStudent] = useState(null);

  const filterOpts = data?.filter_options || {};
  const academicYears = filterOpts.academic_years || [];
  const classes = filterOpts.classes || [];
  const examsList = filterOpts.exams || [];
  const subjectsList = filterOpts.subjects || [];

  const summary = data?.selected_class_summary || null;
  const examTrend = data?.exam_trend || [];
  const attendanceTrend = data?.attendance_trend || [];
  const highlights = data?.student_highlights || {};
  const aiInsights = data?.ai_insights || {};
  const subjectwiseAll = data?.subjectwise || [];

  const activeSubjectObj =
    viewMode === 'subjectwise' && selectedSubjectId
      ? subjectwiseAll.find((s) => String(s.subject_id) === String(selectedSubjectId)) || subjectwiseAll[0] || null
      : viewMode === 'subjectwise'
        ? subjectwiseAll[0] || null
        : null;

  const hasResults = viewMode === 'subjectwise'
    ? Boolean(activeSubjectObj)
    : Boolean(summary?.has_results);

  const avgDisplay = viewMode === 'subjectwise'
    ? (activeSubjectObj ? `${activeSubjectObj.overall_avg_pct}%` : 'No Results Available')
    : (summary?.has_results && summary?.average_pct != null ? `${summary.average_pct}%` : 'No Results Available');

  const totalStudentsDisplay = viewMode === 'subjectwise'
    ? (activeSubjectObj ? activeSubjectObj.classes.reduce((acc, c) => acc + (c.student_count || 0), 0) : (summary?.total_students ?? 0))
    : (summary?.total_students ?? 0);

  const supportCountDisplay = viewMode === 'subjectwise'
    ? (activeSubjectObj?.weak_students?.length ?? 0)
    : (summary?.at_risk_count ?? 0);

  const highlightCategories = [
    { key: 'needing_support', label: 'Needs Support', items: highlights.needing_support || [] },
    { key: 'best_performing', label: 'Top Performers', items: highlights.best_performing || [] },
    { key: 'showing_improvement', label: 'Improving', items: highlights.showing_improvement || [] },
    { key: 'attendance_concerns', label: 'Attendance <75%', items: highlights.attendance_concerns || [] },
  ];
  const currentHighlightCat = highlightCategories.find((c) => c.key === highlightTab) || highlightCategories[0];
  const visibleHighlightRows = showAllStudents ? currentHighlightCat.items : currentHighlightCat.items.slice(0, 5);

  const classSubjects = summary?.subjects || [];
  const recommendations = (aiInsights?.recommendations || []).slice(0, 3);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* 1. CLASS / SUBJECT FILTERS */}
      <div className="tech-card" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
          <div>
            <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#14243D', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={18} color="#6550D9" /> AI Class Performance Analytics
            </h3>
            <p style={{ fontSize: '12px', color: '#64748B', margin: '3px 0 0' }}>
              Focused academic &amp; attendance insights for your assigned classes and subjects
            </p>
          </div>

          <div style={{ display: 'inline-flex', background: '#F1F5F9', padding: '3px', borderRadius: '10px' }}>
            <button
              type="button"
              onClick={() => setViewMode('classwise')}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
                background: viewMode === 'classwise' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'classwise' ? '#6550D9' : '#64748B',
                boxShadow: viewMode === 'classwise' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              Class-wise
            </button>
            <button
              type="button"
              onClick={() => setViewMode('subjectwise')}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
                background: viewMode === 'subjectwise' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'subjectwise' ? '#6550D9' : '#64748B',
                boxShadow: viewMode === 'subjectwise' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              Subject-wise
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px', alignItems: 'end' }}>
          {academicYears.length > 0 && (
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748B', marginBottom: '4px' }}>Academic Year</label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="form-input"
                style={{ width: '100%', height: '36px', fontSize: '13px', fontWeight: 600 }}
              >
                {academicYears.map((ay) => (
                  <option key={ay} value={ay}>{ay}</option>
                ))}
              </select>
            </div>
          )}

          {classes.length > 0 && (
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748B', marginBottom: '4px' }}>Class &amp; Section</label>
              <select
                value={`${grade}::${section}`}
                onChange={(e) => {
                  const [g, s] = e.target.value.split('::');
                  setGrade(g);
                  setSection(s);
                }}
                className="form-input"
                style={{ width: '100%', height: '36px', fontSize: '13px', fontWeight: 600 }}
              >
                {classes.map((c) => (
                  <option key={`${c.grade}-${c.section}`} value={`${c.grade}::${c.section}`}>
                    {c.label} ({c.role})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748B', marginBottom: '4px' }}>Examination</label>
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="form-input"
              style={{ width: '100%', height: '36px', fontSize: '13px', fontWeight: 600 }}
            >
              {examsList.map((ex) => (
                <option key={ex.id} value={ex.id}>{ex.name}</option>
              ))}
            </select>
          </div>

          {subjectsList.length > 0 && (
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748B', marginBottom: '4px' }}>Subject</label>
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="form-input"
                style={{ width: '100%', height: '36px', fontSize: '13px', fontWeight: 600 }}
              >
                <option value="">All Authorized Subjects</option>
                {subjectsList.map((sub) => (
                  <option key={sub.subject_id} value={sub.subject_id}>{sub.subject_name}</option>
                ))}
              </select>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={onRefresh}
              className="btn-secondary"
              style={{ height: '36px', padding: '0 14px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px' }}
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
        </div>
      </div>

      {loading && !data ? (
        <div className="tech-card" style={{ padding: '48px', textAlign: 'center', color: '#64748B', fontWeight: 600 }}>
          Loading analytics for Class {grade}-{section}...
        </div>
      ) : (
        <>
          {/* 2. THREE PRIMARY SUMMARY CARDS */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
            <div className="tech-card" style={{ padding: '16px 18px', borderTop: `3px solid ${hasResults ? '#6550D9' : '#94A3B8'}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748B' }}>Average Performance</span>
                <Award size={16} color={hasResults ? '#6550D9' : '#94A3B8'} />
              </div>
              <div style={{ fontSize: hasResults ? '26px' : '16px', fontWeight: 800, color: hasResults ? '#14243D' : '#64748B', marginTop: '8px' }}>
                {avgDisplay}
              </div>
              <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '4px' }}>
                {hasResults
                  ? `${data?.exam_name || 'Selected Exam'} • ${summary?.class_label || `Class ${grade}-${section}`}`
                  : 'No graded marks recorded yet'}
              </div>
            </div>

            <div className="tech-card" style={{ padding: '16px 18px', borderTop: '3px solid #059669' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748B' }}>Total Students</span>
                <Users size={16} color="#059669" />
              </div>
              <div style={{ fontSize: '26px', fontWeight: 800, color: '#14243D', marginTop: '8px' }}>
                {totalStudentsDisplay}
              </div>
              <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '4px' }}>
                {summary?.graded_students_count != null
                  ? `${summary.graded_students_count} with evaluated marks`
                  : `Active in Class ${grade}-${section}`}
              </div>
            </div>

            <div className="tech-card" style={{ padding: '16px 18px', borderTop: `3px solid ${supportCountDisplay > 0 ? '#D97706' : '#059669'}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748B' }}>Students Needing Support</span>
                <AlertCircle size={16} color={supportCountDisplay > 0 ? '#D97706' : '#059669'} />
              </div>
              <div style={{ fontSize: '26px', fontWeight: 800, color: supportCountDisplay > 0 ? '#B45309' : '#059669', marginTop: '8px' }}>
                {hasResults ? supportCountDisplay : '—'}
              </div>
              <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '4px' }}>
                {hasResults ? 'Scoring below 45% or <40% in a subject' : 'Pending exam evaluation'}
              </div>
            </div>
          </div>

          {/* Expandable Additional Statistics & Benchmarks */}
          <div className="tech-card" style={{ padding: '12px 18px' }}>
            <button
              type="button"
              onClick={() => setShowMoreStats((v) => !v)}
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'pointer',
                padding: '2px 0',
                color: '#14243D',
                fontSize: '13px',
                fontWeight: 700,
              }}
            >
              <span>View Pass Rates, Mark Status &amp; Valid Benchmarks</span>
              {showMoreStats ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showMoreStats && (
              <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
                  <div style={{ background: '#F8FAFC', padding: '10px 12px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>Student Pass Rate</div>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: '#059669', marginTop: '2px' }}>
                      {summary?.pass_pct != null ? `${summary.pass_pct}%` : 'No Results'}
                    </div>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '10px 12px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>Subject-Paper Pass Rate</div>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: '#2563EB', marginTop: '2px' }}>
                      {summary?.paper_pass_pct != null ? `${summary.paper_pass_pct}%` : 'No Results'}
                    </div>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '10px 12px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>Distinction Rate (≥75%)</div>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: '#6550D9', marginTop: '2px' }}>
                      {summary?.distinction_pct != null ? `${summary.distinction_pct}%` : 'No Results'}
                    </div>
                  </div>
                  {summary?.status_counts && (
                    <div style={{ background: '#F8FAFC', padding: '10px 12px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>Mark Entries Status</div>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: '#14243D', marginTop: '4px' }}>
                        Entered: {summary.status_counts.entered} • Pending: {summary.status_counts.pending} • AB: {summary.status_counts.absent} • EX: {summary.status_counts.exempted}
                      </div>
                    </div>
                  )}
                </div>

                {summary?.section_comparison?.length >= 2 && (
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#14243D', marginBottom: '8px' }}>
                      Section Comparison (Grade {grade} — Evaluated Results Only)
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px' }}>
                      {summary.section_comparison.map((sec) => (
                        <div
                          key={sec.section}
                          style={{
                            padding: '10px 12px',
                            borderRadius: '8px',
                            background: sec.is_current ? '#EEEBFC' : '#F8FAFC',
                            border: `1px solid ${sec.is_current ? '#6550D9' : '#E2E8F0'}`,
                          }}
                        >
                          <div style={{ fontSize: '12px', fontWeight: 700, color: sec.is_current ? '#6550D9' : '#14243D' }}>
                            {sec.class_label} {sec.is_current ? '(Selected)' : ''}
                          </div>
                          <div style={{ fontSize: '17px', fontWeight: 800, color: '#14243D', marginTop: '2px' }}>
                            {sec.average_percentage}%
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3. ACADEMIC & ATTENDANCE PROGRESS GRAPHS */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
            <div className="tech-card" style={{ padding: '16px 18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: 800, color: '#14243D', margin: 0 }}>
                  Examination-wise Academic Progress
                </h4>
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#6550D9', background: '#EEEBFC', padding: '2px 8px', borderRadius: '999px' }}>
                  Class {grade}-{section}
                </span>
              </div>
              <SmoothAreaChart
                data={examTrend}
                color="#6550D9"
                emptyText="No graded examination results available yet"
              />
            </div>

            <div className="tech-card" style={{ padding: '16px 18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: 800, color: '#14243D', margin: 0 }}>
                  Month-wise Attendance Progress
                </h4>
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#059669', background: '#ECFDF5', padding: '2px 8px', borderRadius: '999px' }}>
                  Recorded Days
                </span>
              </div>
              <SmoothAreaChart
                data={attendanceTrend}
                color="#059669"
                emptyText="No attendance records available yet"
                detailFormatter={(pt) => `${pt.label}: ${pt.value}% (${pt.present_days}/${pt.working_days} student-days)`}
              />
            </div>
          </div>

          {/* 4. ORGANIZED SUBJECT PERFORMANCE */}
          <div className="tech-card" style={{ padding: '16px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
              <h4 style={{ fontSize: '14.5px', fontWeight: 800, color: '#14243D', margin: 0, display: 'flex', alignItems: 'center', gap: '7px' }}>
                <BookOpen size={16} color="#6550D9" /> Subject Performance ({summary?.class_label || `Class ${grade}-${section}`})
              </h4>
              {classSubjects.length >= 2 && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '11.5px' }}>
                  <span style={{ background: '#ECFDF5', color: '#059669', padding: '3px 9px', borderRadius: '999px', fontWeight: 700 }}>
                    Strongest: {classSubjects[0].subject_name} ({classSubjects[0].avg_pct}%)
                  </span>
                  <span style={{ background: '#FFFBEB', color: '#B45309', padding: '3px 9px', borderRadius: '999px', fontWeight: 700 }}>
                    Needs Attention: {classSubjects[classSubjects.length - 1].subject_name} ({classSubjects[classSubjects.length - 1].avg_pct}%)
                  </span>
                </div>
              )}
            </div>

            {classSubjects.length === 0 ? (
              <div style={{ padding: '22px', textAlign: 'center', color: '#64748B', fontSize: '13px', background: '#F8FAFC', borderRadius: '10px' }}>
                No Results Available for {data?.exam_name || 'the selected examination'}.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {classSubjects.map((sub) => {
                  const isSelectedSubj = String(selectedSubjectId) === String(sub.subject_id);
                  const barColor = sub.avg_pct >= 75 ? '#059669' : (sub.avg_pct >= 50 ? '#6550D9' : '#D97706');
                  return (
                    <div
                      key={sub.subject_id}
                      onClick={() => {
                        setSelectedSubjectId(isSelectedSubj ? '' : sub.subject_id);
                      }}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: `1px solid ${isSelectedSubj ? '#6550D9' : '#E2E8F0'}`,
                        background: isSelectedSubj ? '#F5F3FF' : '#FFFFFF',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#14243D' }}>{sub.subject_name}</span>
                          <span style={{ fontSize: '11px', color: '#64748B' }}>
                            Paper Pass: {sub.pass_pct}% • {sub.student_count} graded
                          </span>
                          {sub.school_avg_pct != null && (
                            <span style={{ fontSize: '11px', color: '#64748B' }}>
                              • School Avg: {sub.school_avg_pct}%
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {sub.trend_delta != null && (
                            <span style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              color: sub.trend_delta >= 0 ? '#059669' : '#C24141',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '2px',
                            }}>
                              {sub.trend_delta >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                              {sub.trend_delta >= 0 ? `+${sub.trend_delta}%` : `${sub.trend_delta}%`}
                            </span>
                          )}
                          <span style={{ fontSize: '14px', fontWeight: 800, color: barColor }}>{sub.avg_pct}%</span>
                        </div>
                      </div>
                      <div style={{ height: '6px', background: '#E2E8F0', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.min(100, Math.max(0, sub.avg_pct))}%`, height: '100%', background: barColor, borderRadius: '999px' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 5. STUDENT HIGHLIGHTS */}
          <div className="tech-card" style={{ padding: '16px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
              <h4 style={{ fontSize: '14.5px', fontWeight: 800, color: '#14243D', margin: 0 }}>
                Student Highlights
              </h4>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {highlightCategories.map((cat) => {
                  const active = highlightTab === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => {
                        setHighlightTab(cat.key);
                        setShowAllStudents(false);
                      }}
                      style={{
                        padding: '5px 10px',
                        borderRadius: '999px',
                        border: `1px solid ${active ? '#6550D9' : '#E2E8F0'}`,
                        background: active ? '#EEEBFC' : '#FFFFFF',
                        color: active ? '#6550D9' : '#64748B',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {cat.label} ({cat.items.length})
                    </button>
                  );
                })}
              </div>
            </div>

            {visibleHighlightRows.length === 0 ? (
              <div style={{ padding: '20px', textAlign: 'center', color: '#64748B', fontSize: '12.5px', background: '#F8FAFC', borderRadius: '10px' }}>
                No students in "{currentHighlightCat.label}" for the current selection.
              </div>
            ) : (
              <>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #E2E8F0', textAlign: 'left', color: '#64748B' }}>
                        <th style={{ padding: '8px 6px' }}>Roll</th>
                        <th style={{ padding: '8px 6px' }}>Student</th>
                        <th style={{ padding: '8px 6px' }}>Latest Marks</th>
                        <th style={{ padding: '8px 6px' }}>Attendance</th>
                        <th style={{ padding: '8px 6px' }}>Subjects Needing Attention</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleHighlightRows.map((st) => (
                        <tr
                          key={st.student_id}
                          onClick={() => setDossierStudent(st)}
                          style={{ borderBottom: '1px solid #F1F5F9', cursor: 'pointer' }}
                        >
                          <td style={{ padding: '9px 6px', fontWeight: 700, color: '#64748B' }}>{st.roll_no}</td>
                          <td style={{ padding: '9px 6px', fontWeight: 700, color: '#6550D9' }}>{st.student_name}</td>
                          <td style={{ padding: '9px 6px', fontWeight: 800, color: st.latest_pct != null ? (st.latest_pct < 45 ? '#C24141' : '#14243D') : '#64748B' }}>
                            {st.latest_pct != null ? `${st.latest_pct}%` : 'No Results'}
                            {st.delta_pct != null && (
                              <span style={{ marginLeft: '6px', fontSize: '11px', color: st.delta_pct >= 0 ? '#059669' : '#C24141' }}>
                                ({st.delta_pct >= 0 ? `+${st.delta_pct}%` : `${st.delta_pct}%`})
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '9px 6px', fontWeight: 700, color: st.attendance_pct != null && st.attendance_pct < 75 ? '#B45309' : '#14243D' }}>
                            {st.attendance_pct != null ? `${st.attendance_pct}%` : '—'}
                          </td>
                          <td style={{ padding: '9px 6px' }}>
                            {st.weak_subjects?.length > 0 ? (
                              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                {st.weak_subjects.map((ws, i) => (
                                  <span key={i} className="pill pill-rose" style={{ fontSize: '10.5px' }}>{ws}</span>
                                ))}
                              </div>
                            ) : (
                              <span style={{ color: '#059669', fontSize: '11.5px', fontWeight: 600 }}>On track</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {currentHighlightCat.items.length > 5 && (
                  <div style={{ marginTop: '10px', textAlign: 'right' }}>
                    <button
                      type="button"
                      onClick={() => setShowAllStudents((v) => !v)}
                      style={{ background: 'transparent', border: 'none', color: '#6550D9', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {showAllStudents ? 'Show Less' : `View All (${currentHighlightCat.items.length})`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* 6. AI TEACHING RECOMMENDATIONS (MAX 3) */}
          <div className="tech-card" style={{ padding: '16px 18px', background: '#FAF9FF', border: '1px solid #DDD6FE' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 800, color: '#25234F', marginBottom: '8px' }}>
              <Sparkles size={16} color="#6550D9" /> AI Teaching Recommendations
            </div>
            {aiInsights?.executive_summary && (
              <p style={{ fontSize: '12.5px', color: '#334155', margin: '0 0 10px', lineHeight: 1.5 }}>
                {aiInsights.executive_summary}
              </p>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {recommendations.map((rec, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '12.5px', color: '#14243D', fontWeight: 600 }}>
                  <CheckCircle2 size={14} color="#6550D9" style={{ marginTop: '2px', flexShrink: 0 }} />
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 7. VIEW DETAILED MARKS BUTTON */}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={() => onOpenDetailedMarks && onOpenDetailedMarks({
                academicYear,
                grade,
                section,
                examId: selectedExamId,
                subjectId: selectedSubjectId,
              })}
              className="btn-primary"
              style={{ padding: '11px 20px', fontSize: '13.5px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '8px' }}
            >
              View Detailed Marks <ArrowRight size={16} />
            </button>
          </div>
        </>
      )}

      {/* STUDENT DOSSIER MODAL */}
      {dossierStudent && createPortal(
        <div
          onClick={() => setDossierStudent(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#FFFFFF',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '860px',
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)',
            }}
          >
            <div style={{
              padding: '14px 20px',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#F8FAFC',
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#14243D' }}>
                  {dossierStudent.student_name} — Student Dossier
                </h3>
                <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                  Class {grade}-{section} • Roll {dossierStudent.roll_no}
                  {dossierStudent.admission_no ? ` • Adm ${dossierStudent.admission_no}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDossierStudent(null)}
                style={{ background: '#E2E8F0', border: 'none', borderRadius: '8px', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
              >
                <X size={16} color="#14243D" />
              </button>
            </div>
            <div style={{ padding: '18px 20px', overflowY: 'auto' }}>
              <StudentProgressAnalytics studentId={dossierStudent.student_id} defaultAcademicYear={academicYear} />
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
