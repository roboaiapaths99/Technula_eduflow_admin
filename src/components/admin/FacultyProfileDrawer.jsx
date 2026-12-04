import React from 'react';
import { X, User, Briefcase, Mail, Phone, BookOpen, ShieldCheck, Key, Calendar, Edit2, Plus } from 'lucide-react';

/**
 * Right-side Faculty Profile Drawer (Phase 4.4)
 * Displays Personal, Professional, Contact, Academic Assignments,
 * Class Teacher Responsibilities, Account Info, and Feature Permissions.
 */
export default function FacultyProfileDrawer({
  teacher,
  assignments = [],
  academicYear = '2025-26',
  onClose,
  onEditFaculty,
  onManageAssignments,
  onNewAssignment,
}) {
  if (!teacher) return null;

  const yearAssigns = assignments.filter(
    (a) => a.teacher_id === teacher.id && (!academicYear || (a.academic_year || '2025-26') === academicYear)
  );
  const subjectAssigns = yearAssigns.filter((a) => a.role_type === 'SubjectTeacher');
  const classAssigns = yearAssigns.filter((a) => a.role_type !== 'SubjectTeacher');

  // Group subject assignments by subject name
  const groupedSubjects = {};
  subjectAssigns.forEach((a) => {
    const key = a.subject_name || 'Subject';
    groupedSubjects[key] = groupedSubjects[key] || { byGrade: {} };
    const gKey = a.stream ? `${a.grade} (${a.stream})` : String(a.grade);
    groupedSubjects[key].byGrade[gKey] = groupedSubjects[key].byGrade[gKey] || new Set();
    groupedSubjects[key].byGrade[gKey].add(a.section);
  });

  const perms = teacher.permissions || {};
  const enabledPerms = Object.entries(perms).filter(([, v]) => Boolean(v)).map(([k]) => k.replace(/_/g, ' '));

  const sectionTitleStyle = {
    fontSize: '11px',
    fontWeight: 800,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: '8px',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  };

  const cardStyle = {
    padding: '12px 14px',
    borderRadius: '10px',
    border: '1px solid #e2e8f0',
    background: '#ffffff',
    fontSize: '12.5px',
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(15, 23, 42, 0.4)',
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
          maxWidth: '480px',
          height: '100%',
          background: '#f8fafc',
          boxShadow: '-12px 0 32px rgba(15, 23, 42, 0.14)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{ padding: '18px 22px', background: '#ffffff', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: 'rgba(99,91,255,0.12)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '16px' }}>
              {teacher.full_name?.charAt(0) || 'F'}
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                {teacher.full_name}
              </h3>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {teacher.role} • {teacher.is_active === false ? 'Inactive' : 'Active Account'}
              </div>
            </div>
          </div>
          <button onClick={onClose} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: '4px' }}>
            <X size={20} color="var(--text-muted)" />
          </button>
        </div>

        {/* Quick Actions */}
        <div style={{ padding: '10px 22px', background: '#ffffff', borderBottom: '1px solid #e2e8f0', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => onNewAssignment && onNewAssignment(teacher.id)} className="btn-primary" style={{ fontSize: '12px', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Plus size={13} /> New Assignment
          </button>
          <button type="button" onClick={() => onManageAssignments && onManageAssignments(teacher.id)} className="btn-secondary" style={{ fontSize: '12px', padding: '6px 12px' }}>
            Manage Assignments
          </button>
          <button type="button" onClick={() => onEditFaculty && onEditFaculty(teacher)} className="btn-secondary" style={{ fontSize: '12px', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Edit2 size={12} /> Edit Profile
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '18px 22px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Personal & Professional */}
          <div>
            <div style={sectionTitleStyle}><User size={12} /> Personal & Professional Information</div>
            <div style={{ ...cardStyle, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Full Name</div>
                <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{teacher.full_name}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Account Designation</div>
                <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{teacher.role}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Email Address</div>
                <div style={{ fontWeight: 600, color: 'var(--text-secondary)', wordBreak: 'break-all' }}>{teacher.email}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Mobile / Contact</div>
                <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{teacher.phone || 'Not provided'}</div>
              </div>
            </div>
          </div>

          {/* Academic Subject Assignments */}
          <div>
            <div style={sectionTitleStyle}><BookOpen size={12} /> Subject Teaching Assignments ({academicYear || 'All Years'})</div>
            <div style={cardStyle}>
              {Object.keys(groupedSubjects).length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>No subject teaching assignments for this period.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {Object.entries(groupedSubjects).map(([subjName, data]) => {
                    const clsList = Object.entries(data.byGrade)
                      .map(([g, secs]) => `${g} (${Array.from(secs).sort().join(', ')})`)
                      .join(', ');
                    return (
                      <div key={subjName} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', paddingBottom: '6px', borderBottom: '1px solid #f1f5f9' }}>
                        <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{subjName}</span>
                        <span style={{ color: 'var(--text-secondary)', textAlign: 'right' }}>{clsList}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Class Teacher & Attendance Responsibilities */}
          <div>
            <div style={sectionTitleStyle}><ShieldCheck size={12} /> Class Teacher & Attendance Responsibilities</div>
            <div style={cardStyle}>
              {classAssigns.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>No class teacher or attendance manager responsibilities assigned.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {classAssigns.map((a) => (
                    <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 700 }}>Class {a.grade}-{a.section}{a.stream ? ` (${a.stream})` : ''}</span>
                      <span className="pill pill-emerald" style={{ fontSize: '10.5px' }}>{a.role_type}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Account Info & Feature Permissions */}
          <div>
            <div style={sectionTitleStyle}><Key size={12} /> Account & Feature Permissions</div>
            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Account Status</span>
                <span style={{ fontWeight: 700, color: teacher.is_active === false ? '#dc2626' : '#059669' }}>
                  {teacher.is_active === false ? 'Inactive' : 'Active'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Password Reset Required</span>
                <span style={{ fontWeight: 600 }}>{teacher.must_reset_password ? 'Yes (First login)' : 'No'}</span>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>Granted Feature Permissions ({enabledPerms.length})</div>
                {enabledPerms.length === 0 ? (
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Default role permissions only.</span>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                    {enabledPerms.map((p) => (
                      <span key={p} style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '6px', background: '#f1f5f9', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                        {p}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
