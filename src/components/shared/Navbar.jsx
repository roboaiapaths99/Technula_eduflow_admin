import React, { useEffect, useRef, useState } from 'react';
import {
  LogOut, Shield, BookOpen, School, Building2, Ticket, QrCode, Menu, X,
  ChevronDown, LayoutDashboard, AlertTriangle, Users, GraduationCap, Upload,
  CheckCircle2, Award, Calendar, CalendarDays, CreditCard, MessageSquare,
  Bell, Camera, Flag, KeyRound, Settings, Sliders, Zap, Sparkles, BarChart3,
  Clock, Edit3, FileCheck, FileText,
} from 'lucide-react';
import NotificationDropdown from './NotificationDropdown';

export default function Navbar({
  user,
  onLogout,
  activeTab,
  setActiveTab,
  adminSubTab = 'home',
  setAdminSubTab,
  teacherSubTab = 'attendance',
  setTeacherSubTab,
  teacherInsightsMode = 'classwise',
  setTeacherInsightsMode,
  unreadCount = 0,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [mobileExpandedId, setMobileExpandedId] = useState(null);
  const navRef = useRef(null);
  const closeTimerRef = useRef(null);

  const cancelCloseMenu = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleCloseMenu = (groupId) => {
    cancelCloseMenu();
    closeTimerRef.current = setTimeout(() => {
      setOpenMenuId((prev) => (prev === groupId ? null : prev));
      closeTimerRef.current = null;
    }, 240);
  };

  const roleLower = (user?.role || '').toLowerCase();
  const isSuperAdmin = roleLower === 'superadmin';
  const isTeacher = roleLower.includes('teacher');
  const isAdmin = ['admin', 'principal', 'vice_principal', 'staff', 'accountant'].includes(roleLower);
  const isParent = roleLower === 'parent';
  const isStudent = roleLower === 'student';

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelCloseMenu();
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const navigateAdmin = (tab, subTab = null) => {
    setActiveTab(tab, subTab);
    if (tab === 'admin_overview' && subTab && setAdminSubTab) {
      setAdminSubTab(subTab);
    }
    setOpenMenuId(null);
    setMobileMenuOpen(false);
  };

  const navigateTeacher = (tab, subTab = null, insightsMode = null) => {
    setActiveTab(tab, subTab);
    if (subTab && setTeacherSubTab) {
      setTeacherSubTab(subTab);
    }
    if (insightsMode && setTeacherInsightsMode) {
      setTeacherInsightsMode(insightsMode);
    }
    setOpenMenuId(null);
    setMobileMenuOpen(false);
  };

  const adminMenus = [
    {
      id: 'overview',
      label: 'Overview',
      icon: LayoutDashboard,
      items: [
        { id: 'admin_home', label: 'Admin Dashboard', icon: LayoutDashboard, active: activeTab === 'admin_overview' && adminSubTab === 'home', onClick: () => navigateAdmin('admin_overview', 'home') },
        { id: 'risk_cases', label: 'Risk Center', icon: AlertTriangle, active: activeTab === 'risk_cases', onClick: () => navigateAdmin('risk_cases') },
      ],
    },
    {
      id: 'students',
      label: 'Students',
      icon: GraduationCap,
      items: [
        { id: 'students', label: 'Student Directory', icon: GraduationCap, active: activeTab === 'admin_overview' && adminSubTab === 'students', onClick: () => navigateAdmin('admin_overview', 'students') },
        { id: 'bulk_upload', label: 'Bulk Student Upload', icon: Upload, active: activeTab === 'admin_overview' && adminSubTab === 'bulk_upload', onClick: () => navigateAdmin('admin_overview', 'bulk_upload') },
        { id: 'profile_reviews', label: 'Parent Links & Verification', icon: CheckCircle2, active: activeTab === 'admin_overview' && adminSubTab === 'profile_reviews', onClick: () => navigateAdmin('admin_overview', 'profile_reviews') },
        { id: 'certificates', label: 'Certificates & TC', icon: Award, active: activeTab === 'certificates', onClick: () => navigateAdmin('certificates') },
      ],
    },
    {
      id: 'faculty',
      label: 'Faculty & Staff',
      icon: Users,
      items: [
        { id: 'faculty', label: 'Faculty & Assignments', icon: Users, active: activeTab === 'admin_overview' && adminSubTab === 'faculty', onClick: () => navigateAdmin('admin_overview', 'faculty') },
        { id: 'staff', label: 'Staff & Permissions', icon: Shield, active: activeTab === 'admin_overview' && adminSubTab === 'staff', onClick: () => navigateAdmin('admin_overview', 'staff') },
      ],
    },
    {
      id: 'academics',
      label: 'Academics',
      icon: BookOpen,
      items: [
        { id: 'academics', label: 'Curriculum, Exams & Marks', icon: BookOpen, active: activeTab === 'admin_overview' && adminSubTab === 'academics', onClick: () => navigateAdmin('admin_overview', 'academics') },
        { id: 'datesheets', label: 'Exam Datesheets', icon: Calendar, active: activeTab === 'admin_overview' && adminSubTab === 'datesheets', onClick: () => navigateAdmin('admin_overview', 'datesheets') },
        { id: 'timetable', label: 'Class Timetable', icon: Clock, active: activeTab === 'admin_overview' && adminSubTab === 'timetable', onClick: () => navigateAdmin('admin_overview', 'timetable') },
        { id: 'exam_sheets', label: 'Exam Sheets (OCR)', icon: FileText, active: activeTab === 'exam_sheets', onClick: () => navigateAdmin('exam_sheets') },
        { id: 'almanac', label: 'School Almanac', icon: BookOpen, active: activeTab === 'admin_overview' && adminSubTab === 'almanac', onClick: () => navigateAdmin('admin_overview', 'almanac') },
        { id: 'holidays', label: 'Holiday Calendar', icon: CalendarDays, active: activeTab === 'admin_overview' && adminSubTab === 'holidays', onClick: () => navigateAdmin('admin_overview', 'holidays') },
      ],
    },
    {
      id: 'fees',
      label: 'Fees',
      icon: CreditCard,
      directAction: () => navigateAdmin('admin_overview', 'fees'),
      items: [
        { id: 'fees', label: 'Fee Management & POS', icon: CreditCard, active: activeTab === 'admin_overview' && adminSubTab === 'fees', onClick: () => navigateAdmin('admin_overview', 'fees') },
      ],
    },
    {
      id: 'operations',
      label: 'Operations',
      icon: KeyRound,
      alignRight: true,
      items: [
        { id: 'ptc_admin', label: 'PTC Meetings', icon: Calendar, active: activeTab === 'ptc_admin', onClick: () => navigateAdmin('ptc_admin') },
        { id: 'announcements', label: 'Notices & Circulars', icon: Bell, active: activeTab === 'announcements', onClick: () => navigateAdmin('announcements') },
        { id: 'tickets', label: 'Support Tickets', icon: Ticket, active: activeTab === 'tickets', onClick: () => navigateAdmin('tickets') },
        { id: 'gate_passes', label: 'Gate Pass Approvals', icon: KeyRound, active: activeTab === 'admin_overview' && adminSubTab === 'gate_passes', onClick: () => navigateAdmin('admin_overview', 'gate_passes') },
        { id: 'gate_scanner', label: 'Gate Scanner', icon: QrCode, active: activeTab === 'gate_scanner', onClick: () => navigateAdmin('gate_scanner') },
        { id: 'visitors', label: 'Campus Visitor Log', icon: Users, active: activeTab === 'admin_overview' && adminSubTab === 'visitors', onClick: () => navigateAdmin('admin_overview', 'visitors') },
        { id: 'calendar', label: 'School Calendar', icon: CalendarDays, active: activeTab === 'admin_overview' && adminSubTab === 'calendar', onClick: () => navigateAdmin('admin_overview', 'calendar') },
        { id: 'activities', label: 'Campus Activities', icon: Flag, active: activeTab === 'admin_overview' && adminSubTab === 'activities', onClick: () => navigateAdmin('admin_overview', 'activities') },
        { id: 'gallery', label: 'Photo Gallery', icon: Camera, active: activeTab === 'admin_overview' && adminSubTab === 'gallery', onClick: () => navigateAdmin('admin_overview', 'gallery') },
      ],
    },
    {
      id: 'settings',
      label: 'School Settings',
      icon: Settings,
      alignRight: true,
      items: [
        { id: 'settings', label: 'School Profile & Academic Year', icon: Building2, active: activeTab === 'admin_overview' && adminSubTab === 'settings', onClick: () => navigateAdmin('admin_overview', 'settings') },
        { id: 'branding', label: 'White-Label Branding', icon: Sliders, active: activeTab === 'admin_overview' && adminSubTab === 'branding', onClick: () => navigateAdmin('admin_overview', 'branding') },
        { id: 'subscription', label: 'SaaS Plan & Billing', icon: Zap, active: activeTab === 'admin_overview' && adminSubTab === 'subscription', onClick: () => navigateAdmin('admin_overview', 'subscription') },
      ],
    },
  ];

  const isTeacherPwaTab = activeTab === 'teacher_attendance' || activeTab === 'teacher_marks';
  const teacherMenus = [
    {
      id: 'overview',
      label: 'Overview',
      icon: LayoutDashboard,
      items: [
        { id: 'schedule', label: "Today's Schedule", icon: Clock, active: isTeacherPwaTab && teacherSubTab === 'schedule', onClick: () => navigateTeacher('teacher_attendance', 'schedule') },
        { id: 'workspace', label: 'Teacher Workspace', icon: LayoutDashboard, active: isTeacherPwaTab && teacherSubTab === 'workspace', onClick: () => navigateTeacher('teacher_attendance', 'workspace') },
      ],
    },
    {
      id: 'attendance',
      label: 'Attendance',
      icon: Calendar,
      items: [
        { id: 'attendance', label: 'Daily Attendance', icon: Calendar, active: isTeacherPwaTab && teacherSubTab === 'attendance', onClick: () => navigateTeacher('teacher_attendance', 'attendance') },
        { id: 'leaves', label: 'Leave Requests', icon: FileCheck, active: isTeacherPwaTab && teacherSubTab === 'leaves', onClick: () => navigateTeacher('teacher_attendance', 'leaves') },
      ],
    },
    {
      id: 'classroom',
      label: 'Classroom',
      icon: BookOpen,
      items: [
        { id: 'diary', label: 'Class Diary', icon: Edit3, active: isTeacherPwaTab && teacherSubTab === 'diary', onClick: () => navigateTeacher('teacher_attendance', 'diary') },
        { id: 'homework', label: 'Homework Diary', icon: BookOpen, active: isTeacherPwaTab && teacherSubTab === 'homework', onClick: () => navigateTeacher('teacher_attendance', 'homework') },
      ],
    },
    {
      id: 'examinations',
      label: 'Examinations',
      icon: Award,
      items: [
        { id: 'datesheet', label: 'Datesheet', icon: CalendarDays, active: isTeacherPwaTab && teacherSubTab === 'datesheet', onClick: () => navigateTeacher('teacher_attendance', 'datesheet') },
        { id: 'marks', label: 'Gradebook & Marks', icon: BarChart3, active: isTeacherPwaTab && teacherSubTab === 'marks', onClick: () => navigateTeacher('teacher_marks', 'marks') },
        { id: 'results', label: 'Exam Results', icon: Award, active: isTeacherPwaTab && teacherSubTab === 'results', onClick: () => navigateTeacher('teacher_attendance', 'results') },
        { id: 'feedback', label: 'Evaluation Remarks', icon: CheckCircle2, active: isTeacherPwaTab && teacherSubTab === 'feedback', onClick: () => navigateTeacher('teacher_attendance', 'feedback') },
        { id: 'exam_sheets', label: 'Scan Sheets', icon: FileText, active: activeTab === 'exam_sheets', onClick: () => navigateTeacher('exam_sheets') },
      ],
    },
    {
      id: 'analytics',
      label: 'Analytics',
      icon: Sparkles,
      items: [
        { id: 'insights', label: 'AI Analytics', icon: Sparkles, active: isTeacherPwaTab && teacherSubTab === 'insights', onClick: () => navigateTeacher('teacher_attendance', 'insights', 'classwise') },
        { id: 'risk_cases', label: 'Risk Cases', icon: AlertTriangle, active: activeTab === 'risk_cases', onClick: () => navigateTeacher('risk_cases') },
      ],
    },
    {
      id: 'communication',
      label: 'Communication',
      icon: MessageSquare,
      alignRight: true,
      items: [
        { id: 'messages', label: 'Parent Messages', icon: MessageSquare, active: isTeacherPwaTab && teacherSubTab === 'messages', onClick: () => navigateTeacher('teacher_attendance', 'messages') },
        { id: 'ptc_admin', label: 'PTC Schedule', icon: Calendar, active: activeTab === 'ptc_admin', onClick: () => navigateTeacher('ptc_admin') },
        { id: 'announcements', label: 'Notices', icon: Bell, active: activeTab === 'announcements', onClick: () => navigateTeacher('announcements') },
      ],
    },
    {
      id: 'operations',
      label: 'Operations',
      icon: Flag,
      alignRight: true,
      items: [
        { id: 'activities', label: 'Activities', icon: Flag, active: isTeacherPwaTab && teacherSubTab === 'activities', onClick: () => navigateTeacher('teacher_attendance', 'activities') },
        { id: 'gallery', label: 'School Gallery', icon: Camera, active: isTeacherPwaTab && teacherSubTab === 'gallery', onClick: () => navigateTeacher('teacher_attendance', 'gallery') },
        { id: 'gatepass', label: 'Class Gate Pass', icon: KeyRound, active: isTeacherPwaTab && teacherSubTab === 'gatepass', onClick: () => navigateTeacher('teacher_attendance', 'gatepass') },
      ],
    },
  ];

  const groupedMenus = isAdmin && !isSuperAdmin ? adminMenus : (isTeacher ? teacherMenus : []);

  return (
    <header
      ref={navRef}
      style={{
        background: '#ffffff',
        borderBottom: '1px solid #E2E8F0',
        padding: '0 20px',
        height: '64px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 120,
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
      }}
    >
      {/* Brand & School Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
        <img
          src="/logo.jpg"
          alt="App Logo"
          style={{ width: '36px', height: '36px', borderRadius: '8px', objectFit: 'cover', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}
        />
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <h1 style={{ fontSize: '16px', fontWeight: 800, color: '#14243D', letterSpacing: '-0.02em', margin: 0 }}>
              Technula EduFlow
            </h1>
            <span
              className="pill pill-primary"
              style={{
                fontSize: '10px',
                textTransform: 'uppercase',
                padding: '2px 7px',
                background: isSuperAdmin ? '#1e1b4b' : undefined,
                color: isSuperAdmin ? '#a5b4fc' : undefined,
              }}
            >
              {isSuperAdmin ? 'SuperAdmin' : (isTeacher ? 'Teacher' : (isAdmin ? 'Admin' : (isStudent ? 'Student' : 'Parent')))}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11.5px', color: '#64748B' }}>
            {isSuperAdmin ? (
              <>
                <Shield size={12} color="#4338ca" />
                <span style={{ color: '#4338ca', fontWeight: 600 }}>Platform Master Control</span>
              </>
            ) : (
              <>
                <School size={12} color="#6550D9" />
                <span>{user?.school_name || 'Academic Institution'}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Desktop Horizontal Multi-Level Topbar */}
      <nav
        aria-label="Primary Navigation"
        className="desktop-nav"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '2px',
          background: '#F8FAFC',
          padding: '4px',
          borderRadius: '11px',
          border: '1px solid #E2E8F0',
        }}
      >
        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setActiveTab('superadmin_overview')}
            className={`nav-tab-item ${activeTab === 'superadmin_overview' ? 'active' : ''}`}
          >
            <Building2 size={15} /> SaaS Command Center
          </button>
        )}

        {groupedMenus.map((group) => {
          const IconComp = group.icon;
          const hasActiveChild = group.items.some((it) => it.active);
          const isOpen = openMenuId === group.id;
          return (
            <div
              key={group.id}
              style={{ position: 'relative' }}
              onMouseEnter={() => {
                cancelCloseMenu();
                if (!group.directAction) setOpenMenuId(group.id);
              }}
              onMouseLeave={() => {
                if (openMenuId === group.id) scheduleCloseMenu(group.id);
              }}
            >
              <button
                type="button"
                aria-expanded={!group.directAction ? isOpen : undefined}
                aria-haspopup={!group.directAction ? 'menu' : undefined}
                onClick={() => {
                  cancelCloseMenu();
                  if (group.directAction) {
                    group.directAction();
                  } else {
                    setOpenMenuId(isOpen ? null : group.id);
                  }
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 11px',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '12.5px',
                  fontWeight: hasActiveChild ? 800 : 600,
                  background: hasActiveChild ? '#EEEBFC' : (isOpen ? '#FFFFFF' : 'transparent'),
                  color: hasActiveChild ? '#6550D9' : '#334155',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease',
                }}
              >
                <IconComp size={14} />
                <span>{group.label}</span>
                {!group.directAction && (
                  <ChevronDown
                    size={13}
                    style={{
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.15s ease',
                    }}
                  />
                )}
              </button>

              {!group.directAction && isOpen && (
                <div
                  onMouseEnter={() => cancelCloseMenu()}
                  onMouseLeave={() => scheduleCloseMenu(group.id)}
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: group.alignRight ? 'auto' : 0,
                    right: group.alignRight ? 0 : 'auto',
                    paddingTop: '4px',
                    zIndex: 300,
                  }}
                >
                  <div
                    role="menu"
                    style={{
                      minWidth: '225px',
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '12px',
                      padding: '6px',
                      boxShadow: '0 12px 28px rgba(15, 23, 42, 0.12)',
                    }}
                  >
                    {group.items.map((item) => {
                      const ItemIcon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            cancelCloseMenu();
                            item.onClick();
                          }}
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '9px',
                            padding: '8px 11px',
                            borderRadius: '8px',
                            border: 'none',
                            cursor: 'pointer',
                            textAlign: 'left',
                            fontSize: '12.5px',
                            fontWeight: item.active ? 700 : 600,
                            background: item.active ? '#EEEBFC' : 'transparent',
                            color: item.active ? '#6550D9' : '#1E293B',
                            transition: 'background 0.12s ease',
                          }}
                        >
                          <ItemIcon size={14} color={item.active ? '#6550D9' : '#64748B'} />
                          <span style={{ flex: 1 }}>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {['security', 'gatestaff'].includes(roleLower) && (
          <button
            type="button"
            onClick={() => setActiveTab('gate_scanner')}
            className={`nav-tab-item ${activeTab === 'gate_scanner' ? 'active' : ''}`}
          >
            <QrCode size={15} /> Gate Scanner
          </button>
        )}

        {isParent && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('parent_portal')}
              className={`nav-tab-item ${activeTab === 'parent_portal' ? 'active' : ''}`}
            >
              My Child
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('announcements')}
              className={`nav-tab-item ${activeTab === 'announcements' ? 'active' : ''}`}
            >
              School Notices
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tickets')}
              className={`nav-tab-item ${activeTab === 'tickets' ? 'active' : ''}`}
            >
              <Ticket size={15} /> Helpdesk
            </button>
          </>
        )}

        {isStudent && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('student_portal')}
              className={`nav-tab-item ${activeTab === 'student_portal' ? 'active' : ''}`}
            >
              <BookOpen size={15} /> Academic Hub
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('announcements')}
              className={`nav-tab-item ${activeTab === 'announcements' ? 'active' : ''}`}
            >
              Notices
            </button>
          </>
        )}
      </nav>

      {/* User & Notifications */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
        <NotificationDropdown user={user} onNavigate={(tab) => setActiveTab(tab)} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingLeft: '10px', borderLeft: '1px solid #E2E8F0' }}>
          <div style={{ textAlign: 'right' }} className="desktop-nav">
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#14243D' }}>{user?.full_name}</div>
            <div style={{ fontSize: '10.5px', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.03em' }}>{user?.role}</div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="btn-secondary"
            style={{ padding: '7px 11px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}
            title="Sign Out"
          >
            <LogOut size={14} />
            <span className="desktop-nav">Logout</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="mobile-menu-btn"
            style={{
              background: '#F1F5F9',
              border: 'none',
              borderRadius: '8px',
              padding: '8px',
              cursor: 'pointer',
              display: 'none',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile/Tablet Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          style={{
            position: 'fixed',
            top: '64px',
            left: 0,
            right: 0,
            bottom: 0,
            background: '#ffffff',
            zIndex: 250,
            padding: '16px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            overflowY: 'auto',
          }}
        >
          {groupedMenus.map((group) => {
            const IconComp = group.icon;
            const expanded = mobileExpandedId === group.id;
            const hasActiveChild = group.items.some((it) => it.active);
            return (
              <div key={group.id} style={{ border: '1px solid #E2E8F0', borderRadius: '10px', overflow: 'hidden' }}>
                <button
                  type="button"
                  onClick={() => {
                    if (group.directAction) {
                      group.directAction();
                    } else {
                      setMobileExpandedId(expanded ? null : group.id);
                    }
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    border: 'none',
                    background: hasActiveChild ? '#EEEBFC' : '#F8FAFC',
                    color: hasActiveChild ? '#6550D9' : '#14243D',
                    fontWeight: 700,
                    fontSize: '13.5px',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <IconComp size={16} /> {group.label}
                  </span>
                  {!group.directAction && (
                    <ChevronDown size={15} style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
                  )}
                </button>
                {!group.directAction && expanded && (
                  <div style={{ padding: '6px', display: 'flex', flexDirection: 'column', gap: '4px', background: '#FFFFFF' }}>
                    {group.items.map((item) => {
                      const ItemIcon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={item.onClick}
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '9px 12px',
                            borderRadius: '8px',
                            border: 'none',
                            textAlign: 'left',
                            fontSize: '13px',
                            fontWeight: item.active ? 700 : 500,
                            background: item.active ? '#EEEBFC' : 'transparent',
                            color: item.active ? '#6550D9' : '#334155',
                            cursor: 'pointer',
                          }}
                        >
                          <ItemIcon size={14} /> {item.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {isParent && (
            <>
              <button type="button" onClick={() => { setActiveTab('parent_portal'); setMobileMenuOpen(false); }} className={activeTab === 'parent_portal' ? 'btn-primary' : 'btn-secondary'} style={{ textAlign: 'left', padding: '10px' }}>My Child</button>
              <button type="button" onClick={() => { setActiveTab('announcements'); setMobileMenuOpen(false); }} className={activeTab === 'announcements' ? 'btn-primary' : 'btn-secondary'} style={{ textAlign: 'left', padding: '10px' }}>School Notices</button>
              <button type="button" onClick={() => { setActiveTab('tickets'); setMobileMenuOpen(false); }} className={activeTab === 'tickets' ? 'btn-primary' : 'btn-secondary'} style={{ textAlign: 'left', padding: '10px' }}>Helpdesk</button>
            </>
          )}

          {isSuperAdmin && (
            <button type="button" onClick={() => { setActiveTab('superadmin_overview'); setMobileMenuOpen(false); }} className={activeTab === 'superadmin_overview' ? 'btn-primary' : 'btn-secondary'} style={{ textAlign: 'left', padding: '10px' }}>Platform Overview</button>
          )}

          {isStudent && (
            <button type="button" onClick={() => { setActiveTab('student_portal'); setMobileMenuOpen(false); }} className={activeTab === 'student_portal' ? 'btn-primary' : 'btn-secondary'} style={{ textAlign: 'left', padding: '10px' }}>My Student Portal</button>
          )}

          {['security', 'gatestaff'].includes(roleLower) && (
            <button type="button" onClick={() => { setActiveTab('gate_scanner'); setMobileMenuOpen(false); }} className={activeTab === 'gate_scanner' ? 'btn-primary' : 'btn-secondary'} style={{ textAlign: 'left', padding: '10px' }}>Gate Security Scanner</button>
          )}
        </div>
      )}
    </header>
  );
}
