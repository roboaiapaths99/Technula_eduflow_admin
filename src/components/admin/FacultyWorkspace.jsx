import React, { useState, useMemo } from 'react';
import {
  Users, BookOpen, Shield, Plus, Upload, Search, MoreVertical,
  Eye, Edit2, UserCheck, ChevronLeft, ChevronRight, Filter, Calendar, X,
} from 'lucide-react';
import StaffManager from './StaffManager';
import AssignmentDrawer from './AssignmentDrawer';
import FacultyProfileDrawer from './FacultyProfileDrawer';
import { api } from '../../api';

function formatCompactClasses(items) {
  const byGrade = {};
  items.forEach((a) => {
    const gKey = a.stream ? `${a.grade} (${a.stream})` : String(a.grade);
    byGrade[gKey] = byGrade[gKey] || new Set();
    byGrade[gKey].add(String(a.section));
  });
  const sortedGrades = Object.keys(byGrade).sort((a, b) => {
    const na = parseInt(a, 10);
    const nb = parseInt(b, 10);
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
    return a.localeCompare(b);
  });
  return sortedGrades.map((g) => `${g} (${Array.from(byGrade[g]).sort().join(', ')})`);
}

/**
 * Unified Faculty Management Workspace (Phase 4.4)
 * - Unified Page Header + Global Academic Year Selector + Compact Summary Bar
 * - 3 Clean Tabs: Faculty Directory | Academic Assignments | Staff & Feature Permissions
 * - FacultyProfileDrawer (View Profile) + AssignmentDrawer (Manage Assignments)
 */
