import React, { useState, useEffect } from 'react';
import { api } from '../../api';
import {
  AlertTriangle, ShieldAlert, CheckCircle2, Clock, Sparkles,
  Filter, Check, TrendingDown, ArrowRight, User, BookOpen, AlertCircle
} from 'lucide-react';

export default function RiskCenter({ user }) {
  const schoolId = user?.school_id;
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [filterSeverity, setFilterSeverity] = useState('CRITICAL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentDetails, setStudentDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Intervention modal
  const [showInterventionModal, setShowInterventionModal] = useState(false);
  const [interventionAction, setInterventionAction] = useState('');
  const [interventionType, setInterventionType] = useState('REMEDIAL_TUTORING');
  const [savingIntervention, setSavingIntervention] = useState(false);

  const loadRiskData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getRiskPredictionSchool(schoolId);
      setData(res);
      const list = res.students || [];
      const firstCritical = list.find((s) => s.severity === 'CRITICAL') || list.find((s) => s.severity !== 'SAFE') || null;
      setSelectedStudent(firstCritical);
    } catch (e) {
      console.error('Failed to load risk prediction data:', e);
      setError(e.message || 'Failed to load risk prediction data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (schoolId) loadRiskData();
  }, [schoolId]);

  const loadStudentRiskDetails = async (stId) => {
    setLoadingDetails(true);
    try {
      const res = await api.getRiskPredictionStudent(stId);
      setStudentDetails(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingDetails(false);
    }
  };

  useEffect(() => {
    if (selectedStudent) {
      loadStudentRiskDetails(selectedStudent.student_id);
    }
  }, [selectedStudent]);

  const handleSaveIntervention = async () => {
    if (!selectedStudent || !interventionAction.trim()) return;
    setSavingIntervention(true);
    try {
      await api.logRiskIntervention({
        student_id: selectedStudent.student_id,
        intervention_type: interventionType,
        action_taken: interventionAction.trim(),
        notes: `Intervention initiated for ${selectedStudent.name}`,
      });
      alert('Intervention logged and student success team notified!');
      setShowInterventionModal(false);
      setInterventionAction('');
      loadRiskData();
    } catch (e) {
      alert(e.message || 'Failed to record intervention');
    } finally {
      setSavingIntervention(false);
    }
  };

  const studentsList = (data?.students || []).filter((s) => s.severity !== 'SAFE');
  const filteredStudents = studentsList.filter((s) => {
    const matchesSeverity = filterSeverity === 'ALL' || s.severity === filterSeverity;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (s.name || '').toLowerCase().includes(q) ||
      (s.admission_no || '').toLowerCase().includes(q) ||
      `${s.grade || ''}-${s.section || ''}`.toLowerCase().includes(q);
    return matchesSeverity && matchesSearch;
  });
  const summary = data?.severity_summary || { CRITICAL: 0, HIGH: 0, MEDIUM: 0, SAFE: 0 };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '32px 20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="pill pill-rose">Student Progress & Health Engine</span>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Longitudinal Drop & Attendance Predictor</span>
          </div>
          <h2 style={{ fontSize: '26px', fontWeight: 900, marginTop: '6px', color: 'var(--text-primary)' }}>
            Student Risk & Early Intervention Center
          </h2>
        </div>

        <button
          onClick={loadRiskData}
          className="btn-secondary"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <Sparkles size={16} color="var(--primary)" /> Refresh Health Analysis
        </button>
      </div>

      {/* KPI Heatmap Summary Bar */}
      {error && (
        <div style={{ marginBottom: '18px', padding: '12px 16px', borderRadius: '10px', background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '13px', fontWeight: 600 }}>
          {error}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div className="kpi-card" style={{ borderTop: '4px solid #ef4444' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#dc2626', letterSpacing: '0.05em' }}>
              CRITICAL RISK
            </span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldAlert size={16} color="#dc2626" />
            </div>
          </div>
          <div style={{ fontSize: '26px', fontWeight: 900, marginTop: '8px', color: '#0f172a', letterSpacing: '-0.02em' }}>
            {summary.CRITICAL} <span style={{ fontSize: '14px', fontWeight: 600, color: '#64748b' }}>Students</span>
          </div>
          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
            Score &lt; 50% or Attendance &lt; 75%
          </div>
        </div>

        <div className="kpi-card" style={{ borderTop: '4px solid #f59e0b' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#d97706', letterSpacing: '0.05em' }}>
              HIGH VULNERABILITY
            </span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertTriangle size={16} color="#d97706" />
            </div>
          </div>
          <div style={{ fontSize: '26px', fontWeight: 900, marginTop: '8px', color: '#0f172a', letterSpacing: '-0.02em' }}>
            {summary.HIGH} <span style={{ fontSize: '14px', fontWeight: 600, color: '#64748b' }}>Students</span>
          </div>
          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
            Negative velocity &gt; 10% dip
          </div>
        </div>

        <div className="kpi-card" style={{ borderTop: '4px solid #3b82f6' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#2563eb', letterSpacing: '0.05em' }}>
              MODERATE ATTENTION
            </span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertCircle size={16} color="#2563eb" />
            </div>
          </div>
            <div style={{ fontSize: '26px', fontWeight: 900, marginTop: '8px', color: '#0f172a', letterSpacing: '-0.02em' }}>
            {summary.MEDIUM} <span style={{ fontSize: '14px', fontWeight: 600, color: '#64748b' }}>Students</span>
          </div>
          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
            Single subject warning flags
          </div>
        </div>
      </div>

      {/* Main Grid: Student List on Left, AI Remediation Profile on Right */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '24px' }}>
        {/* Left Column: Filterable Student Matrix */}
        <div className="tech-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              Students Requiring Support ({filteredStudents.length})
            </h3>

            {/* Severity Filter */}
            <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
              {['CRITICAL', 'HIGH', 'MEDIUM', 'ALL'].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setFilterSeverity(lvl)}
                  className={`filter-pill ${filterSeverity === lvl ? 'active' : ''}`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by student name, admission no, or class..."
            className="input-field"
            style={{ width: '100%', marginBottom: '12px', fontSize: '12px', padding: '8px 12px' }}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '550px', overflowY: 'auto' }}>
            {filteredStudents.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                No students match this severity level.
              </div>
            ) : (
              filteredStudents.map((st) => {
                const isSelected = selectedStudent?.student_id === st.student_id;
                let badgeClass = 'pill-emerald';
                if (st.severity === 'CRITICAL') badgeClass = 'pill-rose';
                else if (st.severity === 'HIGH') badgeClass = 'pill-amber';
                else if (st.severity === 'MEDIUM') badgeClass = 'pill-indigo';

                return (
                  <div
                    key={st.student_id}
                    onClick={() => setSelectedStudent(st)}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '8px',
                      border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                      background: isSelected ? 'var(--primary-light)' : '#ffffff',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-primary)' }}>
                        {st.name}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        Class {st.grade}-{st.section} • {st.admission_no}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <span className={`pill ${badgeClass}`} style={{ fontSize: '10px' }}>
                        {st.severity} ({st.risk_score} pts)
                      </span>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Att: {st.attendance_pct}% | Avg: {st.latest_academic_avg}%
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Deep-Dive AI Remediation & Intervention Plan */}
        <div className="tech-card" style={{ padding: '24px' }}>
          {selectedStudent ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text-primary)' }}>
                    {selectedStudent.name}
                  </h3>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Class {selectedStudent.grade}-{selectedStudent.section} • Admission No: {selectedStudent.admission_no}
                  </div>
                </div>

                <button
                  onClick={() => setShowInterventionModal(true)}
                  className="btn-primary"
                  style={{ fontSize: '12px', padding: '8px 14px' }}
                >
                  + Log Action Plan
                </button>
              </div>

              {/* Trajectory KPI Strip */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>ATTENDANCE</div>
                  <div style={{ fontSize: '20px', fontWeight: 900, color: selectedStudent.attendance_pct >= 75 ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
                    {selectedStudent.attendance_pct}%
                  </div>
                </div>

                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>LATEST AVERAGE</div>
                  <div style={{ fontSize: '20px', fontWeight: 900, color: 'var(--primary)' }}>
                    {selectedStudent.latest_academic_avg}%
                  </div>
                </div>

                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>EXAM VELOCITY</div>
                  <div style={{ fontSize: '20px', fontWeight: 900, color: selectedStudent.trend_velocity >= 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
                    {selectedStudent.trend_velocity > 0 ? `+${selectedStudent.trend_velocity}%` : `${selectedStudent.trend_velocity}%`}
                  </div>
                </div>
              </div>

              {/* Identified Risk Factors */}
              <div style={{ marginBottom: '16px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <AlertTriangle size={15} color="var(--accent-rose)" /> Detected Warning Indicators
                </h4>
                {selectedStudent.risk_factors && selectedStudent.risk_factors.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {selectedStudent.risk_factors.map((rf, idx) => (
                      <div key={idx} style={{ background: '#FFF1F2', borderLeft: '3px solid var(--accent-rose)', padding: '8px 12px', fontSize: '12px', color: '#9F1239', borderRadius: '4px' }}>
                        {rf}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '12px', color: 'var(--accent-emerald)', background: '#ECFDF5', padding: '8px 12px', borderRadius: '4px' }}>
                    ✓ No negative risk anomalies detected. Consistent performance.
                  </div>
                )}
              </div>

              {/* Weak Subjects Drilldown */}
              {selectedStudent.weak_subjects && selectedStudent.weak_subjects.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                  <h4 style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
                    Subjects Requiring Focus
                  </h4>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {selectedStudent.weak_subjects.map((ws, idx) => {
                      const isCrit = ws.severity === 'CRITICAL';
                      return (
                        <div key={idx} style={{
                          background: isCrit ? '#FEE2E2' : '#FEF3C7',
                          border: `1px solid ${isCrit ? '#FECACA' : '#FDE68A'}`,
                          padding: '5px 10px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: 700,
                          color: isCrit ? '#991B1B' : '#92400E',
                        }}>
                          {ws.subject}: {ws.average_score}%
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Pedagogical Remediation Recommendations */}
              <div>
                <h4 style={{ fontSize: '13px', fontWeight: 800, color: 'var(--primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={15} color="var(--primary)" /> Pedagogical Action Plan
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {(selectedStudent.recommendations || []).slice(0, 3).map((rec, idx) => (
                    <div key={idx} style={{ background: 'var(--primary-light)', borderRadius: '6px', padding: '10px 14px', border: '1px solid var(--primary-border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 800, color: 'var(--primary)' }}>
                        <span>{rec.type.replace('_', ' ')}</span>
                        <span>{rec.timeline}</span>
                      </div>
                      <p style={{ fontSize: '12px', color: 'var(--text-primary)', marginTop: '4px', lineHeight: 1.5 }}>
                        {rec.action}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
              Select a student to inspect progress analytics and recommended action plans.
            </div>
          )}
        </div>
      </div>

      {/* Log Action Plan Modal */}
      {showInterventionModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
          <div style={{ background: '#ffffff', borderRadius: '12px', width: '100%', maxWidth: '480px', padding: '24px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 900, marginBottom: '6px' }}>
              Log Intervention for {selectedStudent?.name}
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Document teacher action or counseling scheduled to support this student.
            </p>

            <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
              Intervention Category
            </label>
            <select
              value={interventionType}
              onChange={(e) => setInterventionType(e.target.value)}
              className="tech-input"
              style={{ width: '100%', marginBottom: '14px' }}
            >
              <option value="REMEDIAL_TUTORING">Remedial Concept Reinforcement</option>
              <option value="PARENT_COUNSELING">Parent-Teacher Meeting / Counseling</option>
              <option value="ATTENDANCE_WARNING">Formal Attendance Notice</option>
              <option value="PEER_STUDY_GROUP">Peer Study Buddy Assignment</option>
            </select>

            <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
              Action Description & Schedule
            </label>
            <textarea
              value={interventionAction}
              onChange={(e) => setInterventionAction(e.target.value)}
              placeholder="e.g. Scheduled daily 30-min problem solving session in Mathematics after school..."
              className="tech-input"
              style={{ width: '100%', height: '90px', marginBottom: '20px', resize: 'vertical' }}
            />

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setShowInterventionModal(false)}
                className="btn-secondary"
                style={{ flex: 1 }}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveIntervention}
                disabled={savingIntervention}
                className="btn-primary"
                style={{ flex: 2 }}
              >
                {savingIntervention ? 'Saving...' : 'Record Action Plan →'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
