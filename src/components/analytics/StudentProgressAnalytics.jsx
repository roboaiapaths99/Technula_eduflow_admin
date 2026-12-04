import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { TrendingUp, TrendingDown, Minus, Calendar, Sparkles, BarChart3, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { api } from '../../api';
import TrendLine from './TrendLine';

export default function StudentProgressAnalytics({ studentId, defaultAcademicYear = '' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showDetailed, setShowDetailed] = useState(false);

  // Detailed modal filters
  const [academicYear, setAcademicYear] = useState(defaultAcademicYear);
  const [termFilter, setTermFilter] = useState('ALL');
  const [examFilter, setExamFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadAnalytics = async (filters = {}) => {
    if (!studentId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.getStudentProgressAnalytics(studentId, filters);
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load student progress analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setData(null);
    loadAnalytics({
      academic_year: academicYear || undefined,
      term: termFilter !== 'ALL' ? termFilter : undefined,
      exam_id: examFilter !== 'ALL' ? examFilter : undefined,
      subject_id: subjectFilter !== 'ALL' ? subjectFilter : undefined,
      start_date: startDate || undefined,
      end_date: endDate || undefined,
    });
  }, [studentId, academicYear, termFilter, examFilter, subjectFilter, startDate, endDate]);

  if (!studentId) return null;

  if (loading && !data) {
    return (
      <div style={{ padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-muted)' }}>
        Loading Academic &amp; Attendance Progress Analytics...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div style={{ padding: '14px', background: '#fef2f2', borderRadius: '12px', border: '1px solid #fecaca', fontSize: '12.5px', color: '#991b1b', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <AlertCircle size={15} /> {error}
      </div>
    );
  }

  if (!data) return null;

  const acad = data.academic || {};
  const att = data.attendance || {};
  const ai = data.ai_insights || {};

  const renderTrendPill = (delta, trendStr) => {
    if (delta == null) return <span className="pill" style={{ fontSize: '11px', background: '#f1f5f9', color: '#475569' }}>Baseline</span>;
    if (delta > 0) {
      return (
        <span className="pill" style={{ fontSize: '11px', background: '#dcfce7', color: '#166534', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
          <TrendingUp size={12} /> +{delta.toFixed(1)}% {trendStr === 'improving' ? 'Improving' : ''}
        </span>
      );
    }
    if (delta < 0) {
      return (
        <span className="pill" style={{ fontSize: '11px', background: '#fee2e2', color: '#991b1b', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
          <TrendingDown size={12} /> {delta.toFixed(1)}% {trendStr === 'declining' ? 'Declining' : ''}
        </span>
      );
    }
    return (
      <span className="pill" style={{ fontSize: '11px', background: '#f1f5f9', color: '#475569', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
        <Minus size={12} /> Stable (0.0%)
      </span>
    );
  };

  const uniqueTerms = [...new Set((acad.exam_history || []).map((e) => e.term).filter(Boolean))];
  const uniqueExams = (acad.exam_history || []).map((e) => ({ id: e.exam_id, name: e.exam_name }));
  const uniqueSubjects = (acad.subject_comparison || []).map((s) => ({ id: s.subject_id, name: s.subject }));

  return (
    <>
      {/* 2 Responsive Analytics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
        {/* Card 1: Academic Progress */}
        <div style={{ padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '13.5px', color: 'var(--text-primary)' }}>
              <BarChart3 size={16} color="var(--primary)" /> Academic Progress
            </div>
            {renderTrendPill(acad.delta_percentage, acad.trend)}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div>
              <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--primary)' }}>
                {acad.latest_percentage != null ? `${acad.latest_percentage}%` : '—'}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                {acad.latest_exam_name ? `Latest: ${acad.latest_exam_name} (Grade ${acad.latest_grade})` : 'No completed exams yet'}
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: '11.5px' }}>
              <div style={{ color: '#166534' }}>
                <strong>Strongest:</strong> {(acad.strongest_subjects || []).map((s) => s.subject).join(', ') || '—'}
              </div>
              <div style={{ color: '#b45309', marginTop: '2px' }}>
                <strong>Needs Support:</strong> {(acad.weakest_subjects || []).map((s) => s.subject).join(', ') || 'None'}
              </div>
            </div>
          </div>

          <div style={{ background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', padding: '6px' }}>
            <TrendLine data={acad.line_graph || []} height={135} color="#4f46e5" ySuffix="%" />
          </div>
        </div>

        {/* Card 2: Attendance Progress */}
        <div style={{ padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '13.5px', color: 'var(--text-primary)' }}>
              <Calendar size={16} color="#059669" /> Attendance Progress
            </div>
            {renderTrendPill(att.delta_percentage, null)}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div>
              <div style={{ fontSize: '26px', fontWeight: 800, color: att.low_attendance_flag ? '#dc2626' : '#059669' }}>
                {att.latest_percentage != null ? `${att.latest_percentage}%` : '—'}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                Period: {att.period_label}
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
              <div><strong>{att.present_days || 0}</strong> Present • <strong>{att.absent_days || 0}</strong> Absent</div>
              <div><strong>{att.working_days || 0}</strong> Eligible Working Days</div>
            </div>
          </div>

          {(att.low_attendance_flag || (att.consecutive_absence_streak || 0) >= 3) && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {att.low_attendance_flag && (
                <span className="pill" style={{ background: '#fef2f2', color: '#991b1b', fontSize: '10.5px', fontWeight: 700 }}>
                  Low Attendance (&lt;75%)
                </span>
              )}
              {(att.consecutive_absence_streak || 0) >= 3 && (
                <span className="pill" style={{ background: '#fffbeb', color: '#92400e', fontSize: '10.5px', fontWeight: 700 }}>
                  {att.consecutive_absence_streak} Consecutive Absences
                </span>
              )}
            </div>
          )}

          {/* Month-wise Attendance Bar Graph */}
          <div style={{ background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', padding: '10px', minHeight: '135px', display: 'flex', alignItems: 'flex-end', gap: '8px', overflowX: 'auto' }}>
            {(att.monthly_trend || []).length === 0 ? (
              <div style={{ width: '100%', textAlign: 'center', alignSelf: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
                No monthly attendance records yet.
              </div>
            ) : (
              att.monthly_trend.map((m) => (
                <div key={m.month} style={{ flex: '1 0 44px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '10.5px', fontWeight: 700, color: m.percentage < 75 ? '#dc2626' : '#059669' }}>{m.percentage}%</span>
                  <div style={{ width: '24px', height: '78px', background: '#f1f5f9', borderRadius: '6px', display: 'flex', alignItems: 'flex-end', overflow: 'hidden' }}>
                    <div style={{ width: '100%', height: `${Math.max(4, m.percentage)}%`, background: m.percentage < 75 ? '#ef4444' : '#10b981', borderRadius: '6px' }} />
                  </div>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{m.label.split(' ')[0]}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* AI Student Progress Summary + View Detailed Analytics CTA */}
      <div style={{ padding: '14px 16px', background: 'linear-gradient(135deg, #eef2ff 0%, #f8fafc 100%)', borderRadius: '12px', border: '1px solid #c7d2fe', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ flex: '1 1 380px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 800, color: '#3730a3', marginBottom: '4px' }}>
            <Sparkles size={14} /> AI Student Progress Summary
          </div>
          <p style={{ margin: 0, fontSize: '12.5px', color: '#1e293b', lineHeight: 1.5 }}>
            {ai.summary || 'Progress summary will appear as examination and attendance records are added.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowDetailed(true)}
          className="btn-primary"
          style={{ fontSize: '12.5px', padding: '8px 14px', whiteSpace: 'nowrap' }}
        >
          View Detailed Analytics
        </button>
      </div>

      {/* Detailed Student Analytics Modal (Portaled above Dossier modal) */}
      {showDetailed && createPortal(
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setShowDetailed(false); }}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.65)', zIndex: 10050, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '18px' }}
        >
          <div style={{ background: '#fff', borderRadius: '14px', width: '100%', maxWidth: '1060px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 24px 48px rgba(0,0,0,0.25)' }}>
            {/* Modal Header */}
            <div style={{ flexShrink: 0, padding: '16px 22px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>
                  Detailed Student Analytics — {data.student?.name} ({data.student?.admission_no})
                </h4>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Class {data.student?.grade}-{data.student?.section} • Session {data.academic_year}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowDetailed(false)}
                className="btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 12px', fontSize: '12px', cursor: 'pointer' }}
              >
                <X size={16} /> Back to Dossier
              </button>
            </div>

            {/* Filters Bar */}
            <div style={{ padding: '12px 22px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
              <input type="text" placeholder="Year (e.g. 2026-27)" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="input-field" style={{ width: '130px', fontSize: '12px' }} />
              <select value={termFilter} onChange={(e) => setTermFilter(e.target.value)} className="input-field" style={{ width: 'auto', fontSize: '12px' }}>
                <option value="ALL">All Terms</option>
                {uniqueTerms.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={examFilter} onChange={(e) => setExamFilter(e.target.value)} className="input-field" style={{ width: 'auto', fontSize: '12px' }}>
                <option value="ALL">All Examinations</option>
                {uniqueExams.map((ex) => <option key={ex.id} value={ex.id}>{ex.name}</option>)}
              </select>
              <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="input-field" style={{ width: 'auto', fontSize: '12px' }}>
                <option value="ALL">All Subjects</option>
                {uniqueSubjects.map((sb) => <option key={sb.id} value={sb.id}>{sb.name}</option>)}
              </select>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-field" style={{ width: 'auto', fontSize: '12px' }} title="Attendance from" />
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-field" style={{ width: 'auto', fontSize: '12px' }} title="Attendance to" />
            </div>

            {/* Modal Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* AI Strengths, Support & Recommendations */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
                <div style={{ padding: '14px', background: '#f0fdf4', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
                  <strong style={{ fontSize: '12.5px', color: '#166534' }}>Strengths</strong>
                  <div style={{ fontSize: '12.5px', marginTop: '6px' }}>
                    {(ai.strengths || []).length > 0 ? ai.strengths.join(', ') : 'Building baseline across subjects.'}
                  </div>
                </div>
                <div style={{ padding: '14px', background: '#fffbeb', borderRadius: '10px', border: '1px solid #fde68a' }}>
                  <strong style={{ fontSize: '12.5px', color: '#92400e' }}>Areas Requiring Support</strong>
                  <div style={{ fontSize: '12.5px', marginTop: '6px' }}>
                    {(ai.areas_requiring_support || []).length > 0 ? ai.areas_requiring_support.join(', ') : 'No critical subject gaps flagged.'}
                  </div>
                </div>
                <div style={{ padding: '14px', background: '#eff6ff', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
                  <strong style={{ fontSize: '12.5px', color: '#1e40af' }}>Recommended Actions</strong>
                  <ul style={{ margin: '6px 0 0 16px', padding: 0, fontSize: '12px' }}>
                    {(ai.recommendations || []).map((rec, i) => <li key={i}>{rec}</li>)}
                  </ul>
                </div>
              </div>

              {/* Supporting Insights */}
              {(ai.insights || []).length > 0 && (
                <div className="tech-card" style={{ padding: '14px' }}>
                  <strong style={{ fontSize: '13px', display: 'block', marginBottom: '8px' }}>Combined Performance &amp; Attendance Insights</strong>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {ai.insights.map((ins, i) => (
                      <div key={i} style={{ fontSize: '12.5px', display: 'flex', alignItems: 'center', gap: '6px', color: ins.type === 'attention' ? '#991b1b' : '#1e293b' }}>
                        <CheckCircle2 size={14} color={ins.type === 'attention' ? '#dc2626' : '#16a34a'} />
                        <span>{ins.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Examination-wise Marks Table */}
              <div>
                <h5 style={{ margin: '0 0 10px 0', fontSize: '14px', fontWeight: 800 }}>Examination-wise Performance</h5>
                {(acad.exam_history || []).length === 0 ? (
                  <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>No examination records for selected filters.</div>
                ) : (
                  <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <table className="data-table" style={{ fontSize: '12.5px' }}>
                      <thead>
                        <tr>
                          <th>Examination</th>
                          <th>Term</th>
                          <th>Date</th>
                          <th>Obtained / Max</th>
                          <th>Normalized %</th>
                          <th>Grade</th>
                          <th>Result</th>
                        </tr>
                      </thead>
                      <tbody>
                        {acad.exam_history.map((ex) => (
                          <tr key={ex.exam_id}>
                            <td style={{ fontWeight: 700 }}>{ex.exam_name}</td>
                            <td>{ex.term}</td>
                            <td>{ex.date}</td>
                            <td>{ex.obtained != null ? `${ex.obtained} / ${ex.max_marks}` : 'Pending'}</td>
                            <td style={{ fontWeight: 700 }}>{ex.percentage != null ? `${ex.percentage}%` : '—'}</td>
                            <td>{ex.grade}</td>
                            <td>
                              <span className="pill" style={{ fontSize: '10.5px', background: ex.result === 'PASS' ? '#dcfce7' : (ex.result === 'PENDING' ? '#f1f5f9' : '#fee2e2'), color: ex.result === 'PASS' ? '#166534' : (ex.result === 'PENDING' ? '#475569' : '#991b1b') }}>
                                {ex.result}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Subject-wise Comparison */}
              <div>
                <h5 style={{ margin: '0 0 10px 0', fontSize: '14px', fontWeight: 800 }}>Subject-wise Comparison Across Examinations</h5>
                {(acad.subject_comparison || []).length === 0 ? (
                  <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>No subject marks available.</div>
                ) : (
                  <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <table className="data-table" style={{ fontSize: '12.5px' }}>
                      <thead>
                        <tr>
                          <th>Subject</th>
                          <th>Latest %</th>
                          <th>Previous %</th>
                          <th>Change</th>
                          <th>Average %</th>
                        </tr>
                      </thead>
                      <tbody>
                        {acad.subject_comparison.map((sb) => (
                          <tr key={sb.subject_id}>
                            <td style={{ fontWeight: 700 }}>{sb.subject}</td>
                            <td>{sb.latest_percentage}%</td>
                            <td>{sb.previous_percentage != null ? `${sb.previous_percentage}%` : '—'}</td>
                            <td style={{ fontWeight: 700, color: sb.delta > 0 ? '#16a34a' : (sb.delta < 0 ? '#dc2626' : '#64748b') }}>
                              {sb.delta != null ? `${sb.delta > 0 ? '+' : ''}${sb.delta}%` : '—'}
                            </td>
                            <td>{sb.average_percentage}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Attendance Monthly Breakdown */}
              <div>
                <h5 style={{ margin: '0 0 10px 0', fontSize: '14px', fontWeight: 800 }}>
                  Monthly Attendance Breakdown (Present: {att.present_days} • Absent: {att.absent_days} • Leave: {att.leave_days} • Working Days: {att.working_days})
                </h5>
                {(att.monthly_trend || []).length === 0 ? (
                  <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>No attendance records for selected date range.</div>
                ) : (
                  <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <table className="data-table" style={{ fontSize: '12.5px' }}>
                      <thead>
                        <tr>
                          <th>Month</th>
                          <th>Present</th>
                          <th>Absent</th>
                          <th>Leave / Excused</th>
                          <th>Working Days</th>
                          <th>Attendance %</th>
                        </tr>
                      </thead>
                      <tbody>
                        {att.monthly_trend.map((m) => (
                          <tr key={m.month}>
                            <td style={{ fontWeight: 700 }}>{m.label}</td>
                            <td style={{ color: '#16a34a', fontWeight: 600 }}>{m.present}</td>
                            <td style={{ color: '#dc2626', fontWeight: 600 }}>{m.absent}</td>
                            <td>{m.leave}</td>
                            <td>{m.working_days}</td>
                            <td style={{ fontWeight: 800, color: m.percentage < 75 ? '#dc2626' : '#059669' }}>{m.percentage}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