export default function FacultyWorkspace({
  schoolId,
  teachers = [],
  assignments = [],
  subjects = [],
  curriculumLevels = [],
  academicYear = '2025-26',
  initialSubTab = 'directory',
  onOpenAddFaculty,
  onOpenBulkFacultyUpload,
  onOpenEditFaculty,
  onDeleteFaculty,
  onOpenBulkAssign,
  onRefresh,
  onUpgradeClick,
}) {
  const [subTab, setSubTab] = useState(initialSubTab); // 'directory' | 'assignments' | 'permissions'
  const [yearFilter, setYearFilter] = useState(academicYear || '2025-26');
  const [profileTeacherId, setProfileTeacherId] = useState(null);
  const [drawerTeacherId, setDrawerTeacherId] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);

  // Quick Assign Class Teacher modal state
  const [quickClassModal, setQuickClassModal] = useState(null); // { teacher, grade, section }
  const [quickClassSaving, setQuickClassSaving] = useState(false);
  const [quickClassError, setQuickClassError] = useState('');

  const availableClassGrades = useMemo(() => {
    const set = new Set();
    curriculumLevels.forEach((lvl) => (lvl.applicable_grades || []).forEach((g) => set.add(String(g).trim())));
    assignments.forEach((a) => { if (a.grade) set.add(String(a.grade).trim()); });
    if (set.size === 0) ['1','2','3','4','5','6','7','8','9','10','11','12'].forEach((g) => set.add(g));
    return Array.from(set).sort((a, b) => {
      const na = parseInt(a, 10);
      const nb = parseInt(b, 10);
      if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
      return a.localeCompare(b);
    });
  }, [curriculumLevels, assignments]);

  const openQuickAssignClass = (teacher) => {
    setQuickClassError('');
    setQuickClassModal({
      teacher,
      grade: availableClassGrades[0] || '10',
      section: 'A',
    });
  };

  const handleQuickAssignClassSubmit = async (e) => {
    e.preventDefault();
    if (!quickClassModal) return;
    setQuickClassError('');
    setQuickClassSaving(true);
    try {
      await api.adminAssignTeacher({
        teacher_user_id: quickClassModal.teacher.id,
        grade: quickClassModal.grade,
        section: quickClassModal.section.trim() || 'A',
        academic_year: yearFilter || academicYear || '2025-26',
        role_type: 'ClassTeacher',
        subject_id: null,
      });
      setQuickClassModal(null);
      if (onRefresh) await onRefresh();
    } catch (err) {
      setQuickClassError(err.message || 'Failed to assign class teacher');
    } finally {
      setQuickClassSaving(false);
    }
  };

  // Faculty Directory state
  const [dirSearch, setDirSearch] = useState('');
  const [dirPage, setDirPage] = useState(1);
  const DIR_PAGE_SIZE = 15;

  // Academic Assignments state
  const [assignSearch, setAssignSearch] = useState('');
  const [roleView, setRoleView] = useState('all'); // 'all' | 'SubjectTeacher' | 'ClassTeacher' | 'AttendanceManager'
  const [showFiltersPopover, setShowFiltersPopover] = useState(false);
  const [levelFilter, setLevelFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [facultyFilter, setFacultyFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [classLeadStatusFilter, setClassLeadStatusFilter] = useState('all'); // 'all' | 'assigned' | 'unassigned'
  const [expandedRowKeys, setExpandedRowKeys] = useState({});
  const [assignPage, setAssignPage] = useState(1);
  const ASSIGN_PAGE_SIZE = 15;

  const yearAssignments = useMemo(
    () => assignments.filter((a) => !yearFilter || (a.academic_year || '2025-26') === yearFilter),
    [assignments, yearFilter]
  );

  // Summary KPIs from real school data
  const summaryStats = useMemo(() => {
    const activeSubjectsCount = subjects.filter((s) => s.is_active !== false).length;
    const classTeachersCount = new Set(
      yearAssignments.filter((a) => a.role_type === 'ClassTeacher').map((a) => a.teacher_id)
    ).size;
    return {
      totalFaculty: teachers.length,
      activeSubjects: activeSubjectsCount,
      classTeachers: classTeachersCount,
    };
  }, [teachers, subjects, yearAssignments]);

  // Faculty Directory rows (profile-centric, 1 row per faculty member)
  const directoryRows = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return teachers
      .map((t) => {
        const tAssigns = yearAssignments.filter((a) => a.teacher_id === t.id);
        const subjNames = Array.from(
          new Set(tAssigns.filter((a) => a.role_type === 'SubjectTeacher' && a.subject_name).map((a) => a.subject_name))
        );
        const classLeadLabels = tAssigns
          .filter((a) => a.role_type === 'ClassTeacher')
          .map((a) => `${a.grade}-${a.section}`);
        return {
          teacher: t,
          subjectNames: subjNames,
          classLeadLabels: Array.from(new Set(classLeadLabels)),
          totalCount: tAssigns.length,
        };
      })
      .filter(({ teacher, subjectNames, classLeadLabels }) => {
        if (!q) return true;
        return (
          (teacher.full_name || '').toLowerCase().includes(q) ||
          (teacher.role || '').toLowerCase().includes(q) ||
          subjectNames.some((s) => s.toLowerCase().includes(q)) ||
          classLeadLabels.some((c) => c.toLowerCase().includes(q))
        );
      });
  }, [teachers, yearAssignments, dirSearch]);

  const dirTotalPages = Math.max(1, Math.ceil(directoryRows.length / DIR_PAGE_SIZE));
  const pagedDirectoryRows = directoryRows.slice((dirPage - 1) * DIR_PAGE_SIZE, dirPage * DIR_PAGE_SIZE);

  // Filter assignments by popover criteria
  const filteredAssignments = useMemo(() => {
    const q = assignSearch.trim().toLowerCase();
    return yearAssignments.filter((a) => {
      if (roleView !== 'all' && a.role_type !== roleView) return false;
      if (levelFilter && a.curriculum_level_id !== levelFilter) return false;
      if (subjectFilter && String(a.subject_id || '') !== subjectFilter) return false;
      if (facultyFilter && a.teacher_id !== facultyFilter) return false;
      if (classFilter && String(a.grade).toLowerCase() !== classFilter.trim().toLowerCase()) return false;
      if (sectionFilter && String(a.section).toUpperCase() !== sectionFilter.trim().toUpperCase()) return false;
      if (q) {
        const hay = `${a.subject_name || ''} ${a.teacher_name || ''} ${a.grade}-${a.section} ${a.role_type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [yearAssignments, roleView, levelFilter, subjectFilter, facultyFilter, classFilter, sectionFilter, assignSearch]);

  // Grouped Subject Teacher rows
  const groupedSubjectRows = useMemo(() => {
    const map = {};
    filteredAssignments
      .filter((a) => a.role_type === 'SubjectTeacher')
      .forEach((a) => {
        const ay = a.academic_year || '2025-26';
        const subjKey = a.subject_id || a.subject_name || 'subj';
        const groupKey = `${a.teacher_id}::${ay}::${subjKey}`;
        if (!map[groupKey]) {
          map[groupKey] = {
            key: groupKey,
            academic_year: ay,
            teacher_id: a.teacher_id,
            teacher_name: a.teacher_name,
            subject_id: a.subject_id || '',
            subject_name: a.subject_name || 'Subject',
            items: [],
          };
        }
        map[groupKey].items.push(a);
      });
    return Object.values(map)
      .map((g) => ({
        ...g,
        classTokens: formatCompactClasses(g.items),
        count: g.items.length,
      }))
      .sort((a, b) => a.subject_name.localeCompare(b.subject_name) || a.teacher_name.localeCompare(b.teacher_name));
  }, [filteredAssignments]);

  // Class Teacher rows (including optional unassigned classes from levels if requested)
  const classTeacherRows = useMemo(() => {
    const assigned = filteredAssignments
      .filter((a) => a.role_type === 'ClassTeacher')
      .map((a) => ({
        id: a.id,
        grade: a.grade,
        section: a.section,
        stream: a.stream,
        teacher_id: a.teacher_id,
        teacher_name: a.teacher_name,
        academic_year: a.academic_year || '2025-26',
        legacy_subject_name: a.subject_name || null,
        assigned: true,
      }));
    if (classLeadStatusFilter === 'assigned') return assigned;
    if (classLeadStatusFilter === 'unassigned') {
      const assignedGrades = new Set(assigned.map((r) => `${r.grade}`));
      const allGrades = curriculumLevels.flatMap((l) => l.applicable_grades || []);
      return Array.from(new Set(allGrades))
        .filter((g) => !assignedGrades.has(String(g)))
        .map((g) => ({
          id: `unassigned-${g}`,
          grade: g,
          section: '—',
          teacher_name: null,
          assigned: false,
        }));
    }
    return assigned;
  }, [filteredAssignments, classLeadStatusFilter, curriculumLevels]);

  const attendanceManagerRows = useMemo(
    () => filteredAssignments.filter((a) => a.role_type === 'AttendanceManager'),
    [filteredAssignments]
  );

  const activeFilterPills = [
    levelFilter && { key: 'level', label: `Level: ${curriculumLevels.find((l) => l.id === levelFilter)?.name || levelFilter}`, clear: () => setLevelFilter('') },
    subjectFilter && { key: 'subject', label: `Subject: ${subjects.find((s) => s.id === subjectFilter)?.name || subjectFilter}`, clear: () => setSubjectFilter('') },
    facultyFilter && { key: 'faculty', label: `Faculty: ${teachers.find((t) => t.id === facultyFilter)?.full_name || facultyFilter}`, clear: () => setFacultyFilter('') },
    classFilter && { key: 'class', label: `Class: ${classFilter}`, clear: () => setClassFilter('') },
    sectionFilter && { key: 'section', label: `Section: ${sectionFilter}`, clear: () => setSectionFilter('') },
  ].filter(Boolean);

  const clearAllFilters = () => {
    setAssignSearch('');
    setLevelFilter('');
    setSubjectFilter('');
    setFacultyFilter('');
    setClassFilter('');
    setSectionFilter('');
    setClassLeadStatusFilter('all');
    setAssignPage(1);
  };

  const assignTotalPages = Math.max(1, Math.ceil(groupedSubjectRows.length / ASSIGN_PAGE_SIZE));
  const pagedSubjectRows = groupedSubjectRows.slice((assignPage - 1) * ASSIGN_PAGE_SIZE, assignPage * ASSIGN_PAGE_SIZE);

  const profileTeacher = teachers.find((t) => t.id === profileTeacherId) || null;
  const drawerTeacher = teachers.find((t) => t.id === drawerTeacherId) || null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Unified Page Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          padding: '4px 2px',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
            Faculty Management
          </h2>
          <p style={{ margin: '2px 0 0 0', fontSize: '12.5px', color: 'var(--text-muted)' }}>
            Manage faculty profiles, academic subject & class teacher responsibilities, and access permissions.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Calendar size={14} color="var(--text-muted)" />
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>Academic Year:</span>
          <select
            value={yearFilter}
            onChange={(e) => { setYearFilter(e.target.value); setDirPage(1); setAssignPage(1); }}
            className="form-input"
            style={{ fontSize: '12.5px', padding: '6px 10px', width: 'auto', fontWeight: 600 }}
          >
            <option value="2025-26">2025-26</option>
            <option value="2024-25">2024-25</option>
            <option value="2026-27">2026-27</option>
            <option value="">All Academic Years</option>
          </select>
        </div>
      </div>

      {/* Compact Summary Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Registered Faculty</div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>{summaryStats.totalFaculty}</div>
          </div>
          <Users size={18} color="var(--primary)" />
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Active Academic Subjects</div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--primary)', marginTop: '2px' }}>{summaryStats.activeSubjects}</div>
          </div>
          <BookOpen size={18} color="var(--primary)" />
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Assigned Class Teachers</div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#059669', marginTop: '2px' }}>{summaryStats.classTeachers}</div>
          </div>
          <UserCheck size={18} color="#059669" />
        </div>
      </div>

      {/* Clean 3-Tab Navigation (Underline style, no unrelated buttons) */}
      <div style={{ display: 'flex', gap: '20px', borderBottom: '1px solid #e2e8f0', paddingLeft: '4px', overflowX: 'auto' }}>
        {[
          { id: 'directory', label: 'Faculty Directory', icon: <Users size={14} /> },
          { id: 'assignments', label: 'Academic Assignments', icon: <BookOpen size={14} /> },
          { id: 'permissions', label: 'Staff & Feature Permissions', icon: <Shield size={14} /> },
        ].map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 4px',
                border: 'none',
                borderBottom: active ? '2px solid var(--primary)' : '2px solid transparent',
                background: 'transparent',
                color: active ? 'var(--primary)' : 'var(--text-secondary)',
                fontSize: '13px',
                fontWeight: active ? 700 : 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: FACULTY DIRECTORY */}
      {subTab === 'directory' && (
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px 18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: '280px', maxWidth: '100%' }}>
              <Search size={14} color="var(--text-muted)" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                value={dirSearch}
                onChange={(e) => { setDirSearch(e.target.value); setDirPage(1); }}
                placeholder="Search faculty, designation, or subject..."
                className="form-input"
                style={{ paddingLeft: '30px', fontSize: '12.5px', height: '36px' }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" onClick={onOpenBulkFacultyUpload} className="btn-secondary" style={{ fontSize: '12px', height: '36px', padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Upload size={13} /> Bulk CSV Import
              </button>
              <button type="button" onClick={onOpenAddFaculty} className="btn-primary" style={{ fontSize: '12px', height: '36px', padding: '0 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Plus size={14} /> Add Faculty
              </button>
            </div>
          </div>

          <div style={{ overflowX: 'auto', maxHeight: '520px', overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead style={{ position: 'sticky', top: 0, background: '#f8fafc', zIndex: 5 }}>
                <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: 'var(--text-muted)', fontSize: '11.5px' }}>
                  <th style={{ padding: '10px 12px' }}>Faculty</th>
                  <th style={{ padding: '10px 12px' }}>Designation</th>
                  <th style={{ padding: '10px 12px' }}>Assigned Subjects</th>
                  <th style={{ padding: '10px 12px' }}>Class Teacher</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedDirectoryRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No faculty members match your search.
                    </td>
                  </tr>
                ) : (
                  pagedDirectoryRows.map(({ teacher, subjectNames, classLeadLabels }) => (
                    <tr key={teacher.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(99,91,255,0.1)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '12.5px', flexShrink: 0 }}>
                            {teacher.full_name?.charAt(0) || 'T'}
                          </div>
                          <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{teacher.full_name}</span>
                        </div>
                      </td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                        {teacher.role}
                      </td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>
                        {subjectNames.length > 0 ? (
                          <span>
                            {subjectNames.slice(0, 2).join(', ')}
                            {subjectNames.length > 2 && ` +${subjectNames.length - 2} more`}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>
                        {classLeadLabels.length > 0 ? classLeadLabels.join(', ') : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span className="pill pill-emerald" style={{ fontSize: '11px' }}>
                          {teacher.is_active === false ? 'Inactive' : 'Active'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right', position: 'relative' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            type="button"
                            onClick={() => openQuickAssignClass(teacher)}
                            className="btn-primary"
                            style={{ fontSize: '11.5px', height: '30px', padding: '0 10px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <UserCheck size={13} /> Assign Class
                          </button>
                          <button
                            type="button"
                            onClick={() => setProfileTeacherId(teacher.id)}
                            className="btn-secondary"
                            style={{ fontSize: '11.5px', height: '30px', padding: '0 10px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Eye size={13} /> View Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => setOpenMenuId((p) => (p === teacher.id ? null : teacher.id))}
                            className="btn-secondary"
                            style={{ height: '30px', width: '30px', padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            title="More actions"
                          >
                            <MoreVertical size={14} />
                          </button>
                        </div>
                        {openMenuId === teacher.id && (
                          <div
                            style={{
                              position: 'absolute',
                              right: '12px',
                              top: '44px',
                              background: '#ffffff',
                              border: '1px solid #e2e8f0',
                              borderRadius: '10px',
                              boxShadow: '0 10px 25px rgba(15,23,42,0.12)',
                              zIndex: 50,
                              minWidth: '175px',
                              textAlign: 'left',
                              overflow: 'hidden',
                            }}
                          >
                            {[
                              { label: 'Assign Class', action: () => openQuickAssignClass(teacher) },
                              { label: 'View Profile', action: () => setProfileTeacherId(teacher.id) },
                              { label: 'Manage Assignments', action: () => setDrawerTeacherId(teacher.id) },
                              { label: 'New Assignment', action: () => onOpenBulkAssign && onOpenBulkAssign(teacher.id, '', yearFilter || academicYear || '2025-26', 'SubjectTeacher') },
                              { label: 'Edit Faculty', action: () => onOpenEditFaculty && onOpenEditFaculty(teacher) },
                              { label: 'Permissions & Status', action: () => setSubTab('permissions') },
                              { label: 'Deactivate Account', danger: true, action: () => onDeleteFaculty && onDeleteFaculty(teacher.id, teacher.full_name) },
                            ].map((item) => (
                              <button
                                key={item.label}
                                type="button"
                                onClick={() => { setOpenMenuId(null); item.action(); }}
                                style={{
                                  display: 'block',
                                  width: '100%',
                                  textAlign: 'left',
                                  padding: '8px 12px',
                                  border: 'none',
                                  background: '#ffffff',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  color: item.danger ? '#dc2626' : 'var(--text-primary)',
                                  cursor: 'pointer',
                                  borderBottom: '1px solid #f1f5f9',
                                }}
                              >
                                {item.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {dirTotalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Showing {pagedDirectoryRows.length} of {directoryRows.length} faculty
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button type="button" disabled={dirPage <= 1} onClick={() => setDirPage((p) => p - 1)} className="btn-secondary" style={{ padding: '4px 8px' }}>
                  <ChevronLeft size={14} />
                </button>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Page {dirPage} of {dirTotalPages}</span>
                <button type="button" disabled={dirPage >= dirTotalPages} onClick={() => setDirPage((p) => p + 1)} className="btn-secondary" style={{ padding: '4px 8px' }}>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ACADEMIC ASSIGNMENTS */}
      {subTab === 'assignments' && (
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Primary Toolbar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', width: '230px' }}>
                <Search size={14} color="var(--text-muted)" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  value={assignSearch}
                  onChange={(e) => { setAssignSearch(e.target.value); setAssignPage(1); }}
                  placeholder="Search subject, faculty, class..."
                  className="form-input"
                  style={{ paddingLeft: '30px', fontSize: '12.5px', height: '36px' }}
                />
              </div>

              <select
                value={roleView}
                onChange={(e) => { setRoleView(e.target.value); setAssignPage(1); }}
                className="form-input"
                style={{ fontSize: '12.5px', height: '36px', width: 'auto', fontWeight: 600 }}
              >
                <option value="all">All Assignments</option>
                <option value="SubjectTeacher">Subject Teachers</option>
                <option value="ClassTeacher">Class Teachers</option>
                <option value="AttendanceManager">Attendance Managers</option>
              </select>

              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => setShowFiltersPopover((p) => !p)}
                  className="btn-secondary"
                  style={{ fontSize: '12px', height: '36px', padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                >
                  <Filter size={13} /> Filters {activeFilterPills.length > 0 ? `(${activeFilterPills.length})` : ''}
                </button>
                {showFiltersPopover && (
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: '42px',
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      boxShadow: '0 14px 30px rgba(15,23,42,0.12)',
                      padding: '14px',
                      width: '300px',
                      zIndex: 60,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700 }}>Additional Filters</span>
                      <button type="button" onClick={() => setShowFiltersPopover(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}><X size={14} /></button>
                    </div>
                    <select value={levelFilter} onChange={(e) => { setLevelFilter(e.target.value); setAssignPage(1); }} className="form-input" style={{ fontSize: '12px' }}>
                      <option value="">All Curriculum Levels</option>
                      {curriculumLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                    </select>
                    <select value={subjectFilter} onChange={(e) => { setSubjectFilter(e.target.value); setAssignPage(1); }} className="form-input" style={{ fontSize: '12px' }}>
                      <option value="">All Subjects</option>
                      {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    <select value={facultyFilter} onChange={(e) => { setFacultyFilter(e.target.value); setAssignPage(1); }} className="form-input" style={{ fontSize: '12px' }}>
                      <option value="">All Faculty</option>
                      {teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                    </select>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <input type="text" value={classFilter} onChange={(e) => setClassFilter(e.target.value)} placeholder="Class (e.g. 10)" className="form-input" style={{ fontSize: '12px' }} />
                      <input type="text" value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)} placeholder="Section (e.g. A)" className="form-input" style={{ fontSize: '12px' }} />
                    </div>
                    {roleView === 'ClassTeacher' && (
                      <select value={classLeadStatusFilter} onChange={(e) => setClassLeadStatusFilter(e.target.value)} className="form-input" style={{ fontSize: '12px' }}>
                        <option value="all">All Class Leads</option>
                        <option value="assigned">Assigned Only</option>
                        <option value="unassigned">Unassigned Grades</option>
                      </select>
                    )}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onOpenBulkAssign &&
                onOpenBulkAssign(
                  teachers[0]?.id || '',
                  '',
                  yearFilter || academicYear || '2025-26',
                  roleView === 'ClassTeacher' ? 'ClassTeacher' : roleView === 'AttendanceManager' ? 'AttendanceManager' : 'SubjectTeacher'
                )
              }
              className="btn-primary"
              style={{ fontSize: '12.5px', height: '36px', padding: '0 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Plus size={14} /> New Assignment
            </button>
          </div>

          {/* Active Filters Pills */}
          {activeFilterPills.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
              {activeFilterPills.map((fp) => (
                <span key={fp.key} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11.5px', padding: '3px 9px', borderRadius: '999px', background: '#EEF2FF', color: '#3730A3', fontWeight: 600 }}>
                  {fp.label}
                  <button type="button" onClick={fp.clear} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#4338CA', fontWeight: 700, padding: 0 }}>×</button>
                </span>
              ))}
              <button type="button" onClick={clearAllFilters} style={{ border: 'none', background: 'transparent', color: 'var(--primary)', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}>
                Clear Filters
              </button>
            </div>
          )}

          {/* Subject Teacher Grouped Table (shown for All or SubjectTeacher) */}
          {(roleView === 'all' || roleView === 'SubjectTeacher') && (
            <div>
              {roleView === 'all' && (
                <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>
                  Subject Teacher Assignments ({groupedSubjectRows.length})
                </div>
              )}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #e2e8f0', background: '#f8fafc', textAlign: 'left', color: 'var(--text-muted)', fontSize: '11.5px' }}>
                      <th style={{ padding: '10px 12px' }}>Subject</th>
                      <th style={{ padding: '10px 12px' }}>Faculty Member</th>
                      <th style={{ padding: '10px 12px' }}>Classes & Sections</th>
                      <th style={{ padding: '10px 12px', textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedSubjectRows.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ padding: '22px', textAlign: 'center', color: 'var(--text-muted)' }}>
                          No subject teacher assignments found.
                        </td>
                      </tr>
                    ) : (
                      pagedSubjectRows.map((row) => {
                        const isRowExp = Boolean(expandedRowKeys[row.key]);
                        const visibleTokens = isRowExp ? row.classTokens : row.classTokens.slice(0, 4);
                        const hiddenCount = Math.max(0, row.classTokens.length - 4);
                        return (
                          <tr key={row.key} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                              {row.subject_name}
                              {!yearFilter && <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginLeft: '6px' }}>({row.academic_year})</span>}
                            </td>
                            <td style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                              {row.teacher_name}
                            </td>
                            <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>
                              <span>{visibleTokens.join(', ')}</span>
                              {hiddenCount > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setExpandedRowKeys((p) => ({ ...p, [row.key]: !isRowExp }))}
                                  style={{ border: 'none', background: 'transparent', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer', fontSize: '11.5px', marginLeft: '6px' }}
                                >
                                  {isRowExp ? 'Show less' : `+${hiddenCount} more`}
                                </button>
                              )}
                            </td>
                            <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                              <button
                                type="button"
                                onClick={() => onOpenBulkAssign && onOpenBulkAssign(row.teacher_id, row.subject_id, row.academic_year, 'SubjectTeacher')}
                                className="btn-secondary"
                                style={{ fontSize: '11.5px', height: '30px', padding: '0 10px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              >
                                <Edit2 size={12} /> Manage
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              {assignTotalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '6px', marginTop: '10px' }}>
                  <button type="button" disabled={assignPage <= 1} onClick={() => setAssignPage((p) => p - 1)} className="btn-secondary" style={{ padding: '4px 8px' }}><ChevronLeft size={14} /></button>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Page {assignPage} of {assignTotalPages}</span>
                  <button type="button" disabled={assignPage >= assignTotalPages} onClick={() => setAssignPage((p) => p + 1)} className="btn-secondary" style={{ padding: '4px 8px' }}><ChevronRight size={14} /></button>
                </div>
              )}
            </div>
          )}

          {/* Class Teacher View */}
          {(roleView === 'all' || roleView === 'ClassTeacher') && (
            <div>
              {roleView === 'all' && (
                <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px', marginTop: '6px' }}>
                  Class Teacher Responsibilities ({classTeacherRows.length})
                </div>
              )}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #e2e8f0', background: '#f8fafc', textAlign: 'left', color: 'var(--text-muted)', fontSize: '11.5px' }}>
                      <th style={{ padding: '10px 12px' }}>Class & Section</th>
                      <th style={{ padding: '10px 12px' }}>Assigned Class Teacher</th>
                      <th style={{ padding: '10px 12px' }}>Responsibility Summary</th>
                      <th style={{ padding: '10px 12px', textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classTeacherRows.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                          No class teacher assignments found.
                        </td>
                      </tr>
                    ) : (
                      classTeacherRows.map((row) => (
                        <tr key={row.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                            Class {row.grade}{row.section !== '—' ? `-${row.section}` : ''}{row.stream ? ` (${row.stream})` : ''}
                          </td>
                          <td style={{ padding: '10px 12px', fontWeight: 600, color: row.assigned ? 'var(--text-secondary)' : 'var(--text-muted)' }}>
                            {row.assigned ? row.teacher_name : 'Unassigned'}
                          </td>
                          <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontSize: '12px' }}>
                            {row.assigned ? (
                              <>
                                Daily Attendance & Class Lead
                                {row.legacy_subject_name && ` (Legacy linked subject: ${row.legacy_subject_name})`}
                              </>
                            ) : (
                              'Needs class teacher assignment'
                            )}
                          </td>
                          <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                            {row.assigned ? (
                              <button type="button" onClick={() => setDrawerTeacherId(row.teacher_id)} className="btn-secondary" style={{ fontSize: '11.5px', height: '30px', padding: '0 10px' }}>
                                Manage
                              </button>
                            ) : (
                              <button type="button" onClick={() => onOpenBulkAssign && onOpenBulkAssign(teachers[0]?.id || '', '', yearFilter || academicYear || '2025-26', 'ClassTeacher')} className="btn-secondary" style={{ fontSize: '11.5px', height: '30px', padding: '0 10px' }}>
                                Assign
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Attendance Manager View */}
          {(roleView === 'all' || roleView === 'AttendanceManager') && attendanceManagerRows.length > 0 && (
            <div>
              {roleView === 'all' && (
                <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px', marginTop: '6px' }}>
                  Attendance Managers ({attendanceManagerRows.length})
                </div>
              )}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #e2e8f0', background: '#f8fafc', textAlign: 'left', color: 'var(--text-muted)', fontSize: '11.5px' }}>
                      <th style={{ padding: '10px 12px' }}>Class & Section</th>
                      <th style={{ padding: '10px 12px' }}>Authorized Attendance Manager</th>
                      <th style={{ padding: '10px 12px' }}>Responsibility Summary</th>
                      <th style={{ padding: '10px 12px', textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendanceManagerRows.map((row) => (
                      <tr key={row.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--text-primary)' }}>Class {row.grade}-{row.section}</td>
                        <td style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-secondary)' }}>{row.teacher_name}</td>
                        <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontSize: '12px' }}>Daily Attendance Only</td>
                        <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                          <button type="button" onClick={() => setDrawerTeacherId(row.teacher_id)} className="btn-secondary" style={{ fontSize: '11.5px', height: '30px', padding: '0 10px' }}>Manage</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {roleView === 'AttendanceManager' && attendanceManagerRows.length === 0 && (
            <div style={{ padding: '22px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
              No dedicated Attendance Manager assignments found. Subject teachers do not receive attendance access automatically.
            </div>
          )}
        </div>
      )}

      {/* TAB 3: STAFF & FEATURE PERMISSIONS */}
      {subTab === 'permissions' && (
        <StaffManager schoolId={schoolId} onUpgradeClick={onUpgradeClick} />
      )}

      {/* Right-Side Faculty Profile Drawer */}
      {profileTeacher && (
        <FacultyProfileDrawer
          teacher={profileTeacher}
          assignments={assignments}
          academicYear={yearFilter}
          onClose={() => setProfileTeacherId(null)}
          onEditFaculty={(t) => { setProfileTeacherId(null); if (onOpenEditFaculty) onOpenEditFaculty(t); }}
          onManageAssignments={(tId) => { setProfileTeacherId(null); setDrawerTeacherId(tId); }}
          onNewAssignment={(tId) => {
            setProfileTeacherId(null);
            if (onOpenBulkAssign) onOpenBulkAssign(tId, '', yearFilter || academicYear || '2025-26', 'SubjectTeacher');
          }}
        />
      )}

      {/* Right-Side Assignment Management Drawer */}
      {drawerTeacher && (
        <AssignmentDrawer
          teacher={drawerTeacher}
          assignments={assignments}
          academicYear={yearFilter}
          onAcademicYearChange={(yr) => setYearFilter(yr)}
          onClose={() => setDrawerTeacherId(null)}
          onOpenBulkAssign={(tId, sId, yr) => {
            setDrawerTeacherId(null);
            if (onOpenBulkAssign) onOpenBulkAssign(tId, sId, yr, sId ? 'SubjectTeacher' : 'ClassTeacher');
          }}
          onRefresh={onRefresh}
        />
      )}

      {/* Quick Assign Class Teacher Modal */}
      {quickClassModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(10, 37, 64, 0.55)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '16px',
        }}>
          <form onSubmit={handleQuickAssignClassSubmit} className="tech-card" style={{ width: '100%', maxWidth: '420px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '17px' }}>Assign Class Teacher</h3>
              <button type="button" className="btn-secondary" style={{ padding: '6px' }} onClick={() => setQuickClassModal(null)}>
                <X size={15} />
              </button>
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Teacher: <strong style={{ color: 'var(--text-primary)' }}>{quickClassModal.teacher.full_name}</strong> ({yearFilter || academicYear || '2025-26'})
            </div>
            {quickClassError && (
              <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#fef2f2', color: '#991b1b', fontSize: '12.5px', fontWeight: 600 }}>
                {quickClassError}
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label className="form-label">Class / Grade *</label>
                <select
                  className="form-input"
                  value={quickClassModal.grade}
                  onChange={(e) => setQuickClassModal({ ...quickClassModal, grade: e.target.value })}
                  required
                >
                  {availableClassGrades.map((g) => (
                    <option key={g} value={g}>Class {g}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Section *</label>
                <select
                  className="form-input"
                  value={quickClassModal.section}
                  onChange={(e) => setQuickClassModal({ ...quickClassModal, section: e.target.value })}
                  required
                >
                  {['A', 'B', 'C', 'D', 'E'].map((s) => (
                    <option key={s} value={s}>Section {s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
              <button type="button" className="btn-secondary" onClick={() => setQuickClassModal(null)}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={quickClassSaving}>
                <UserCheck size={14} /> {quickClassSaving ? 'Assigning...' : 'Assign Class'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
